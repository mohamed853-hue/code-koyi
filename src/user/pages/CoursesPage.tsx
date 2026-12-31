import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Book, ChevronRight, Play, Star, Users, Search } from 'lucide-react';
import { useUserCourses, useUserLessons } from '@/hooks/useUserCourses';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { GameHeader } from '@/user/components/GameHeader';
import { BottomTabBar } from '@/user/components/BottomTabBar';

const CATEGORY_COLORS = [
  'from-emerald-500 to-teal-600',
  'from-orange-500 to-red-600',
  'from-blue-500 to-indigo-600',
  'from-purple-500 to-pink-600',
  'from-yellow-500 to-orange-600',
];

export default function CoursesPage() {
  const navigate = useNavigate();
  const { data: courses, isLoading: coursesLoading } = useUserCourses();
  const { data: lessons, isLoading: lessonsLoading } = useUserLessons();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState<string | null>(null);
  const [bannerVisible, setBannerVisible] = useState(true);

  const targetLang = localStorage.getItem('koyi_target_lang') || 'ta';

  // Filter courses by target language
  const filteredCourses = useMemo(() => {
    if (!courses) return [];
    return courses
      .filter(course => {
        const matchesLanguage = !selectedLanguage || course.language_code === selectedLanguage;
        const matchesSearch = !searchQuery || 
          course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          course.description?.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesLanguage && matchesSearch;
      });
  }, [courses, selectedLanguage, searchQuery]);

  // Group courses by language
  const coursesByLanguage = useMemo(() => {
    if (!courses) return {};
    return courses.reduce((acc, course) => {
      const lang = course.language_code;
      if (!acc[lang]) acc[lang] = [];
      acc[lang].push(course);
      return acc;
    }, {} as Record<string, typeof courses>);
  }, [courses]);

  // Get unique languages
  const languages = useMemo(() => {
    if (!courses) return [];
    const langs = [...new Set(courses.map(c => c.language_code))];
    return langs.map(code => ({
      code,
      name: code === 'ta' ? 'Tamashek' : code === 'za' ? 'Zarma' : code === 'ha' ? 'Haoussa' : code,
      flag: code === 'ta' || code === 'za' || code === 'ha' ? '🇳🇪' : '🌍'
    }));
  }, [courses]);

  const getLessonsCount = (courseId: string) => {
    if (!lessons) return 0;
    return lessons.filter(l => l.course_id === courseId).length;
  };

  const handleCourseClick = (courseId: string) => {
    // Find first lesson of this course
    const courseLessons = lessons?.filter(l => l.course_id === courseId) || [];
    if (courseLessons.length > 0) {
      navigate(`/app/lesson/${courseLessons[0].id}`);
    }
  };

  if (coursesLoading || lessonsLoading) {
    return (
      <div className="min-h-dvh bg-[radial-gradient(ellipse_at_top,#F6F2EA_0%,#E9E2D4_58%,#DFD6C5_100%)] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#0F4D37]/20 border-t-[#0F4D37]" />
      </div>
    );
  }

  const headerOffset = bannerVisible ? 90 : 54;

  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_top,#F6F2EA_0%,#E9E2D4_58%,#DFD6C5_100%)] pb-24">
      <GameHeader onBannerVisibilityChange={setBannerVisible} />
      
      {/* Search Header */}
      <div
        className="sticky z-10 bg-[#F6F2EA]/92 backdrop-blur-md border-b border-[#0F4D37]/12 px-4 py-4 transition-[top,margin] duration-300"
        style={{ top: headerOffset, marginTop: headerOffset }}
      >
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            placeholder="Rechercher un cours..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 rounded-xl bg-muted/50"
          />
        </div>

        {/* Language Filter */}
        <div className="flex gap-2 mt-3 overflow-x-auto pb-2 scrollbar-hide">
          <button
            onClick={() => setSelectedLanguage(null)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              !selectedLanguage 
                ? 'bg-primary text-primary-foreground' 
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            Toutes
          </button>
          {languages.map(lang => (
            <button
              key={lang.code}
              onClick={() => setSelectedLanguage(lang.code)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors flex items-center gap-2 ${
                selectedLanguage === lang.code 
                  ? 'bg-primary text-primary-foreground' 
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              <span>{lang.flag}</span>
              {lang.name}
            </button>
          ))}
        </div>
      </div>

      {/* Courses List */}
      <div className="p-4 space-y-6">
        {filteredCourses.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <Book className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">
              Aucun cours trouvé
            </h3>
            <p className="text-muted-foreground">
              {searchQuery ? 'Essayez une autre recherche' : 'Les cours seront bientôt disponibles'}
            </p>
          </motion.div>
        ) : (
          filteredCourses.map((course, index) => (
            <motion.div
              key={course.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => handleCourseClick(course.id)}
              className="bg-card border border-border rounded-2xl overflow-hidden hover:shadow-lg transition-all cursor-pointer active:scale-98"
            >
              {/* Course Header with gradient */}
              <div className={`h-24 bg-gradient-to-r ${CATEGORY_COLORS[index % CATEGORY_COLORS.length]} relative`}>
                <div className="absolute inset-0 bg-black/20" />
                <div className="absolute bottom-4 left-4 right-4">
                  <Badge variant="secondary" className="bg-white/20 text-white border-0">
                    {course.language_code === 'ta' ? '🇳🇪 Tamashek' : 
                     course.language_code === 'za' ? '🇳🇪 Zarma' : 
                     course.language_code === 'ha' ? '🇳🇪 Haoussa' : course.language_code}
                  </Badge>
                </div>
              </div>

              {/* Course Content */}
              <div className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-lg text-foreground">{course.title}</h3>
                    {course.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                        {course.description}
                      </p>
                    )}
                  </div>
                  <div className="bg-primary/10 rounded-full p-2">
                    <Play className="h-5 w-5 text-primary" />
                  </div>
                </div>

                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Book className="h-4 w-4" />
                    <span>{getLessonsCount(course.id)} leçons</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 text-yellow-500" />
                    <span>{course.level}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      <BottomTabBar />
    </div>
  );
}
