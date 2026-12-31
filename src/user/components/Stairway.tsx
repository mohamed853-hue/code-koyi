import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Check,
  BookOpen,
  ArrowRight,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import { useUserLessons, useUserCourses, type UserCourse } from '@/hooks/useUserCourses';
import { useCompletedLessons } from '@/hooks/useLessonProgress';
import { cn } from '@/lib/utils';
import bookCoverLeather from '@/assets/images/book_cover_leather_1798728307449.jpg';
import bookPaperPage from '@/assets/images/book_paper_page_1798728307464.jpg';

const pageFlipVariants = {
  enter: (direction: number) => ({
    rotateY: direction > 0 ? 52 : -76,
    opacity: direction > 0 ? 0.35 : 0.65,
    scale: 0.985,
    transformOrigin: 'left center',
    boxShadow:
      direction > 0
        ? '-14px 14px 30px rgba(24, 18, 12, 0.24)'
        : '22px 14px 36px rgba(24, 18, 12, 0.28)',
  }),
  center: {
    rotateY: 0,
    opacity: 1,
    scale: 1,
    transformOrigin: 'left center',
    boxShadow: 'none',
  },
  exit: (direction: number) => ({
    rotateY: direction > 0 ? -84 : 46,
    opacity: 0,
    scale: 0.975,
    transformOrigin: 'left center',
    boxShadow:
      direction > 0
        ? '26px 16px 40px rgba(24, 18, 12, 0.3)'
        : '-14px 14px 30px rgba(24, 18, 12, 0.22)',
  }),
};

const reducedMotionVariants = {
  enter: { opacity: 0 },
  center: { opacity: 1 },
  exit: { opacity: 0 },
};

export function Stairway() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const touchStartXRef = useRef<number | null>(null);
  const selectedNodeRef = useRef<HTMLButtonElement | null>(null);
  const initializedRef = useRef(false);

  const { data: lessons, isLoading: lessonsLoading } = useUserLessons();
  const { data: courses, isLoading: coursesLoading } = useUserCourses();
  const completedLessonIds = useCompletedLessons();

  const coursesById = useMemo(() => {
    const map = new Map<string, UserCourse>();
    (courses || []).forEach((course) => map.set(course.id, course));
    return map;
  }, [courses]);

  // First uncompleted lesson index
  const currentStep = useMemo(() => {
    if (!lessons || lessons.length === 0) return 0;
    const firstUncompletedIndex = lessons.findIndex(
      (lesson) => !completedLessonIds.includes(lesson.id)
    );
    return firstUncompletedIndex === -1 ? lessons.length - 1 : firstUncompletedIndex;
  }, [lessons, completedLessonIds]);

  const allCompleted = useMemo(() => {
    if (!lessons || lessons.length === 0) return false;
    return lessons.every((lesson) => completedLessonIds.includes(lesson.id));
  }, [lessons, completedLessonIds]);

  // Start closed on the realistic leather cover; clicking "Ouvrir le livre" opens the 2-page spread
  const [isBookOpen, setIsBookOpen] = useState(false);
  const [activePage, setActivePage] = useState(0);
  const [direction, setDirection] = useState(1);

  useEffect(() => {
    if (!lessons || lessons.length === 0) return;
    if (!initializedRef.current) {
      initializedRef.current = true;
      setActivePage(currentStep);
    } else if (activePage >= lessons.length) {
      setActivePage(Math.max(0, lessons.length - 1));
    }
  }, [lessons, currentStep, activePage]);

  // Keep selected round node visible in left page scroll path
  useEffect(() => {
    if (isBookOpen && selectedNodeRef.current) {
      selectedNodeRef.current.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }
  }, [activePage, isBookOpen, prefersReducedMotion]);

  const goToPage = (targetPage: number) => {
    if (!lessons || lessons.length === 0) return;
    const clamped = Math.max(0, Math.min(lessons.length - 1, targetPage));
    if (clamped === activePage) return;
    setDirection(clamped > activePage ? 1 : -1);
    setActivePage(clamped);
  };

  const openBook = () => {
    setDirection(1);
    setActivePage(currentStep);
    setIsBookOpen(true);
  };

  // Keyboard page flipping when open
  useEffect(() => {
    if (!isBookOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (event.key === 'ArrowRight') {
        goToPage(activePage + 1);
      } else if (event.key === 'ArrowLeft') {
        goToPage(activePage - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = event.touches[0].clientX;
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!isBookOpen || touchStartXRef.current === null) return;
    const deltaX = event.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(deltaX) < 52) return;
    if (deltaX < 0) {
      goToPage(activePage + 1);
    } else {
      goToPage(activePage - 1);
    }
  };

  const getSceneTitle = () => {
    const totalLessons = lessons?.length || 10;
    const progress = completedLessonIds.length / totalLessons;
    if (progress < 0.25) return 'Le Village';
    if (progress < 0.5) return 'La Savane';
    if (progress < 0.75) return 'La Ville';
    return "L'Espace";
  };

  const isLoading = lessonsLoading || coursesLoading;

  if (isLoading) {
    return (
      <div className="min-h-full flex items-center justify-center py-20 px-6 bg-transparent">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#0F4D37] mx-auto mb-3" />
          <p className="text-sm font-medium text-stone-600">Ouverture du livre...</p>
        </div>
      </div>
    );
  }

  if (!lessons || lessons.length === 0) {
    return (
      <div className="min-h-full flex items-center justify-center py-20 px-6 bg-transparent">
        <div className="max-w-sm text-center">
          <BookOpen className="w-10 h-10 text-[#0F4D37] mx-auto mb-4 stroke-[1.5]" />
          <h2
            className="text-2xl font-semibold text-stone-900 mb-2"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            Aucune leçon disponible
          </h2>
          <p className="text-sm text-stone-600 leading-relaxed">
            Les administrateurs n&apos;ont pas encore publié de cours dans ce carnet. Revenez bientôt.
          </p>
        </div>
      </div>
    );
  }

  const totalLessons = lessons.length;
  const activeLesson = lessons[activePage];
  const activeCourse = activeLesson ? coursesById.get(activeLesson.course_id) : undefined;
  const isCompleted = activeLesson ? completedLessonIds.includes(activeLesson.id) : false;
  const isCurrent = activeLesson ? activePage === currentStep && !allCompleted : false;
  const isLocked = activeLesson ? activePage > currentStep && !isCompleted : false;

  const remainingPages = Math.max(0, totalLessons - 1 - activePage);
  const rightStackLayers = Math.min(3, remainingPages);
  const leftStackLayers = Math.min(3, activePage);

  return (
    <div className="w-full h-full overflow-hidden flex flex-col items-center justify-center px-3 sm:px-6 pt-3 sm:pt-4 pb-[68px] sm:pb-[72px] gap-2.5 sm:gap-3">
      {/* Subtle Book Context Line */}
      <div
        className={cn(
          'w-full shrink-0 flex items-baseline justify-between px-1 transition-all duration-300',
          isBookOpen ? 'max-w-[500px] sm:max-w-[680px] md:max-w-[820px] lg:max-w-[880px]' : 'max-w-[330px] sm:max-w-[390px] md:max-w-[420px]'
        )}
      >
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-[#0F4D37] truncate">
            {getSceneTitle()}
          </p>
          <p className="text-[11px] sm:text-xs text-stone-600 tabular-nums">
            {completedLessonIds.length} / {totalLessons} terminée{completedLessonIds.length > 1 ? 's' : ''}
          </p>
        </div>
        {isBookOpen && (
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsBookOpen(false)}
              className="text-xs font-semibold text-stone-600 hover:text-stone-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap"
            >
              Fermer
            </button>
            {activePage !== currentStep && (
              <button
                type="button"
                onClick={() => goToPage(currentStep)}
                className="text-xs font-semibold text-[#0F4D37] hover:text-[#0A3627] underline-offset-4 hover:underline transition-colors whitespace-nowrap"
              >
                Actuelle
              </button>
            )}
          </div>
        )}
      </div>

      {/* Book Stage — fills available screen generously on phone, tablet & desktop with zero scroll */}
      <div
        className="relative flex-1 min-h-0 w-full flex items-center justify-center select-none"
        style={{ perspective: '1900px' }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <AnimatePresence mode="wait" initial={false}>
          {!isBookOpen ? (
            /* ───────── CLOSED REALISTIC EMERALD LEATHER COVER ───────── */
            <motion.div
              key="closed-book-cover"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotateY: -22, scale: 0.96 }}
              animate={{ opacity: 1, rotateY: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotateY: -55, scale: 0.95 }}
              transition={{ duration: prefersReducedMotion ? 0.2 : 0.48, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: 'left center' }}
              onClick={openBook}
              className="relative w-full max-w-[330px] sm:max-w-[390px] md:max-w-[420px] h-full max-h-[500px] sm:max-h-[560px] md:max-h-[600px] rounded-r-[16px] rounded-l-[7px] overflow-hidden bg-[#0E3B2B] shadow-[0_24px_50px_-14px_rgba(12,24,18,0.58),inset_6px_0_16px_rgba(0,0,0,0.45)] cursor-pointer group"
            >
              {/* Soft ground shadow */}
              <img
                src={bookCoverLeather}
                alt="Couverture en cuir émeraude du livre Koyi"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-center scale-[1.28] transition-transform duration-500 group-hover:scale-[1.31]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(8,32,22,0.52)_0%,rgba(6,24,16,0.28)_62%,rgba(4,16,11,0.58)_100%)]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-black/50 via-white/10 to-transparent pointer-events-none"
              />

              <div className="relative z-10 h-full px-6 sm:px-8 py-6 sm:py-10 flex flex-col items-center justify-between text-center">
                <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.26em] text-[#E6C783]">
                  Édition Koyi
                </p>

                <div className="space-y-2.5 sm:space-y-4">
                  <div className="w-12 h-px mx-auto bg-gradient-to-r from-transparent via-[#D9B462] to-transparent" />
                  <h1
                    className="text-2xl sm:text-[36px] font-semibold tracking-tight text-[#F7E5B7] drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)]"
                    style={{
                      fontFamily: '"Playfair Display", Georgia, serif',
                      textWrap: 'balance',
                    }}
                  >
                    {getSceneTitle()}
                  </h1>
                  <p className="text-xs sm:text-sm text-[#DFC88E]/90 max-w-[200px] mx-auto leading-snug">
                    {totalLessons} leçon{totalLessons > 1 ? 's' : ''} reliées pour apprendre pas à pas
                  </p>
                  <div className="w-12 h-px mx-auto bg-gradient-to-r from-transparent via-[#D9B462] to-transparent" />
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openBook();
                  }}
                  className="inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-lg bg-[#E4C272] hover:bg-[#EED086] active:scale-[0.98] text-[#0D2E21] font-bold text-xs sm:text-sm shadow-[0_8px_20px_rgba(0,0,0,0.38)] transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F7E5B7] whitespace-nowrap"
                >
                  Ouvrir le livre
                  <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>
              </div>
            </motion.div>
          ) : (
            /* ───────── OPEN 2-PAGE REALISTIC BOOK SPREAD (PHONE, TABLET & DESKTOP) ───────── */
            <motion.div
              key="open-book-spread"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ duration: prefersReducedMotion ? 0.2 : 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full max-w-[500px] sm:max-w-[680px] md:max-w-[820px] lg:max-w-[880px] h-full max-h-[500px] sm:max-h-[560px] md:max-h-[600px]"
            >
              {/* Soft ground contact shadow */}
              <div
                aria-hidden="true"
                className="absolute -bottom-3 inset-x-3 h-6 rounded-[100%] bg-stone-950/25 blur-lg pointer-events-none"
              />

              {/* Outer emerald hardcover leather frame containing both pages */}
              <div className="relative grid grid-cols-2 w-full h-full rounded-[12px] sm:rounded-[15px] bg-[#0E3A2A] p-[5px] sm:p-[8px] shadow-[0_20px_42px_-14px_rgba(20,14,8,0.46)]">
                {/* ─── Center Spine Bridge Shadow ─── */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-[5px] sm:inset-y-[8px] left-1/2 -translate-x-1/2 w-[3px] z-30 bg-gradient-to-b from-[#0A2B1F] via-[#2A1D11]/55 to-[#0A2B1F]"
                />

                {/* ════════════ LEFT PAGE: DUOLINGO-STYLE ROUND LESSON NODES (1, 2, 3...) ════════════ */}
                <div className="relative h-full overflow-hidden rounded-l-[8px] sm:rounded-l-[10px] bg-[#F5EFE0]">
                  {/* Photorealistic paper grain texture */}
                  <img
                    src={bookPaperPage}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover opacity-90 scale-x-[-1.15] scale-y-[1.08] pointer-events-none"
                  />

                  {/* Left stacked paper edges */}
                  {leftStackLayers > 0 && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-1.5 left-0 flex pointer-events-none z-20"
                    >
                      {Array.from({ length: leftStackLayers }).map((_, i) => (
                        <div
                          key={i}
                          className="h-full w-[2px] border-l border-stone-400/50"
                          style={{ background: i % 2 === 0 ? '#EAE2CE' : '#F4EEE0' }}
                        />
                      ))}
                    </div>
                  )}

                  {/* Spine shading along inner right edge */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 right-0 w-6 sm:w-10 bg-gradient-to-l from-[#2A1D11]/25 via-[#2A1D11]/8 to-transparent pointer-events-none z-10"
                  />

                  <div className="relative z-20 h-full flex flex-col px-2 sm:px-5 pt-2.5 sm:pt-5 pb-2 sm:pb-4">
                    {/* Left Page Heading */}
                    <div className="pb-1.5 sm:pb-2.5 border-b border-stone-900/10 flex items-baseline justify-between gap-2 shrink-0">
                      <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-[#0F4D37]">
                        Leçons
                      </span>
                      <span className="text-[10px] sm:text-xs text-stone-500 tabular-nums">
                        {totalLessons} page{totalLessons > 1 ? 's' : ''}
                      </span>
                    </div>

                    {/* Winding Path of Round Numbered Lesson Circles */}
                    <div className="relative flex-1 min-h-0 overflow-y-auto py-3 sm:py-4 pr-0.5 [scrollbar-width:thin]">
                      <div className="relative flex flex-col items-center gap-2.5 sm:gap-4">
                        {/* Subtle center path thread behind round nodes */}
                        <div
                          aria-hidden="true"
                          className="absolute inset-y-4 left-1/2 -translate-x-1/2 border-l-[2px] border-dashed border-[#0F4D37]/20 pointer-events-none"
                        />

                        {lessons.map((lesson, idx) => {
                          const done = completedLessonIds.includes(lesson.id);
                          const isNodeCurrent = idx === currentStep && !allCompleted;
                          const locked = idx > currentStep && !done;
                          const isSelected = idx === activePage;

                          // Gentle Duolingo-like sinusoidal horizontal offset
                          const offsetClass =
                            idx % 4 === 1
                              ? 'translate-x-3 sm:translate-x-6'
                              : idx % 4 === 3
                                ? '-translate-x-3 sm:-translate-x-6'
                                : 'translate-x-0';

                          return (
                            <div key={lesson.id} className="relative z-10 flex flex-col items-center">
                              <button
                                ref={isSelected ? selectedNodeRef : undefined}
                                type="button"
                                onClick={() => goToPage(idx)}
                                aria-label={`Leçon ${idx + 1} : ${lesson.title}`}
                                aria-current={isSelected ? 'page' : undefined}
                                className={cn(
                                  'group relative flex items-center justify-center rounded-full transition-all duration-200 focus:outline-none',
                                  'w-9 h-9 sm:w-12 sm:h-12 shrink-0',
                                  offsetClass,
                                  // Selected halo ring shows which circle is displayed on the right page
                                  isSelected &&
                                    'ring-[2.5px] ring-[#0F4D37] ring-offset-2 ring-offset-[#F5EFE0] scale-[1.06]',
                                  // Node color states
                                  done &&
                                    'bg-[#0F4D37] text-[#FDF8EC] shadow-[0_5px_12px_-4px_rgba(15,77,55,0.55),inset_0_2px_2px_rgba(255,255,255,0.25)] hover:brightness-110',
                                  isNodeCurrent &&
                                    !done &&
                                    'bg-gradient-to-br from-[#D9AC4D] via-[#B88931] to-[#946A1E] text-[#FFFDF7] shadow-[0_6px_14px_-4px_rgba(148,106,30,0.6),inset_0_2px_2px_rgba(255,245,214,0.45)] hover:brightness-105',
                                  locked &&
                                    'bg-[#E6DFCE] text-stone-500 border border-stone-400/50 shadow-[inset_0_2px_4px_rgba(0,0,0,0.06)] hover:bg-[#DDD5C1]'
                                )}
                              >
                                <span className="text-xs sm:text-sm font-extrabold tabular-nums">
                                  {idx + 1}
                                </span>

                                {/* Tiny corner badge for done or locked state */}
                                {done && (
                                  <span
                                    aria-hidden="true"
                                    className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#E4C272] border border-[#0F4D37] flex items-center justify-center shadow-sm"
                                  >
                                    <Check className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-[#0D2E21] stroke-[3]" />
                                  </span>
                                )}
                                {locked && (
                                  <span
                                    aria-hidden="true"
                                    className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-stone-200 border border-stone-400/60 flex items-center justify-center shadow-sm"
                                  >
                                    <Lock className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-stone-600" />
                                  </span>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Left Page Bottom Legend */}
                    <div className="pt-1.5 sm:pt-2 border-t border-stone-900/10 flex items-center justify-between text-[9px] sm:text-[11px] text-stone-500 shrink-0">
                      <span className="truncate">Choisir</span>
                      <span className="tabular-nums font-semibold text-[#0F4D37]">
                        {activePage + 1}/{totalLessons}
                      </span>
                    </div>
                  </div>
                </div>

                {/* ════════════ RIGHT PAGE: SELECTED LESSON PRESENTATION (3D PAGE TURN) ════════════ */}
                <div
                  className="relative h-full overflow-hidden rounded-r-[8px] sm:rounded-r-[10px] bg-[#F6F0E2]"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <AnimatePresence initial={false} mode="wait" custom={direction}>
                    <motion.div
                      key={activeLesson?.id}
                      custom={direction}
                      variants={prefersReducedMotion ? reducedMotionVariants : pageFlipVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{
                        duration: prefersReducedMotion ? 0.2 : 0.48,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={{ backfaceVisibility: 'hidden' }}
                      className="relative h-full w-full overflow-hidden bg-[#F6F0E2]"
                    >
                      {/* Photorealistic cotton paper texture */}
                      <img
                        src={bookPaperPage}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.16] pointer-events-none"
                      />

                      {/* Right stacked paper edges */}
                      {rightStackLayers > 0 && (
                        <div
                          aria-hidden="true"
                          className="absolute inset-y-1.5 right-0 flex pointer-events-none z-20"
                        >
                          {Array.from({ length: rightStackLayers }).map((_, i) => (
                            <div
                              key={i}
                              className="h-full w-[2px] border-r border-stone-400/50"
                              style={{ background: i % 2 === 0 ? '#EAE2CE' : '#F4EEE0' }}
                            />
                          ))}
                        </div>
                      )}

                      {/* Spine fold shadow along inner left edge */}
                      <div
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 w-6 sm:w-10 bg-gradient-to-r from-[#2D1F13]/25 via-[#2D1F13]/9 to-transparent pointer-events-none z-10"
                      />

                      {/* Satin Bookmark Ribbon (active lesson only) */}
                      {isCurrent && (
                        <div
                          aria-hidden="true"
                          className="absolute top-0 right-3 sm:right-6 z-20 w-7 sm:w-8 pt-2.5 sm:pt-3 pb-4 sm:pb-5 bg-gradient-to-b from-[#0C3F2D] via-[#11543D] to-[#0B3526] text-[#F2D998] shadow-[0_6px_12px_rgba(12,35,24,0.35)] flex flex-col items-center"
                          style={{
                            clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 84%, 0 100%)',
                          }}
                        >
                          <span className="text-[9px] sm:text-[10px] font-bold tabular-nums leading-none">
                            +10
                          </span>
                          <span className="text-[7px] sm:text-[8px] font-semibold uppercase tracking-wider opacity-85 mt-0.5">
                            XP
                          </span>
                        </div>
                      )}

                      {/* Embossed Ink Stamp (completed lesson only) */}
                      {isCompleted && (
                        <div className="absolute top-3 right-2.5 sm:top-5 sm:right-5 z-20 -rotate-6 px-1.5 sm:px-2.5 py-0.5 sm:py-1 border border-[#0F4D37]/75 rounded-sm bg-[#0F4D37]/[0.06] text-[#0F4D37] flex items-center gap-1">
                          <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[2.5]" />
                          <span className="text-[8px] sm:text-[10px] font-bold uppercase tracking-wider">
                            Terminée
                          </span>
                        </div>
                      )}

                      {/* Right Page Editorial Content */}
                      <div className="relative z-10 h-full px-2.5 sm:px-6 pt-2.5 sm:pt-5 pb-2 sm:pb-4 flex flex-col justify-between">
                        {/* Top Folio Kicker */}
                        <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-stone-500 pr-7">
                          <span className="font-semibold text-[#0F4D37] tabular-nums">
                            Leçon {activePage + 1}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">
                            {isCompleted ? 'Acquise' : isCurrent ? 'En cours' : 'Scellée'}
                          </span>
                        </div>

                        {/* Center Title & Course Description */}
                        <div className={cn('my-auto py-1.5 sm:py-3 pb-7 sm:pb-9 min-h-0', isLocked && 'opacity-75')}>
                          {activeCourse?.title && (
                            <p className="text-[9px] sm:text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E6A28] mb-1 truncate">
                              {activeCourse.title}
                              {activeCourse.level ? ` · ${activeCourse.level}` : ''}
                            </p>
                          )}

                          <h2
                            className="text-[15px] sm:text-[23px] md:text-[27px] font-semibold leading-[1.15] text-stone-900 tracking-[-0.015em] line-clamp-2"
                            style={{
                              fontFamily: '"Playfair Display", Georgia, serif',
                              textWrap: 'balance',
                            }}
                          >
                            {activeLesson?.title}
                          </h2>

                          <div className="flex items-center gap-2 mt-2 sm:mt-3 mb-1.5 sm:mb-2">
                            <div className="h-px w-7 sm:w-10 bg-[#B89342]/70" />
                            <span className="text-[9px] sm:text-xs font-medium text-stone-500 tabular-nums">
                              +10 XP
                            </span>
                          </div>

                          <p className="text-[10.5px] sm:text-xs md:text-sm text-stone-600 leading-snug sm:leading-relaxed line-clamp-3 sm:line-clamp-4">
                            {activeCourse?.description
                              ? activeCourse.description
                              : isCompleted
                                ? 'Vous avez validé cette leçon. Rouvrez-la à tout moment pour réviser.'
                                : isCurrent
                                  ? 'Cette page est ouverte et prête pour votre session.'
                                  : 'Terminez les leçons précédentes pour ouvrir cette page.'}
                          </p>
                        </div>

                        {/* Bottom Action Area — ALWAYS sharp, never blurred */}
                        <div className="relative z-40 pt-2 sm:pt-3 border-t border-stone-900/10 shrink-0">
                          {!isLocked ? (
                            <button
                              type="button"
                              onClick={() => activeLesson && navigate(`/app/lesson/${activeLesson.id}`)}
                              className={cn(
                                'group w-full h-9 sm:h-10 px-2.5 sm:px-4 rounded-lg font-semibold text-[11px] sm:text-sm flex items-center justify-center gap-1.5 transition-all duration-150 focus:outline-none focus-visible:ring-4 whitespace-nowrap',
                                isCurrent &&
                                  'bg-[#0F4D37] hover:bg-[#0B3C2B] active:translate-y-[1px] text-[#FDF8EC] shadow-[0_6px_14px_-5px_rgba(15,77,55,0.65)] focus-visible:ring-[#0F4D37]/30',
                                isCompleted &&
                                  'bg-stone-900/90 hover:bg-stone-900 active:translate-y-[1px] text-[#FAF5E8] shadow-[0_6px_14px_-6px_rgba(28,25,23,0.45)] focus-visible:ring-stone-900/25'
                              )}
                            >
                              {isCompleted ? (
                                <>
                                  <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                                  <span>Revoir</span>
                                </>
                              ) : (
                                <>
                                  <span>Commencer</span>
                                  <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
                                </>
                              )}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => goToPage(currentStep)}
                              className="w-full h-9 sm:h-10 px-2 sm:px-4 rounded-lg bg-[#0F4D37] hover:bg-[#0B3C2B] active:translate-y-[1px] text-[#FDF8EC] font-semibold text-[11px] sm:text-sm flex items-center justify-center gap-1.5 shadow-[0_6px_14px_-5px_rgba(15,77,55,0.55)] transition-all duration-150 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0F4D37]/30 whitespace-nowrap"
                            >
                              <span>Leçon {currentStep + 1}</span>
                              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Sealed Page Veil — covers ONLY content above the bottom button */}
                      {isLocked && (
                        <div className="absolute inset-x-0 top-0 bottom-[64px] sm:bottom-[72px] z-30 pointer-events-none flex flex-col justify-end">
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-[#EFE9DA]/40 backdrop-blur-[1.5px]"
                          />
                          <div className="relative w-full h-[2px] sm:h-[3px] bg-gradient-to-r from-[#8C6D32]/65 via-[#C8A456] to-[#8C6D32]/65 flex items-center justify-center">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[radial-gradient(circle_at_35%_30%,#C99F4F_0%,#8F6B29_68%,#614616_100%)] shadow-[0_6px_14px_rgba(40,28,10,0.42),inset_0_2px_2px_rgba(255,235,190,0.45),inset_0_-2px_4px_rgba(30,20,5,0.45)] border-2 border-[#E3C67E]/65 flex items-center justify-center">
                              <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FBF0D1]" />
                            </div>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Prev / Next Controls (only when book is open) */}
      {isBookOpen && (
        <div className="w-full max-w-[500px] sm:max-w-[680px] md:max-w-[820px] lg:max-w-[880px] shrink-0 flex items-center justify-between gap-3 px-1">
          <button
            type="button"
            onClick={() => goToPage(activePage - 1)}
            disabled={activePage <= 0}
            className={cn(
              'inline-flex items-center gap-1 h-8 px-3 rounded-lg text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0',
              activePage <= 0
                ? 'text-stone-400 cursor-not-allowed'
                : 'text-stone-800 bg-white/75 hover:bg-white shadow-sm border border-stone-900/10 active:scale-[0.98]'
            )}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Précédente
          </button>

          <span className="text-[11px] sm:text-xs font-semibold text-stone-700 tabular-nums">
            {activePage + 1} / {totalLessons}
          </span>

          <button
            type="button"
            onClick={() => goToPage(activePage + 1)}
            disabled={activePage >= totalLessons - 1}
            className={cn(
              'inline-flex items-center gap-1 h-8 px-3 rounded-lg text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0',
              activePage >= totalLessons - 1
                ? 'text-stone-400 cursor-not-allowed'
                : 'text-stone-800 bg-white/75 hover:bg-white shadow-sm border border-stone-900/10 active:scale-[0.98]'
            )}
          >
            Suivante
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
