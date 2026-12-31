import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useUserCoursesModeration, useDeleteUserCourse, useSuspendUserCourse, UserCourseWithDetails } from '../hooks/useAdminData';
import { BookOpen, Eye, Trash2, EyeOff, Star, Heart, Play, Users, Filter, AlertTriangle, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';

export default function CoursesModeration() {
  const { data: courses, isLoading } = useUserCoursesModeration();
  const deleteCourse = useDeleteUserCourse();
  const suspendCourse = useSuspendUserCourse();
  
  const [filter, setFilter] = useState<'all' | 'public' | 'private' | 'draft'>('all');
  const [selectedCourse, setSelectedCourse] = useState<UserCourseWithDetails | null>(null);

  const filteredCourses = courses?.filter(course => {
    if (filter === 'all') return true;
    if (filter === 'public') return course.is_public && !course.is_draft;
    if (filter === 'private') return !course.is_public && !course.is_draft;
    if (filter === 'draft') return course.is_draft;
    return true;
  });

  const stats = {
    total: courses?.length || 0,
    public: courses?.filter(c => c.is_public && !c.is_draft).length || 0,
    private: courses?.filter(c => !c.is_public && !c.is_draft).length || 0,
    draft: courses?.filter(c => c.is_draft).length || 0,
  };

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="shadow-soft cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => setFilter('all')}>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-xs text-muted-foreground">Total cours</p>
              </div>
              <BookOpen className="w-8 h-8 text-primary opacity-50" />
            </div>
          </CardContent>
        </Card>
        <Card className={`shadow-soft cursor-pointer hover:bg-muted/50 transition-colors ${filter === 'public' ? 'ring-2 ring-primary' : ''}`} onClick={() => setFilter('public')}>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-green-600">{stats.public}</p>
                <p className="text-xs text-muted-foreground">Publics</p>
              </div>
              <Eye className="w-8 h-8 text-green-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        <Card className={`shadow-soft cursor-pointer hover:bg-muted/50 transition-colors ${filter === 'private' ? 'ring-2 ring-primary' : ''}`} onClick={() => setFilter('private')}>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-gray-600">{stats.private}</p>
                <p className="text-xs text-muted-foreground">Privés</p>
              </div>
              <EyeOff className="w-8 h-8 text-gray-400 opacity-50" />
            </div>
          </CardContent>
        </Card>
        <Card className={`shadow-soft cursor-pointer hover:bg-muted/50 transition-colors ${filter === 'draft' ? 'ring-2 ring-primary' : ''}`} onClick={() => setFilter('draft')}>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-orange-600">{stats.draft}</p>
                <p className="text-xs text-muted-foreground">Brouillons</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-orange-400 opacity-50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Courses Table */}
      <Card className="shadow-soft">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary" />
                Modération des Cours Utilisateurs
              </CardTitle>
              <CardDescription>
                {filteredCourses?.length || 0} cours affichés
              </CardDescription>
            </div>
            <Select value={filter} onValueChange={(v: any) => setFilter(v)}>
              <SelectTrigger className="w-40">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous</SelectItem>
                <SelectItem value="public">Publics</SelectItem>
                <SelectItem value="private">Privés</SelectItem>
                <SelectItem value="draft">Brouillons</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Chargement...</div>
          ) : filteredCourses && filteredCourses.length > 0 ? (
            <div className="rounded-xl border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Cours</TableHead>
                    <TableHead>Créateur</TableHead>
                    <TableHead className="text-center">Statut</TableHead>
                    <TableHead className="text-center">Engagement</TableHead>
                    <TableHead className="text-center">Exercices</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCourses.map((course) => (
                    <TableRow key={course.id} className="hover:bg-muted/30">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
                            style={{ backgroundColor: course.color || '#10b981' }}
                          >
                            {course.title[0]}
                          </div>
                          <div>
                            <p className="font-medium">{course.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {course.source_language} → {course.target_language}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{course.user_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(course.created_at), 'dd/MM/yyyy', { locale: fr })}
                        </p>
                      </TableCell>
                      <TableCell className="text-center">
                        {course.is_draft ? (
                          <Badge variant="outline" className="bg-orange-500/10 text-orange-600">Brouillon</Badge>
                        ) : course.is_public ? (
                          <Badge variant="outline" className="bg-green-500/10 text-green-600">
                            <Eye className="w-3 h-3 mr-1" />
                            Public
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-gray-500/10 text-gray-600">
                            <EyeOff className="w-3 h-3 mr-1" />
                            Privé
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-3 text-sm">
                          <span className="flex items-center gap-1 text-red-500">
                            <Heart className="w-3 h-3" />
                            {course.likes_count || 0}
                          </span>
                          <span className="flex items-center gap-1 text-yellow-500">
                            <Star className="w-3 h-3" />
                            {(course.average_rating || 0).toFixed(1)}
                          </span>
                          <span className="flex items-center gap-1 text-blue-500">
                            <Play className="w-3 h-3" />
                            {course.plays_count || 0}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="secondary">{course.lessons_count} exercices</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setSelectedCourse(course)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          {course.is_public && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-orange-500 hover:text-orange-600"
                              onClick={() => suspendCourse.mutate(course.id)}
                            >
                              <EyeOff className="w-4 h-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => {
                              if (confirm('Supprimer ce cours définitivement ?')) {
                                deleteCourse.mutate(course.id);
                              }
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p>Aucun cours trouvé</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Course Detail Modal */}
      <CourseDetailModal 
        course={selectedCourse} 
        onClose={() => setSelectedCourse(null)}
        onSuspend={() => {
          if (selectedCourse) suspendCourse.mutate(selectedCourse.id);
          setSelectedCourse(null);
        }}
        onDelete={() => {
          if (selectedCourse && confirm('Supprimer ce cours définitivement ?')) {
            deleteCourse.mutate(selectedCourse.id);
            setSelectedCourse(null);
          }
        }}
      />
    </div>
  );
}

function CourseDetailModal({ 
  course, 
  onClose, 
  onSuspend, 
  onDelete 
}: { 
  course: UserCourseWithDetails | null;
  onClose: () => void;
  onSuspend: () => void;
  onDelete: () => void;
}) {
  const { data: lessons } = useQuery({
    queryKey: ['course-lessons', course?.id],
    queryFn: async () => {
      if (!course?.id) return [];
      const { data, error } = await supabase
        .from('user_created_lessons')
        .select('*')
        .eq('course_id', course.id)
        .order('order_index');
      
      if (error) throw error;
      return data;
    },
    enabled: !!course?.id,
  });

  if (!course) return null;

  return (
    <Dialog open={!!course} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
              style={{ backgroundColor: course.color || '#10b981' }}
            >
              {course.title[0]}
            </div>
            {course.title}
          </DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="flex-1 pr-4">
          <div className="space-y-6">
            {/* Info */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-muted/50">
                <p className="text-sm text-muted-foreground">Créateur</p>
                <p className="font-medium">{course.user_name}</p>
              </div>
              <div className="p-4 rounded-xl bg-muted/50">
                <p className="text-sm text-muted-foreground">Langues</p>
                <p className="font-medium">{course.source_language} → {course.target_language}</p>
              </div>
              <div className="p-4 rounded-xl bg-muted/50">
                <p className="text-sm text-muted-foreground">Statut</p>
                <p className="font-medium">
                  {course.is_draft ? 'Brouillon' : course.is_public ? 'Public' : 'Privé'}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-muted/50">
                <p className="text-sm text-muted-foreground">Créé le</p>
                <p className="font-medium">{format(new Date(course.created_at), 'dd MMMM yyyy', { locale: fr })}</p>
              </div>
            </div>

            {/* Description */}
            {course.description && (
              <div className="p-4 rounded-xl bg-muted/50">
                <p className="text-sm text-muted-foreground mb-2">Description</p>
                <p>{course.description}</p>
              </div>
            )}

            {/* Engagement Stats */}
            <div className="grid grid-cols-4 gap-4">
              <div className="text-center p-4 rounded-xl bg-red-500/10">
                <Heart className="w-5 h-5 mx-auto mb-2 text-red-500" />
                <p className="text-xl font-bold text-red-500">{course.likes_count || 0}</p>
                <p className="text-xs text-muted-foreground">J'aime</p>
              </div>
              <div className="text-center p-4 rounded-xl bg-yellow-500/10">
                <Star className="w-5 h-5 mx-auto mb-2 text-yellow-500" />
                <p className="text-xl font-bold text-yellow-500">{(course.average_rating || 0).toFixed(1)}</p>
                <p className="text-xs text-muted-foreground">Étoiles</p>
              </div>
              <div className="text-center p-4 rounded-xl bg-blue-500/10">
                <Play className="w-5 h-5 mx-auto mb-2 text-blue-500" />
                <p className="text-xl font-bold text-blue-500">{course.plays_count || 0}</p>
                <p className="text-xs text-muted-foreground">Joués</p>
              </div>
              <div className="text-center p-4 rounded-xl bg-purple-500/10">
                <Users className="w-5 h-5 mx-auto mb-2 text-purple-500" />
                <p className="text-xl font-bold text-purple-500">{course.favorites_count || 0}</p>
                <p className="text-xs text-muted-foreground">Favoris</p>
              </div>
            </div>

            {/* Lessons */}
            <div>
              <h4 className="font-medium mb-3">Exercices ({lessons?.length || 0})</h4>
              <div className="space-y-2">
                {lessons?.map((lesson, index) => (
                  <div key={lesson.id} className="p-3 rounded-xl bg-muted/50 flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                      {index + 1}
                    </span>
                    <div className="flex-1">
                      <p className="font-medium">{lesson.source_text}</p>
                      <p className="text-sm text-muted-foreground">{lesson.target_text}</p>
                    </div>
                    <Badge variant="outline" className="text-xs">{lesson.exercise_type}</Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="gap-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Fermer
          </Button>
          {course.is_public && (
            <Button variant="outline" className="text-orange-500" onClick={onSuspend}>
              <EyeOff className="w-4 h-4 mr-2" />
              Suspendre
            </Button>
          )}
          <Button variant="destructive" onClick={onDelete}>
            <Trash2 className="w-4 h-4 mr-2" />
            Supprimer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
