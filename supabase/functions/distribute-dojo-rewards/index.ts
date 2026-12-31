import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Reward points for top 3
const TOP_3_REWARDS = [
  { rank: 1, points: 500 },
  { rank: 2, points: 300 },
  { rank: 3, points: 150 },
]

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    console.log('Starting weekly Dojo rewards distribution...')

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Get last week's start date
    const now = new Date()
    const dayOfWeek = now.getDay()
    const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1)
    const thisWeekStart = new Date(now.setDate(diff))
    thisWeekStart.setHours(0, 0, 0, 0)
    
    // Last week start
    const lastWeekStart = new Date(thisWeekStart)
    lastWeekStart.setDate(lastWeekStart.getDate() - 7)
    const lastWeekStartStr = lastWeekStart.toISOString().split('T')[0]

    console.log(`Processing rewards for week starting: ${lastWeekStartStr}`)

    // Get all dojo scores for last week
    const { data: dojoScores, error: scoresError } = await supabase
      .from('dojo_scores')
      .select('*')
      .eq('week_start', lastWeekStartStr)

    if (scoresError) {
      console.error('Error fetching dojo scores:', scoresError)
      throw scoresError
    }

    if (!dojoScores || dojoScores.length === 0) {
      console.log('No dojo scores found for last week')
      return new Response(
        JSON.stringify({ message: 'No scores to process', distributed: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get all friend relationships
    const { data: friendships, error: friendsError } = await supabase
      .from('friends')
      .select('user_id, friend_id')

    if (friendsError) {
      console.error('Error fetching friendships:', friendsError)
      throw friendsError
    }

    // Get challenges completed last week
    const { data: challenges, error: challengesError } = await supabase
      .from('dojo_challenges')
      .select('user_id')
      .eq('is_completed', true)
      .gte('challenge_date', lastWeekStartStr)
      .lt('challenge_date', thisWeekStart.toISOString().split('T')[0])

    if (challengesError) {
      console.error('Error fetching challenges:', challengesError)
    }

    // Get course plays from last week
    const { data: coursePlays, error: playsError } = await supabase
      .from('course_plays')
      .select('user_id')
      .gte('created_at', lastWeekStart.toISOString())
      .lt('created_at', thisWeekStart.toISOString())

    if (playsError) {
      console.error('Error fetching course plays:', playsError)
    }

    // Build friend groups (each user with their friends)
    const userFriendGroups: Map<string, Set<string>> = new Map()
    
    friendships?.forEach((f) => {
      // Add friend to user's group
      if (!userFriendGroups.has(f.user_id)) {
        userFriendGroups.set(f.user_id, new Set([f.user_id]))
      }
      userFriendGroups.get(f.user_id)!.add(f.friend_id)

      // Add user to friend's group
      if (!userFriendGroups.has(f.friend_id)) {
        userFriendGroups.set(f.friend_id, new Set([f.friend_id]))
      }
      userFriendGroups.get(f.friend_id)!.add(f.user_id)
    })

    // Calculate Dojo points for each user
    const userPoints: Map<string, number> = new Map()
    
    dojoScores.forEach((score) => {
      const exercisePoints = (score.exercises_completed || 0) * 10
      const challengePoints = (challenges?.filter(c => c.user_id === score.user_id).length || 0) * 50
      const coursePlayPoints = (coursePlays?.filter(p => p.user_id === score.user_id).length || 0) * 25
      
      userPoints.set(score.user_id, exercisePoints + challengePoints + coursePlayPoints)
    })

    // Track rewards to distribute (avoid duplicates)
    const rewardsToDistribute: Map<string, number> = new Map()

    // For each user, find their rank among friends and assign rewards
    userFriendGroups.forEach((friendGroup, userId) => {
      const friendScores: { userId: string; points: number }[] = []
      
      friendGroup.forEach((friendId) => {
        const points = userPoints.get(friendId) || 0
        if (points > 0) {
          friendScores.push({ userId: friendId, points })
        }
      })

      // Sort by points descending
      friendScores.sort((a, b) => b.points - a.points)

      // Assign rewards to top 3 (only if they have points)
      friendScores.slice(0, 3).forEach((score, index) => {
        const reward = TOP_3_REWARDS[index]
        if (reward && score.points > 0) {
          const currentReward = rewardsToDistribute.get(score.userId) || 0
          // Keep the highest reward if user is in multiple friend groups
          rewardsToDistribute.set(score.userId, Math.max(currentReward, reward.points))
        }
      })
    })

    console.log(`Distributing rewards to ${rewardsToDistribute.size} users`)

    // Get current week start for new score entries
    const currentWeekStart = thisWeekStart.toISOString().split('T')[0]
    let distributedCount = 0

    // Distribute rewards by adding to current week's dojo_scores
    for (const [userId, rewardPoints] of rewardsToDistribute) {
      // Check if user already has a score for current week
      const { data: existingScore } = await supabase
        .from('dojo_scores')
        .select('*')
        .eq('user_id', userId)
        .eq('week_start', currentWeekStart)
        .single()

      if (existingScore) {
        // Update existing score
        const { error: updateError } = await supabase
          .from('dojo_scores')
          .update({ 
            xp_earned: (existingScore.xp_earned || 0) + rewardPoints,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingScore.id)

        if (updateError) {
          console.error(`Error updating score for user ${userId}:`, updateError)
        } else {
          console.log(`Added ${rewardPoints} reward points to user ${userId}`)
          distributedCount++
        }
      } else {
        // Create new score entry
        const { error: insertError } = await supabase
          .from('dojo_scores')
          .insert({
            user_id: userId,
            week_start: currentWeekStart,
            xp_earned: rewardPoints,
            exercises_completed: 0
          })

        if (insertError) {
          console.error(`Error inserting score for user ${userId}:`, insertError)
        } else {
          console.log(`Created new score with ${rewardPoints} reward points for user ${userId}`)
          distributedCount++
        }
      }
    }

    console.log(`Successfully distributed rewards to ${distributedCount} users`)

    return new Response(
      JSON.stringify({ 
        message: 'Rewards distributed successfully',
        distributed: distributedCount,
        week: lastWeekStartStr
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error in distribute-dojo-rewards:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
