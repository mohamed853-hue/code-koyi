import { useOfflineMode } from '@/hooks/useOfflineMode';
import { useUserCourses } from '@/hooks/useUserCourses';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Download, Trash2, WifiOff, Check, Loader2, HardDrive } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function OfflineCoursesManager() {
  const { data: courses } = useUserCourses();
  const { 
    downloadedCourses, 
    downloadCourse, 
    deleteCourse, 
    isCourseDownloaded,
    isDownloading,
    isOnline 
  } = useOfflineMode();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <HardDrive className="w-5 h-5" />
          Cours hors-ligne
          {!isOnline && (
            <Badge variant="destructive" className="ml-2">
              <WifiOff className="w-3 h-3 mr-1" />
              Hors-ligne
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Downloaded courses */}
        {downloadedCourses.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-muted-foreground">Téléchargés</h4>
            {downloadedCourses.map((course) => (
              <div 
                key={course.id}
                className="flex items-center justify-between p-3 bg-primary/5 border border-primary/20 rounded-xl"
              >
                <div>
                  <p className="font-medium">{course.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {course.lessons.length} leçons • 
                    Téléchargé {formatDistanceToNow(new Date(course.downloadedAt), { addSuffix: true, locale: fr })}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => deleteCourse(course.id)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Available courses to download */}
        {isOnline && courses && courses.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-muted-foreground">Disponibles</h4>
            {courses.filter(c => !isCourseDownloaded(c.id)).map((course) => (
              <div 
                key={course.id}
                className="flex items-center justify-between p-3 bg-muted/50 rounded-xl"
              >
                <div>
                  <p className="font-medium">{course.title}</p>
                  <p className="text-xs text-muted-foreground">{course.level}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => downloadCourse(course.id)}
                  disabled={isDownloading}
                >
                  {isDownloading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                </Button>
              </div>
            ))}
          </div>
        )}

        {!isOnline && downloadedCourses.length === 0 && (
          <div className="text-center py-8">
            <WifiOff className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              Aucun cours téléchargé.<br />
              Connectez-vous à internet pour télécharger des cours.
            </p>
          </div>
        )}

        {downloadedCourses.length === 0 && courses?.length === 0 && isOnline && (
          <p className="text-center text-muted-foreground py-4">
            Aucun cours disponible
          </p>
        )}
      </CardContent>
    </Card>
  );
}
