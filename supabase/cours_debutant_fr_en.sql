-- KOYI: COURS DE DEBUTANT FRANCAIS <-> ANGLAIS
-- A executer apres setup.sql et apres avoir attribue le role admin.
-- Ce script est re-executable: les langues sont mises a jour, les cours/lecons/exercices
-- existants avec ces UUID deterministes ne sont pas ecrases.
-- Les exercices audio et de prononciation sont volontairement exclus.

-- Langues utilisees par les deux cours. Elles deviennent disponibles dans l'application.
INSERT INTO public.languages (code, name, flag_emoji, is_active)
VALUES
  ('fr', 'Français', '🇫🇷', true),
  ('en', 'English', '🇬🇧', true)
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name,
    flag_emoji = EXCLUDED.flag_emoji,
    is_active = true;

-- Les cours standards doivent appartenir a un compte ayant le role admin.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE role = 'admin'::public.app_role
  ) THEN
    RAISE EXCEPTION 'Aucun administrateur trouve. Cree le compte admin et attribue-lui le role admin avant ce script.';
  END IF;
END
$$;

-- COURS 1: apprendre l'anglais depuis le francais.
INSERT INTO public.courses
  (id, title, language_code, source_language, level, description, user_id)
SELECT
  'd0400000-0000-4000-8000-000000000001'::uuid,
  'Anglais débutant - depuis le français',
  'en',
  'fr',
  'débutant',
  'Premiers mots et phrases utiles en anglais, expliques en francais.',
  roles.user_id
FROM public.user_roles AS roles
WHERE roles.role = 'admin'::public.app_role
ORDER BY roles.created_at
LIMIT 1
ON CONFLICT (id) DO NOTHING;

-- COURS 2: apprendre le francais depuis l'anglais.
INSERT INTO public.courses
  (id, title, language_code, source_language, level, description, user_id)
SELECT
  'd0400000-0000-4000-8000-000000000002'::uuid,
  'French for beginners - from English',
  'fr',
  'en',
  'débutant',
  'Basic French words and useful phrases, explained in English.',
  roles.user_id
FROM public.user_roles AS roles
WHERE roles.role = 'admin'::public.app_role
ORDER BY roles.created_at
LIMIT 1
ON CONFLICT (id) DO NOTHING;

-- Six lecons: greetings, introductions, and everyday phrases in both directions.
INSERT INTO public.lessons (id, course_id, title, order_index)
VALUES
  ('d0400000-0000-4000-8000-000000001001', 'd0400000-0000-4000-8000-000000000001', 'Salutations et politesse', 1),
  ('d0400000-0000-4000-8000-000000001002', 'd0400000-0000-4000-8000-000000000001', 'Se présenter', 2),
  ('d0400000-0000-4000-8000-000000001003', 'd0400000-0000-4000-8000-000000000001', 'Phrases du quotidien', 3),
  ('d0400000-0000-4000-8000-000000000201', 'd0400000-0000-4000-8000-000000000002', 'Greetings and politeness', 1),
  ('d0400000-0000-4000-8000-000000000202', 'd0400000-0000-4000-8000-000000000002', 'Introducing yourself', 2),
  ('d0400000-0000-4000-8000-000000000203', 'd0400000-0000-4000-8000-000000000002', 'Everyday phrases', 3)
ON CONFLICT (id) DO NOTHING;

-- Exercices anglais: cartes, QCM et vrai/faux; aucun audio requis.
INSERT INTO public.exercises
  (id, lesson_id, type, prompt, correct_answer, distractors)
VALUES
  ('d0400000-0000-4000-8000-000000001101', 'd0400000-0000-4000-8000-000000001001', 'flashcard',
   'Bonjour !', 'Hello!', ARRAY[]::text[]),
  ('d0400000-0000-4000-8000-000000001102', 'd0400000-0000-4000-8000-000000001001', 'multiple_choice',
   'Comment dit-on « Merci » en anglais ?', 'Thank you.', ARRAY['Please.', 'Goodbye.', 'Sorry.']),
  ('d0400000-0000-4000-8000-000000001103', 'd0400000-0000-4000-8000-000000001001', 'true_false',
   '« Please » signifie « S''il vous plaît ». Vrai ou faux ?', 'true', ARRAY['false']),

  ('d0400000-0000-4000-8000-000000001201', 'd0400000-0000-4000-8000-000000001002', 'multiple_choice',
   'Comment traduire « Je m''appelle Amina » ?', 'My name is Amina.', ARRAY['I am Amina from.', 'How are you, Amina?', 'My friend is Amina.']),
  ('d0400000-0000-4000-8000-000000001202', 'd0400000-0000-4000-8000-000000001002', 'flashcard',
   'Comment tu t''appelles ?', 'What is your name?', ARRAY[]::text[]),
  ('d0400000-0000-4000-8000-000000001203', 'd0400000-0000-4000-8000-000000001002', 'multiple_choice',
   'Choisis la traduction de « Je viens du Niger. »', 'I am from Niger.', ARRAY['I live in Nigeria.', 'I speak Niger.', 'I am going to Niger.']),

  ('d0400000-0000-4000-8000-000000001301', 'd0400000-0000-4000-8000-000000001003', 'flashcard',
   'Je ne comprends pas.', 'I don''t understand.', ARRAY[]::text[]),
  ('d0400000-0000-4000-8000-000000001302', 'd0400000-0000-4000-8000-000000001003', 'multiple_choice',
   'Comment demander de l''aide en anglais ?', 'Can you help me?', ARRAY['Can I see you?', 'Do you know me?', 'Can you hear this?']),
  ('d0400000-0000-4000-8000-000000001303', 'd0400000-0000-4000-8000-000000001003', 'multiple_choice',
   'Comment traduire « Où sont les toilettes ? »', 'Where is the bathroom?', ARRAY['Where is the hotel?', 'Where is the station?', 'Where is my room?']),

-- Exercices francais: les memes bases dans le sens anglais vers francais.
  ('d0400000-0000-4000-8000-000000002101', 'd0400000-0000-4000-8000-000000000201', 'flashcard',
   'Hello!', 'Bonjour !', ARRAY[]::text[]),
  ('d0400000-0000-4000-8000-000000002102', 'd0400000-0000-4000-8000-000000000201', 'multiple_choice',
   'What does “Thank you” mean in French?', 'Merci.', ARRAY['Bonjour.', 'Au revoir.', 'Pardon.']),
  ('d0400000-0000-4000-8000-000000002103', 'd0400000-0000-4000-8000-000000000201', 'true_false',
   '“Good night” means “Bonne nuit”. True or false?', 'true', ARRAY['false']),

  ('d0400000-0000-4000-8000-000000002201', 'd0400000-0000-4000-8000-000000000202', 'flashcard',
   'What is your name?', 'Comment tu t''appelles ?', ARRAY[]::text[]),
  ('d0400000-0000-4000-8000-000000002202', 'd0400000-0000-4000-8000-000000000202', 'multiple_choice',
   'Translate “I am from Niger.”', 'Je viens du Niger.', ARRAY['Je vais au Niger.', 'Je parle du Niger.', 'Je suis en Nigeria.']),
  ('d0400000-0000-4000-8000-000000002203', 'd0400000-0000-4000-8000-000000000202', 'multiple_choice',
   'How do you say “Nice to meet you” in French?', 'Enchanté(e).', ARRAY['À bientôt.', 'Bon appétit.', 'Bonne chance.']),

  ('d0400000-0000-4000-8000-000000002301', 'd0400000-0000-4000-8000-000000000203', 'flashcard',
   'I don''t understand.', 'Je ne comprends pas.', ARRAY[]::text[]),
  ('d0400000-0000-4000-8000-000000002302', 'd0400000-0000-4000-8000-000000000203', 'multiple_choice',
   'Translate “Can you help me?”', 'Pouvez-vous m''aider ?', ARRAY['Pouvez-vous m''attendre ?', 'Est-ce que tu me connais ?', 'Puis-je vous entendre ?']),
  ('d0400000-0000-4000-8000-000000002303', 'd0400000-0000-4000-8000-000000000203', 'multiple_choice',
   'What does “Where is the bathroom?” mean?', 'Où sont les toilettes ?', ARRAY['Où est la gare ?', 'Où est ma chambre ?', 'Où est le restaurant ?'])
ON CONFLICT (id) DO NOTHING;
