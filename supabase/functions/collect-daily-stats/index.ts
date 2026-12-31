import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Starting daily stats collection...');
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Get yesterday's date (for collecting complete day stats)
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const dateStr = yesterday.toISOString().split('T')[0];
    
    console.log(`Collecting stats for date: ${dateStr}`);
    
    // Check if stats already exist for this date
    const { data: existingStats } = await supabase
      .from('daily_stats')
      .select('id')
      .eq('date', dateStr)
      .maybeSingle();
    
    if (existingStats) {
      console.log('Stats already exist for this date, skipping...');
      return new Response(JSON.stringify({ 
        success: true, 
        message: 'Stats already collected for this date' 
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    // Calculate active users (users with activity on this date)
    const { count: activeUsersCount } = await supabase
      .from('user_profiles')
      .select('*', { count: 'exact', head: true })
      .gte('last_activity_at', `${dateStr}T00:00:00`)
      .lt('last_activity_at', `${dateStr}T23:59:59`);
    
    // Calculate new users (users created on this date)
    const { count: newUsersCount } = await supabase
      .from('user_profiles')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', `${dateStr}T00:00:00`)
      .lt('created_at', `${dateStr}T23:59:59`);
    
    // Calculate lessons completed on this date
    const { count: lessonsCompletedCount } = await supabase
      .from('user_lesson_progress')
      .select('*', { count: 'exact', head: true })
      .eq('is_completed', true)
      .gte('completed_at', `${dateStr}T00:00:00`)
      .lt('completed_at', `${dateStr}T23:59:59`);
    
    // Calculate XP earned on this date
    const { data: xpData } = await supabase
      .from('user_lesson_progress')
      .select('xp_earned')
      .gte('completed_at', `${dateStr}T00:00:00`)
      .lt('completed_at', `${dateStr}T23:59:59`);
    
    const xpEarned = xpData?.reduce((sum, row) => sum + (row.xp_earned || 0), 0) || 0;
    
    console.log('Stats calculated:', {
      active_users: activeUsersCount || 0,
      new_users: newUsersCount || 0,
      lessons_completed: lessonsCompletedCount || 0,
      xp_earned: xpEarned
    });
    
    // Insert the stats
    const { error: insertError } = await supabase
      .from('daily_stats')
      .insert({
        date: dateStr,
        active_users: activeUsersCount || 0,
        new_users: newUsersCount || 0,
        lessons_completed: lessonsCompletedCount || 0,
        xp_earned: xpEarned
      });
    
    if (insertError) {
      console.error('Error inserting stats:', insertError);
      throw insertError;
    }
    
    console.log('Daily stats collected successfully!');
    
    return new Response(JSON.stringify({ 
      success: true,
      date: dateStr,
      stats: {
        active_users: activeUsersCount || 0,
        new_users: newUsersCount || 0,
        lessons_completed: lessonsCompletedCount || 0,
        xp_earned: xpEarned
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
    
  } catch (error) {
    console.error('Error in collect-daily-stats:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
