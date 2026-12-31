import { useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useCourses } from '@/hooks/useCourses';
import { useLessons } from '@/hooks/useLessons';
import { useQueryClient } from '@tanstack/react-query';
import { Upload, Download, FileSpreadsheet, Loader2, Check, AlertCircle } from 'lucide-react';

interface ImportedRow {
  lesson_title: string;
  prompt: string;
  correct_answer: string;
  type: string;
  distractors?: string;
}

export default function CourseImportExport() {
  const { data: courses } = useCourses();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isImporting, setIsImporting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [importPreview, setImportPreview] = useState<ImportedRow[]>([]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    const rows = parseCSV(text);
    setImportPreview(rows);
  };

  const parseCSV = (text: string): ImportedRow[] => {
    const lines = text.split('\n').filter(line => line.trim());
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/"/g, ''));
    
    return lines.slice(1).map(line => {
      const values = parseCSVLine(line);
      const row: any = {};
      headers.forEach((header, i) => {
        row[header] = values[i] || '';
      });
      return row as ImportedRow;
    });
  };

  const parseCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const handleImport = async () => {
    if (!selectedCourse || importPreview.length === 0) {
      toast({ title: 'Erreur', description: 'Sélectionnez un cours et importez un fichier CSV', variant: 'destructive' });
      return;
    }

    setIsImporting(true);
    try {
      // Group by lesson title
      const lessonMap = new Map<string, ImportedRow[]>();
      importPreview.forEach(row => {
        const existing = lessonMap.get(row.lesson_title) || [];
        existing.push(row);
        lessonMap.set(row.lesson_title, existing);
      });

      // Create lessons and exercises
      let lessonIndex = 0;
      for (const [lessonTitle, exercises] of lessonMap) {
        // Create lesson
        const { data: lesson, error: lessonError } = await supabase
          .from('lessons')
          .insert({
            course_id: selectedCourse,
            title: lessonTitle,
            order_index: lessonIndex++
          })
          .select()
          .single();

        if (lessonError) throw lessonError;

        // Create exercises for this lesson
        const exercisesToInsert = exercises.map(ex => ({
          lesson_id: lesson.id,
          prompt: ex.prompt,
          correct_answer: ex.correct_answer,
          type: ex.type || 'multiple_choice',
          distractors: ex.distractors ? ex.distractors.split('|').map(d => d.trim()) : []
        }));

        const { error: exError } = await supabase
          .from('exercises')
          .insert(exercisesToInsert);

        if (exError) throw exError;
      }

      toast({ title: 'Import réussi', description: `${lessonMap.size} leçons et ${importPreview.length} exercices importés` });
      queryClient.invalidateQueries({ queryKey: ['lessons', selectedCourse] });
      setImportPreview([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (error: any) {
      toast({ title: 'Erreur d\'import', description: error.message, variant: 'destructive' });
    } finally {
      setIsImporting(false);
    }
  };

  const handleExport = async () => {
    if (!selectedCourse) {
      toast({ title: 'Erreur', description: 'Sélectionnez un cours à exporter', variant: 'destructive' });
      return;
    }

    setIsExporting(true);
    try {
      const { data: lessons } = await supabase
        .from('lessons')
        .select('id, title')
        .eq('course_id', selectedCourse)
        .order('order_index');

      if (!lessons || lessons.length === 0) {
        toast({ title: 'Cours vide', description: 'Ce cours n\'a pas de leçons à exporter', variant: 'destructive' });
        setIsExporting(false);
        return;
      }

      const rows: string[] = ['lesson_title,prompt,correct_answer,type,distractors'];

      for (const lesson of lessons) {
        const { data: exercises } = await supabase
          .from('exercises')
          .select('*')
          .eq('lesson_id', lesson.id);

        exercises?.forEach(ex => {
          const distractors = (ex.distractors || []).join('|');
          rows.push(`"${lesson.title}","${ex.prompt}","${ex.correct_answer}","${ex.type}","${distractors}"`);
        });
      }

      const csv = rows.join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `cours_${selectedCourse}.csv`;
      link.click();
      URL.revokeObjectURL(url);

      toast({ title: 'Export réussi', description: 'Le fichier CSV a été téléchargé' });
    } catch (error: any) {
      toast({ title: 'Erreur d\'export', description: error.message, variant: 'destructive' });
    } finally {
      setIsExporting(false);
    }
  };

  const course = courses?.find(c => c.id === selectedCourse);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5" />
            Import/Export CSV
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Course selector */}
          <div>
            <label className="block text-sm font-medium mb-2">Sélectionnez un cours</label>
            <select
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="w-full h-11 rounded-2xl border-2 border-input bg-background px-4"
            >
              <option value="">-- Choisir un cours --</option>
              {courses?.map(c => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Import section */}
            <div className="p-4 border rounded-xl space-y-4">
              <h3 className="font-semibold flex items-center gap-2">
                <Upload className="w-4 h-4" />
                Importer depuis CSV
              </h3>
              <p className="text-sm text-muted-foreground">
                Format: lesson_title, prompt, correct_answer, type, distractors (séparés par |)
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
              />
              
              {importPreview.length > 0 && (
                <div className="max-h-48 overflow-auto border rounded-lg p-2 bg-muted/50">
                  <p className="text-sm font-medium mb-2">{importPreview.length} lignes détectées</p>
                  {importPreview.slice(0, 5).map((row, i) => (
                    <div key={i} className="text-xs p-1 bg-background rounded mb-1">
                      <span className="font-medium">{row.lesson_title}</span> - {row.prompt}
                    </div>
                  ))}
                  {importPreview.length > 5 && (
                    <p className="text-xs text-muted-foreground">...et {importPreview.length - 5} autres</p>
                  )}
                </div>
              )}

              <Button 
                onClick={handleImport} 
                disabled={isImporting || !selectedCourse || importPreview.length === 0}
                className="w-full"
              >
                {isImporting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />}
                Importer {importPreview.length} exercices
              </Button>
            </div>

            {/* Export section */}
            <div className="p-4 border rounded-xl space-y-4">
              <h3 className="font-semibold flex items-center gap-2">
                <Download className="w-4 h-4" />
                Exporter vers CSV
              </h3>
              <p className="text-sm text-muted-foreground">
                Téléchargez toutes les leçons et exercices du cours sélectionné
              </p>
              {course && (
                <div className="p-3 bg-muted/50 rounded-lg">
                  <p className="font-medium">{course.title}</p>
                  <p className="text-sm text-muted-foreground">{course.level}</p>
                </div>
              )}
              <Button 
                onClick={handleExport} 
                disabled={isExporting || !selectedCourse}
                variant="outline"
                className="w-full"
              >
                {isExporting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Download className="w-4 h-4 mr-2" />}
                Exporter en CSV
              </Button>
            </div>
          </div>

          {/* Template download */}
          <div className="p-4 border border-dashed rounded-xl text-center">
            <p className="text-sm text-muted-foreground mb-2">Besoin d'un modèle ?</p>
            <Button
              variant="ghost"
              onClick={() => {
                const template = 'lesson_title,prompt,correct_answer,type,distractors\n"Leçon 1","Bonjour en Hausa ?","Sannu","multiple_choice","Yauwa|Na gode|Sai anjima"';
                const blob = new Blob([template], { type: 'text/csv' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = 'template_import.csv';
                link.click();
              }}
            >
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              Télécharger le template
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
