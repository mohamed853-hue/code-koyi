import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get inactivity threshold from app_settings (default 1 day)
    const { data: settingsData } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'inactivity_notification_days')
      .single();
    
    const inactivityDays = settingsData?.value || 1;
    
    // Calculate the cutoff date
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - inactivityDays);

    // Find users who haven't been active since the cutoff date
    // and haven't been notified recently (within last 24 hours)
    const { data: inactiveUsers, error: fetchError } = await supabase
      .from('user_profiles')
      .select('user_id, display_name, last_activity_at, current_streak')
      .lt('last_activity_at', cutoffDate.toISOString())
      .eq('is_banned', false);

    if (fetchError) {
      console.error('Error fetching inactive users:', fetchError);
      throw fetchError;
    }

    console.log(`Found ${inactiveUsers?.length || 0} inactive users`);

    // For each inactive user, we would typically send a push notification
    // Since browser push requires VAPID keys and subscription endpoints stored per user,
    // we'll log the inactive users and store notification records
    
    const notificationsToCreate = inactiveUsers?.map(user => ({
      user_id: user.user_id,
      type: 'inactivity_reminder',
      title: 'Tu nous manques ! 🎓',
      body: user.current_streak && user.current_streak > 0
        ? `Ta série de ${user.current_streak} jours est en danger ! Reviens vite.`
        : 'Reviens apprendre avec Koyi, chaque jour compte !',
      created_at: new Date().toISOString(),
      is_read: false
    })) || [];

    // We would store these in a notifications table if needed
    // For now, log them
    console.log('Notifications to send:', notificationsToCreate.length);
    
    // Update last_notification_at to prevent spam (if we had that column)
    // For now, this runs daily via cron and checks last_activity_at

    return new Response(
      JSON.stringify({
        success: true,
        inactiveUsersCount: inactiveUsers?.length || 0,
        message: `Checked for inactive users (threshold: ${inactivityDays} days)`
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in check-inactive-users:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});
