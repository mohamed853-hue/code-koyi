import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { topic, language, exerciseType } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const languageNames: Record<string, string> = {
      'ha': 'Hausa',
      'za': 'Zarma',
      'ta': 'Tamashek'
    };

    const langName = languageNames[language] || language;

    const systemPrompt = `Tu es un expert en création de contenu pédagogique pour l'apprentissage des langues du Niger.
Tu dois générer du contenu éducatif de haute qualité pour l'apprentissage de la langue ${langName}.

Réponds UNIQUEMENT avec un objet JSON valide, sans texte supplémentaire, sans bloc de code markdown.`;

    const userPrompt = `Génère un exercice de type "${exerciseType}" sur le thème "${topic}" pour apprendre la langue ${langName}.

L'exercice doit inclure:
1. Une phrase ou question principale (prompt) en français
2. La réponse correcte en ${langName}
3. 3 distracteurs (mauvaises réponses plausibles) en ${langName}

Format de réponse JSON:
{
  "prompt": "la phrase ou question en français",
  "correct_answer": "la bonne réponse en ${langName}",
  "distractors": ["distractor1", "distractor2", "distractor3"],
  "explanation": "courte explication pédagogique en français"
}`;

    console.log('Calling Lovable AI Gateway with topic:', topic, 'language:', language);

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
        temperature: 0.7,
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
          error: 'Crédit insuffisant. Veuillez ajouter des crédits à votre compte.' 
        }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    console.log('AI Response content:', content);

    // Parse the JSON response
    let parsedContent;
    try {
      // Clean the response - remove markdown code blocks if present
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
      // Return a fallback structure
      parsedContent = {
        prompt: `Exercice sur "${topic}" en ${langName}`,
        correct_answer: "Contenu généré",
        distractors: ["Option A", "Option B", "Option C"],
        explanation: "L'IA a généré ce contenu mais le format n'était pas optimal."
      };
    }

    return new Response(JSON.stringify(parsedContent), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in generate-content function:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Erreur inconnue' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
