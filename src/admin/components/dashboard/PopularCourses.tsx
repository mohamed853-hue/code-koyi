import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCourses } from '@/hooks/useCourses';
import { LANGUAGES } from '@/types/database';
import { BookOpen, Loader2 } from 'lucide-react';

const LEVEL_EMOJIS: Record<string, string> = {
  'débutant': '🌱',
  'intermédiaire': '🌿',
  'avancé': '🌳',
};

export default function PopularCourses() {
  const { data: courses, isLoading } = useCourses();

  if (isLoading) {
    return (
      <Card className="bento-item-small h-[300px]">
        <CardContent className="h-full flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  const displayCourses = courses?.slice(0, 5) || [];

  return (
    <Card className="bento-item-small animate-fade-in" style={{ animationDelay: '0.4s' }}>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-accent" />
          Cours Populaires
        </CardTitle>
      </CardHeader>
      <CardContent>
        {displayCourses.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p className="text-sm">Aucun cours créé</p>
            <p className="text-xs mt-1">Créez votre premier cours!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayCourses.map((course, index) => (
              <div
                key={course.id}
                className="flex items-center gap-3 p-2 rounded-xl hover:bg-muted/50 transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-lg">
                  {LEVEL_EMOJIS[course.level] || '📚'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{course.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {LANGUAGES[course.language_code as keyof typeof LANGUAGES] || course.language_code}
                  </p>
                </div>
                <span className="text-xs font-medium text-muted-foreground">#{index + 1}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
