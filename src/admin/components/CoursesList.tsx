import { useState } from 'react';
import { useCourses, useDeleteCourse } from '@/hooks/useCourses';
import { useLessons, useCreateLesson } from '@/hooks/useLessons';
import { useDuplicateCourse } from '@/hooks/useDuplicateCourse';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LANGUAGES } from '@/types/database';
import { Loader2, BookOpen, Plus, Trash2, Edit, ChevronDown, ChevronRight, Copy } from 'lucide-react';

interface CoursesListProps {
  onEditLesson: (courseId: string, lessonId: string) => void;
}

export default function CoursesList({ onEditLesson }: CoursesListProps) {
  const { data: courses, isLoading, error } = useCourses();
  const deleteCourse = useDeleteCourse();
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive">
        <CardContent className="py-8 text-center">
          <p className="text-destructive">Erreur de chargement: {error.message}</p>
        </CardContent>
      </Card>
    );
  }

  if (!courses || courses.length === 0) {
    return (
      <Card className="border-dashed border-2">
        <CardContent className="py-12 text-center">
          <BookOpen className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Aucun cours trouvé</h3>
          <p className="text-muted-foreground">Créez votre premier cours pour commencer.</p>
        </CardContent>
      </Card>
    );
  }

  const duplicateCourse = useDuplicateCourse();

  return (
    <div className="space-y-4">
      {courses.map((course) => (
        <CourseCard
          key={course.id}
          course={course}
          isExpanded={expandedCourse === course.id}
          onToggle={() => setExpandedCourse(expandedCourse === course.id ? null : course.id)}
          onDelete={() => deleteCourse.mutate(course.id)}
          onDuplicate={() => duplicateCourse.mutate(course.id)}
          isDuplicating={duplicateCourse.isPending}
          onEditLesson={onEditLesson}
        />
      ))}
    </div>
  );
}

function CourseCard({ course, isExpanded, onToggle, onDelete, onDuplicate, isDuplicating, onEditLesson }: any) {
  const { data: lessons, isLoading } = useLessons(course.id);
  const createLesson = useCreateLesson();
  const [newLessonTitle, setNewLessonTitle] = useState('');

  const handleAddLesson = () => {
    if (!newLessonTitle.trim()) return;
    createLesson.mutate({
      course_id: course.id,
      title: newLessonTitle,
      order_index: lessons?.length || 0,
    });
    setNewLessonTitle('');
  };

  return (
    <Card className="animate-fade-in hover:shadow-md transition-shadow">
      <CardHeader className="cursor-pointer" onClick={onToggle}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
            <div>
              <CardTitle className="text-lg">{course.title}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {LANGUAGES[course.language_code as keyof typeof LANGUAGES]} • {course.level}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => { e.stopPropagation(); onDuplicate(); }}
              disabled={isDuplicating}
              className="text-primary hover:text-primary"
              title="Dupliquer le cours"
            >
              {isDuplicating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Copy className="w-4 h-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="pt-0">
          <div className="border-t pt-4 space-y-3">
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : lessons && lessons.length > 0 ? (
              lessons.map((lesson: any) => (
                <div key={lesson.id} className="flex items-center justify-between p-3 bg-muted rounded-xl">
                  <span className="font-medium">{lesson.title}</span>
                  <Button size="sm" variant="outline" onClick={() => onEditLesson(course.id, lesson.id)}>
                    <Edit className="w-4 h-4 mr-1" />
                    Éditer
                  </Button>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">Aucune leçon</p>
            )}

            <div className="flex gap-2 mt-4">
              <Input
                placeholder="Nouvelle leçon..."
                value={newLessonTitle}
                onChange={(e) => setNewLessonTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddLesson()}
              />
              <Button onClick={handleAddLesson} disabled={createLesson.isPending}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
