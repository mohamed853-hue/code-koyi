export interface Course {
  id: string;
  title: string;
  language_code: string;
  source_language: string;
  level: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  user_id: string;
}

export interface Lesson {
  id: string;
  course_id: string;
  title: string;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface Exercise {
  id: string;
  lesson_id: string;
  type: string;
  prompt: string;
  correct_answer: string;
  distractors: string[];
  audio_url: string | null;
  created_at: string;
  updated_at: string;
}

// Legacy type - now languages are loaded dynamically from database
export type LanguageCode = string;

// Legacy constant - use useLanguages() hook instead for dynamic languages
export const LANGUAGES: Record<string, string> = {
  ha: 'Hausa',
  za: 'Zarma',
  ta: 'Tamashek',
};

export const LEVELS = [
  'débutant',
  'intermédiaire',
  'avancé',
] as const;

// 7 exercise types synchronized with user app
export const EXERCISE_TYPES = [
  'flashcard',
  'multiple_choice',
  'sentence_reconstruction',
  'listen_write',
  'matching_pairs',
  'fill_blank',
  'true_false',
] as const;

export const EXERCISE_TYPE_LABELS: Record<typeof EXERCISE_TYPES[number], string> = {
  flashcard: 'Flashcard',
  multiple_choice: 'QCM',
  sentence_reconstruction: 'Reconstruction de phrase',
  listen_write: 'Écouter & Écrire',
  matching_pairs: 'Paires correspondantes',
  fill_blank: 'Texte à trous',
  true_false: 'Vrai / Faux',
};

export const EXERCISE_TYPE_ICONS: Record<typeof EXERCISE_TYPES[number], string> = {
  flashcard: '🔄',
  multiple_choice: '✅',
  sentence_reconstruction: '🧩',
  listen_write: '🎧',
  matching_pairs: '🔗',
  fill_blank: '📝',
  true_false: '⚖️',
};
