import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCourses, useDeleteCourse } from '@/hooks/useCourses';
import { useLanguages } from '@/hooks/useLanguages';
import { useCoursesByLanguage, useCoursesByLevel } from '@/hooks/useCourseStats';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  Loader2, 
  Plus, 
  Trash2, 
  Edit, 
  BookOpen,
  Sparkles,
  Library,
  GraduationCap,
  Globe,
  ChevronRight,
  Layers,
  Sprout,
  TreeDeciduous,
  TreePine,
  type LucideIcon
} from 'lucide-react';
import CourseCreationWizard from './CourseCreationWizard';
import ExerciseEditor from './ExerciseEditor';
import AICoursGenerator from './AICoursGenerator';
import CoursesByLanguageChart from './dashboard/CoursesByLanguageChart';
import CoursesByLevelChart from './dashboard/CoursesByLevelChart';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

type ViewMode = 'list' | 'create' | 'edit-exercises' | 'ai-generate';

interface LevelConfigItem {
  icon: LucideIcon;
  label: string;
  color: string;
  iconColor: string;
  gradient: string;
  description: string;
}

const LEVEL_CONFIG: Record<string, LevelConfigItem> = {
  'débutant': { 
    icon: Sprout, 
    label: 'Débutant',
    color: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
    iconColor: 'text-emerald-500',
    gradient: 'from-emerald-500/10 to-emerald-500/5',
    description: 'Cours pour les personnes qui découvrent la langue'
  },
  'intermédiaire': { 
    icon: TreeDeciduous, 
    label: 'Intermédiaire',
    color: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
    iconColor: 'text-amber-500',
    gradient: 'from-amber-500/10 to-amber-500/5',
    description: 'Cours pour ceux qui connaissent les bases'
  },
  'avancé': { 
    icon: TreePine, 
    label: 'Avancé',
    color: 'bg-rose-500/10 text-rose-600 border-rose-500/20',
    iconColor: 'text-rose-500',
    gradient: 'from-rose-500/10 to-rose-500/5',
    description: 'Cours pour les apprenants expérimentés'
  },
};

export default function CourseStudio() {
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedCourseTitle, setSelectedCourseTitle] = useState<string>('');
  const [courseToDelete, setCourseToDelete] = useState<string | null>(null);
  const [activeLevel, setActiveLevel] = useState<string>('débutant');
  const [presetLevel, setPresetLevel] = useState<string | null>(null);
  const [selectedLanguageFilter, setSelectedLanguageFilter] = useState<string | null>(null);

  const { data: courses, isLoading } = useCourses();
  const { data: languages } = useLanguages();
  const { data: coursesByLanguage, isLoading: langLoading } = useCoursesByLanguage();
  const { data: coursesByLevel, isLoading: levelLoading } = useCoursesByLevel();
  const deleteCourse = useDeleteCourse();

  const getLanguageName = (code: string) => {
    const lang = languages?.find(l => l.code === code);
    return lang ? `${lang.flag_emoji || '🌍'} ${lang.name}` : code;
  };

  const getLanguageFlag = (code: string) => {
    const lang = languages?.find(l => l.code === code);
    return lang?.flag_emoji || '🌍';
  };

  const handleCreateSuccess = (courseId: string) => {
    setSelectedCourseId(courseId);
    const course = courses?.find(c => c.id === courseId);
    setSelectedCourseTitle(course?.title || 'Nouveau cours');
    setViewMode('edit-exercises');
    setPresetLevel(null);
  };

  const handleEditExercises = (courseId: string, courseTitle: string) => {
    setSelectedCourseId(courseId);
    setSelectedCourseTitle(courseTitle);
    setViewMode('edit-exercises');
  };

  const handleDeleteCourse = async () => {
    if (courseToDelete) {
      await deleteCourse.mutateAsync(courseToDelete);
      setCourseToDelete(null);
    }
  };

  const handleAISuccess = () => {
    setViewMode('list');
  };

  const handleCreateWithLevel = (level: string) => {
    setPresetLevel(level);
    setViewMode('create');
  };

  // Filter courses by level and optionally by language
  const getCoursesByLevel = (level: string) => {
    return courses?.filter(c => c.level === level) || [];
  };

  // Filter courses by level AND language
  const getFilteredCourses = (level: string) => {
    let filtered = courses?.filter(c => c.level === level) || [];
    if (selectedLanguageFilter) {
      filtered = filtered.filter(c => c.language_code === selectedLanguageFilter);
    }
    return filtered;
  };

  // Get unique languages that have courses at a specific level
  const getLanguagesWithCourses = (level: string) => {
    const levelCourses = getCoursesByLevel(level);
    const languageCodes = [...new Set(levelCourses.map(c => c.language_code))];
    return languageCodes.map(code => ({
      code,
      name: languages?.find(l => l.code === code)?.name || code,
      flag: getLanguageFlag(code),
      count: levelCourses.filter(c => c.language_code === code).length,
    }));
  };

  // Handle level change - reset language filter
  const handleLevelChange = (level: string) => {
    setActiveLevel(level);
    setSelectedLanguageFilter(null);
  };

  // Handle language filter click
  const handleLanguageFilterClick = (langCode: string) => {
    if (selectedLanguageFilter === langCode) {
      setSelectedLanguageFilter(null); // Toggle off if clicking same
    } else {
      setSelectedLanguageFilter(langCode);
    }
  };

  // Course Creation Wizard View
  if (viewMode === 'create') {
    return (
      <CourseCreationWizard 
        onSuccess={handleCreateSuccess}
        onCancel={() => {
          setViewMode('list');
          setPresetLevel(null);
        }}
      />
    );
  }

  // Exercise Editor View
  if (viewMode === 'edit-exercises' && selectedCourseId) {
    return (
      <ExerciseEditor 
        courseId={selectedCourseId}
        courseTitle={selectedCourseTitle}
        onBack={() => {
          setViewMode('list');
          setSelectedCourseId(null);
        }}
      />
    );
  }

  // AI Generation View
  if (viewMode === 'ai-generate') {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={() => setViewMode('list')} className="mb-4">
          ← Retour à la liste
        </Button>
        <AICoursGenerator onSuccess={handleAISuccess} />
      </div>
    );
  }

  // Main List View
  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-xl">
              <BookOpen className="w-7 h-7 text-primary" />
            </div>
            Studio de Cours
          </h1>
          <p className="text-muted-foreground mt-2">
            Créez et gérez vos cours organisés par niveau de difficulté
          </p>
        </div>
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            onClick={() => setViewMode('ai-generate')}
            className="gap-2 h-11"
          >
            <Sparkles className="w-4 h-4" />
            Génération IA
          </Button>
          <Button 
            variant="gradient" 
            onClick={() => setViewMode('create')}
            className="gap-2 h-11"
          >
            <Plus className="w-4 h-4" />
            Nouveau cours
          </Button>
        </div>
      </motion.div>

      {/* Stats Overview Cards */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-4 gap-4"
      >
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/20 rounded-xl">
                <Library className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-3xl font-bold">{courses?.length || 0}</p>
                <p className="text-sm text-muted-foreground">Total des cours</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {Object.entries(LEVEL_CONFIG).map(([level, config], index) => {
          const IconComponent = config.icon;
          return (
            <motion.div
              key={level}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: 0.1 + index * 0.05 }}
            >
              <Card className={`bg-gradient-to-br ${config.gradient} hover:shadow-md transition-shadow cursor-pointer`}
                onClick={() => setActiveLevel(level)}
              >
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-xl ${config.color}`}>
                      <IconComponent className={`w-6 h-6 ${config.iconColor}`} />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{getCoursesByLevel(level).length}</p>
                      <p className="text-sm text-muted-foreground">{config.label}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Charts Section */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <div className="w-2 h-6 rounded-full bg-primary" />
          Statistiques des cours
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CoursesByLanguageChart 
            data={coursesByLanguage || []} 
            isLoading={langLoading} 
          />
          <CoursesByLevelChart 
            data={coursesByLevel || []} 
            isLoading={levelLoading} 
          />
        </div>
      </motion.div>

      {/* Courses by Level Tabs */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <Card className="overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-muted/50 to-transparent pb-4">
            <CardTitle className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-primary" />
              Cours par niveau
            </CardTitle>
            <CardDescription>
              Parcourez et gérez vos cours classés par niveau de difficulté
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Tabs value={activeLevel} onValueChange={handleLevelChange} className="w-full">
              <div className="border-b px-6">
                <TabsList className="h-14 bg-transparent gap-2">
                  {Object.entries(LEVEL_CONFIG).map(([level, config]) => {
                    const IconComponent = config.icon;
                    return (
                      <TabsTrigger 
                        key={level} 
                        value={level}
                        className="data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:shadow-none gap-2 px-6 h-10 rounded-lg transition-all"
                      >
                        <IconComponent className={`w-4 h-4 ${config.iconColor}`} />
                        {config.label}
                        <Badge variant="secondary" className="ml-1 text-xs">
                          {getCoursesByLevel(level).length}
                        </Badge>
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
              </div>

              {Object.entries(LEVEL_CONFIG).map(([level, config]) => {
                const filteredCourses = getFilteredCourses(level);
                const levelCourses = getCoursesByLevel(level);
                const languagesWithCourses = getLanguagesWithCourses(level);
                const IconComponent = config.icon;

                return (
                  <TabsContent key={level} value={level} className="m-0">
                    <div className="p-6 space-y-6">
                      {/* Level Header */}
                      <div className={`p-4 rounded-xl bg-gradient-to-r ${config.gradient} border`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`p-3 rounded-xl ${config.color}`}>
                              <IconComponent className={`w-8 h-8 ${config.iconColor}`} />
                            </div>
                            <div>
                              <h3 className="text-xl font-bold">{config.label}</h3>
                              <p className="text-sm text-muted-foreground">{config.description}</p>
                            </div>
                          </div>
                          <Button 
                            onClick={() => handleCreateWithLevel(level)}
                            className="gap-2"
                          >
                            <Plus className="w-4 h-4" />
                            Créer un cours {config.label.toLowerCase()}
                          </Button>
                        </div>
                      </div>

                      {/* Language Filter Section */}
                      {languagesWithCourses.length > 0 && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                              <Globe className="w-4 h-4" />
                              Filtrer par langue
                            </p>
                            {selectedLanguageFilter && (
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => setSelectedLanguageFilter(null)}
                                className="h-7 text-xs text-muted-foreground hover:text-foreground"
                              >
                                Afficher tout ({levelCourses.length})
                              </Button>
                            )}
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
                            {languagesWithCourses.map((lang) => {
                              const isSelected = selectedLanguageFilter === lang.code;
                              return (
                                <motion.div
                                  key={lang.code}
                                  initial={{ opacity: 0, scale: 0.9 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  whileHover={{ scale: 1.02 }}
                                  whileTap={{ scale: 0.98 }}
                                  className={`
                                    p-4 rounded-xl border cursor-pointer transition-all relative
                                    ${isSelected 
                                      ? 'bg-primary/10 border-primary shadow-md ring-2 ring-primary/20' 
                                      : 'bg-card hover:border-primary/50 hover:shadow-sm'
                                    }
                                  `}
                                  onClick={() => handleLanguageFilterClick(lang.code)}
                                >
                                  <div className="flex items-center gap-3">
                                    <span className="text-2xl">{lang.flag}</span>
                                    <div>
                                      <p className={`font-medium text-sm ${isSelected ? 'text-primary' : ''}`}>
                                        {lang.name}
                                      </p>
                                      <p className="text-xs text-muted-foreground">{lang.count} cours</p>
                                    </div>
                                  </div>
                                  {isSelected && (
                                    <motion.div 
                                      initial={{ scale: 0 }}
                                      animate={{ scale: 1 }}
                                      className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary"
                                    />
                                  )}
                                </motion.div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Courses List */}
                      {isLoading ? (
                        <div className="flex items-center justify-center py-12">
                          <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        </div>
                      ) : filteredCourses.length === 0 ? (
                        <div className="text-center py-12 bg-muted/30 rounded-xl">
                          <div className={`mx-auto mb-4 p-4 rounded-full ${config.color} w-fit`}>
                            <IconComponent className={`w-10 h-10 ${config.iconColor}`} />
                          </div>
                          <p className="text-muted-foreground mb-4">
                            {selectedLanguageFilter 
                              ? `Aucun cours ${config.label.toLowerCase()} en ${languages?.find(l => l.code === selectedLanguageFilter)?.name || selectedLanguageFilter}`
                              : `Aucun cours ${config.label.toLowerCase()} disponible`
                            }
                          </p>
                          {selectedLanguageFilter ? (
                            <Button 
                              onClick={() => setSelectedLanguageFilter(null)}
                              variant="outline"
                              className="gap-2"
                            >
                              Voir tous les cours {config.label.toLowerCase()}
                            </Button>
                          ) : (
                            <Button 
                              onClick={() => handleCreateWithLevel(level)} 
                              variant="outline"
                              className="gap-2"
                            >
                              <Plus className="w-4 h-4" />
                              Créer votre premier cours {config.label.toLowerCase()}
                            </Button>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {selectedLanguageFilter && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <span>
                                {filteredCourses.length} cours en {languages?.find(l => l.code === selectedLanguageFilter)?.flag_emoji} {languages?.find(l => l.code === selectedLanguageFilter)?.name}
                              </span>
                            </div>
                          )}
                          <div className="grid gap-3">
                            <AnimatePresence>
                              {filteredCourses.map((course, index) => (
                              <motion.div
                                key={course.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ delay: index * 0.03 }}
                              >
                                <div 
                                  className="p-4 rounded-xl border bg-card hover:border-primary/50 hover:bg-accent/30 transition-all cursor-pointer group"
                                  onClick={() => handleEditExercises(course.id, course.title)}
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center text-xl font-bold text-primary">
                                        {getLanguageFlag(course.language_code)}
                                      </div>
                                      <div>
                                        <h3 className="font-semibold group-hover:text-primary transition-colors flex items-center gap-2">
                                          {course.title}
                                          <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </h3>
                                        <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                                          <span className="flex items-center gap-1">
                                            {getLanguageName(course.source_language || 'fr')} → {getLanguageName(course.language_code)}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleEditExercises(course.id, course.title);
                                        }}
                                      >
                                        <Edit className="w-4 h-4" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setCourseToDelete(course.id);
                                        }}
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              </motion.div>
                            ))}
                          </AnimatePresence>
                        </div>
                      </div>
                      )}
                    </div>
                  </TabsContent>
                );
              })}
            </Tabs>
          </CardContent>
        </Card>
      </motion.div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!courseToDelete} onOpenChange={() => setCourseToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce cours ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Toutes les leçons et exercices associés seront également supprimés.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteCourse}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteCourse.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                'Supprimer'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
