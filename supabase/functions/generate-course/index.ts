import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const EXERCISE_TYPES = [
  'flashcard',
  'multiple_choice',
  'true_false',
  'sentence_reconstruction',
  'listen_write',
  'matching_pairs',
  'fill_blank'
];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { courseTitle, sourceLanguage, targetLanguage, level, contentText, userId, previewOnly } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }
    
    if (!previewOnly && (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY)) {
      throw new Error('Supabase configuration is missing');
    }

    const languageNames: Record<string, string> = {
      'ha': 'Hausa',
      'za': 'Zarma',
      'ta': 'Tamashek',
      'fr': 'Français'
    };

    const sourceLangName = languageNames[sourceLanguage] || sourceLanguage;
    const targetLangName = languageNames[targetLanguage] || targetLanguage;

    const systemPrompt = `Tu es un expert en création de cours de langues du Niger.
Tu dois analyser le texte fourni et créer un cours structuré avec des leçons et exercices variés.
Tu dois TOUJOURS répondre avec un JSON valide, sans texte supplémentaire.
Tu dois utiliser les 7 types d'exercices disponibles de manière équilibrée.`;

    const userPrompt = `Analyse ce texte et crée un cours pour apprendre ${targetLangName} depuis ${sourceLangName} pour le niveau "${level}":

"""
${contentText}
"""

Génère une structure de cours avec 3-5 leçons, chaque leçon ayant 3-5 exercices VARIÉS.

Les 7 types d'exercices disponibles sont:
1. "flashcard" - Carte avec mot/phrase à mémoriser (prompt = mot en ${sourceLangName}, correct_answer = traduction en ${targetLangName})
2. "multiple_choice" - QCM avec 4 options (prompt = question, correct_answer = bonne réponse, distractors = 3 mauvaises réponses)
3. "true_false" - Vrai ou Faux (prompt = affirmation, correct_answer = "true" ou "false")
4. "sentence_reconstruction" - Remettre les mots dans l'ordre (prompt = phrase en ${sourceLangName}, correct_answer = mots en ${targetLangName} séparés par |)
5. "listen_write" - Écouter et écrire (prompt = phrase à écouter, correct_answer = transcription exacte)
6. "matching_pairs" - Associer des paires (prompt = "Associe les paires", correct_answer = paires format "mot1:traduction1|mot2:traduction2|mot3:traduction3")
7. "fill_blank" - Compléter le texte à trous (prompt = phrase avec ___ pour le trou, correct_answer = mot manquant)

IMPORTANT: Utilise TOUS les types d'exercices de manière équilibrée dans le cours.

Réponds UNIQUEMENT avec ce format JSON:
{
  "description": "Description courte du cours (max 100 caractères)",
  "lessons": [
    {
      "title": "Titre de la leçon",
      "exercises": [
        {
          "type": "flashcard",
          "prompt": "Bonjour",
          "correct_answer": "Sannu",
          "distractors": []
        },
        {
          "type": "multiple_choice",
          "prompt": "Comment dit-on 'merci' en ${targetLangName}?",
          "correct_answer": "Na gode",
          "distractors": ["Sannu", "Sai anjima", "Ina kwana"]
        },
        {
          "type": "true_false",
          "prompt": "'Sannu' signifie 'Au revoir' en ${targetLangName}",
          "correct_answer": "false",
          "distractors": []
        },
        {
          "type": "sentence_reconstruction",
          "prompt": "Comment vas-tu?",
          "correct_answer": "Yaya|kake|?",
          "distractors": []
        },
        {
          "type": "fill_blank",
          "prompt": "Je m'appelle ___ (compléter avec 'Mohamed')",
          "correct_answer": "Mohamed",
          "distractors": []
        }
      ]
    }
  ]
}`;

    console.log('Calling Lovable AI Gateway to generate course structure');
    console.log('Preview mode:', previewOnly);

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ 
          error: 'Limite de requêtes atteinte. Veuillez réessayer dans quelques instants.' 
        }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      if (response.status === 402) {
        return new Response(JSON.stringify({ 
          error: 'Crédits insuffisants. Veuillez recharger votre compte.' 
        }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    console.log('AI Response received, parsing...');

    // Parse the JSON response
    let parsedContent;
    try {
      let cleanContent = content.trim();
      if (cleanContent.startsWith('```json')) {
        cleanContent = cleanContent.slice(7);
      }
      if (cleanContent.startsWith('```')) {
        cleanContent = cleanContent.slice(3);
      }
      if (cleanContent.endsWith('```')) {
        cleanContent = cleanContent.slice(0, -3);
      }
      parsedContent = JSON.parse(cleanContent.trim());
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      console.error('Raw content:', content);
      throw new Error('Erreur de parsing de la réponse IA');
    }

    // Validate exercise types
    const validTypes = new Set(EXERCISE_TYPES);
    for (const lesson of parsedContent.lessons) {
      for (const exercise of lesson.exercises) {
        if (!validTypes.has(exercise.type)) {
          console.warn(`Invalid exercise type "${exercise.type}", defaulting to multiple_choice`);
          exercise.type = 'multiple_choice';
        }
      }
    }

    // If preview only, return the generated content without saving
    if (previewOnly) {
      const exerciseTypeCounts: Record<string, number> = {};
      let totalExercises = 0;
      
      for (const lesson of parsedContent.lessons) {
        for (const exercise of lesson.exercises) {
          exerciseTypeCounts[exercise.type] = (exerciseTypeCounts[exercise.type] || 0) + 1;
          totalExercises++;
        }
      }

      return new Response(JSON.stringify({
        success: true,
        preview: true,
        content: parsedContent,
        lessonsCount: parsedContent.lessons.length,
        exercisesCount: totalExercises,
        exerciseTypes: exerciseTypeCounts,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Save to database
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Create the course in the database
    const { data: course, error: courseError } = await supabase
      .from('courses')
      .insert({
        title: courseTitle,
        language_code: targetLanguage,
        source_language: sourceLanguage,
        level,
        description: parsedContent.description,
        user_id: userId,
      })
      .select()
      .single();

    if (courseError) {
      console.error('Error creating course:', courseError);
      throw new Error('Erreur lors de la création du cours');
    }

    console.log('Course created:', course.id);

    // Create lessons and exercises
    let totalExercises = 0;
    const exerciseTypeCounts: Record<string, number> = {};

    for (let i = 0; i < parsedContent.lessons.length; i++) {
      const lessonData = parsedContent.lessons[i];
      
      const { data: lesson, error: lessonError } = await supabase
        .from('lessons')
        .insert({
          course_id: course.id,
          title: lessonData.title,
          order_index: i,
        })
        .select()
        .single();

      if (lessonError) {
        console.error('Error creating lesson:', lessonError);
        continue;
      }

      console.log('Lesson created:', lesson.id);

      // Create exercises for this lesson
      if (lessonData.exercises && lessonData.exercises.length > 0) {
        const exercisesToInsert = lessonData.exercises.map((ex: any) => {
          const type = validTypes.has(ex.type) ? ex.type : 'multiple_choice';
          exerciseTypeCounts[type] = (exerciseTypeCounts[type] || 0) + 1;
          
          return {
            lesson_id: lesson.id,
            type,
            prompt: ex.prompt,
            correct_answer: ex.correct_answer,
            distractors: ex.distractors || [],
          };
        });

        const { error: exerciseError } = await supabase
          .from('exercises')
          .insert(exercisesToInsert);

        if (exerciseError) {
          console.error('Error creating exercises:', exerciseError);
        } else {
          totalExercises += exercisesToInsert.length;
          console.log(`Created ${exercisesToInsert.length} exercises for lesson ${lesson.id}`);
        }
      }
    }

    console.log('Exercise type distribution:', exerciseTypeCounts);

    return new Response(JSON.stringify({ 
      success: true, 
      courseId: course.id,
      lessonsCount: parsedContent.lessons.length,
      exercisesCount: totalExercises,
      exerciseTypes: exerciseTypeCounts,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in generate-course function:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Erreur inconnue' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
