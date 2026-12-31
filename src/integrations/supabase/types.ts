export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          created_at: string
          description: string | null
          id: string
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          key: string
          updated_at?: string
          value?: Json
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      badges: {
        Row: {
          color: string | null
          condition_type: string
          condition_value: number | null
          created_at: string
          description: string | null
          emoji: string | null
          id: string
          is_active: boolean | null
          name: string
        }
        Insert: {
          color?: string | null
          condition_type: string
          condition_value?: number | null
          created_at?: string
          description?: string | null
          emoji?: string | null
          id?: string
          is_active?: boolean | null
          name: string
        }
        Update: {
          color?: string | null
          condition_type?: string
          condition_value?: number | null
          created_at?: string
          description?: string | null
          emoji?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
        }
        Relationships: []
      }
      challenge_pairs: {
        Row: {
          challenge_id: string
          created_at: string
          id: string
          order_index: number | null
          source_text: string
          target_text: string
        }
        Insert: {
          challenge_id: string
          created_at?: string
          id?: string
          order_index?: number | null
          source_text: string
          target_text: string
        }
        Update: {
          challenge_id?: string
          created_at?: string
          id?: string
          order_index?: number | null
          source_text?: string
          target_text?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_pairs_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "friend_challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      coop_boss_battles: {
        Row: {
          boss_current_health: number
          boss_max_health: number
          boss_name: string
          course_id: string | null
          created_at: string
          creator_health: number
          creator_id: string
          id: string
          max_player_health: number
          partner_health: number
          partner_id: string | null
          status: string
          updated_at: string
          winner: string | null
        }
        Insert: {
          boss_current_health?: number
          boss_max_health?: number
          boss_name?: string
          course_id?: string | null
          created_at?: string
          creator_health?: number
          creator_id: string
          id?: string
          max_player_health?: number
          partner_health?: number
          partner_id?: string | null
          status?: string
          updated_at?: string
          winner?: string | null
        }
        Update: {
          boss_current_health?: number
          boss_max_health?: number
          boss_name?: string
          course_id?: string | null
          created_at?: string
          creator_health?: number
          creator_id?: string
          id?: string
          max_player_health?: number
          partner_health?: number
          partner_id?: string | null
          status?: string
          updated_at?: string
          winner?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coop_boss_battles_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "user_created_courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_favorites: {
        Row: {
          course_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_favorites_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "user_created_courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_likes: {
        Row: {
          course_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_likes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "user_created_courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_plays: {
        Row: {
          completed_at: string | null
          course_id: string
          created_at: string
          exercises_correct: number | null
          exercises_total: number | null
          id: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          course_id: string
          created_at?: string
          exercises_correct?: number | null
          exercises_total?: number | null
          id?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          course_id?: string
          created_at?: string
          exercises_correct?: number | null
          exercises_total?: number | null
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      course_ratings: {
        Row: {
          course_id: string
          created_at: string
          id: string
          rating: number
          user_id: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          rating: number
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_ratings_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "user_created_courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_shares: {
        Row: {
          course_id: string
          created_at: string
          id: string
          receiver_id: string
          sender_id: string
          status: string | null
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          receiver_id: string
          sender_id: string
          status?: string | null
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          receiver_id?: string
          sender_id?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_shares_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "user_created_courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_tags: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          icon: string | null
          id: string
          name: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      courses: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          language_code: string
          level: string
          source_language: string | null
          tags: string[] | null
          title: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          language_code: string
          level?: string
          source_language?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          language_code?: string
          level?: string
          source_language?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      daily_stats: {
        Row: {
          active_users: number | null
          created_at: string
          date: string
          id: string
          lessons_completed: number | null
          new_users: number | null
          xp_earned: number | null
        }
        Insert: {
          active_users?: number | null
          created_at?: string
          date: string
          id?: string
          lessons_completed?: number | null
          new_users?: number | null
          xp_earned?: number | null
        }
        Update: {
          active_users?: number | null
          created_at?: string
          date?: string
          id?: string
          lessons_completed?: number | null
          new_users?: number | null
          xp_earned?: number | null
        }
        Relationships: []
      }
      dojo_badges: {
        Row: {
          color: string | null
          condition_type: string
          condition_value: number | null
          created_at: string
          description: string | null
          emoji: string | null
          id: string
          name: string
        }
        Insert: {
          color?: string | null
          condition_type: string
          condition_value?: number | null
          created_at?: string
          description?: string | null
          emoji?: string | null
          id?: string
          name: string
        }
        Update: {
          color?: string | null
          condition_type?: string
          condition_value?: number | null
          created_at?: string
          description?: string | null
          emoji?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      dojo_challenges: {
        Row: {
          challenge_date: string
          challenge_type: string
          completed_at: string | null
          created_at: string
          exercises_completed: number | null
          exercises_required: number | null
          id: string
          is_completed: boolean | null
          user_id: string
          xp_reward: number | null
        }
        Insert: {
          challenge_date?: string
          challenge_type?: string
          completed_at?: string | null
          created_at?: string
          exercises_completed?: number | null
          exercises_required?: number | null
          id?: string
          is_completed?: boolean | null
          user_id: string
          xp_reward?: number | null
        }
        Update: {
          challenge_date?: string
          challenge_type?: string
          completed_at?: string | null
          created_at?: string
          exercises_completed?: number | null
          exercises_required?: number | null
          id?: string
          is_completed?: boolean | null
          user_id?: string
          xp_reward?: number | null
        }
        Relationships: []
      }
      dojo_scores: {
        Row: {
          created_at: string
          exercises_completed: number | null
          id: string
          updated_at: string
          user_id: string
          week_start: string
          xp_earned: number | null
        }
        Insert: {
          created_at?: string
          exercises_completed?: number | null
          id?: string
          updated_at?: string
          user_id: string
          week_start: string
          xp_earned?: number | null
        }
        Update: {
          created_at?: string
          exercises_completed?: number | null
          id?: string
          updated_at?: string
          user_id?: string
          week_start?: string
          xp_earned?: number | null
        }
        Relationships: []
      }
      exercises: {
        Row: {
          audio_url: string | null
          correct_answer: string
          created_at: string | null
          distractors: string[] | null
          id: string
          lesson_id: string
          prompt: string
          type: string
          updated_at: string | null
        }
        Insert: {
          audio_url?: string | null
          correct_answer: string
          created_at?: string | null
          distractors?: string[] | null
          id?: string
          lesson_id: string
          prompt: string
          type?: string
          updated_at?: string | null
        }
        Update: {
          audio_url?: string | null
          correct_answer?: string
          created_at?: string | null
          distractors?: string[] | null
          id?: string
          lesson_id?: string
          prompt?: string
          type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exercises_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      friend_challenges: {
        Row: {
          challenged_accuracy: number | null
          challenged_id: string
          challenged_score: number | null
          challenged_time_ms: number | null
          challenger_accuracy: number | null
          challenger_id: string
          challenger_score: number | null
          challenger_time_ms: number | null
          completed_at: string | null
          created_at: string
          duration_seconds: number | null
          exercise_type: string | null
          exercises_count: number | null
          id: string
          status: string | null
          winner_id: string | null
        }
        Insert: {
          challenged_accuracy?: number | null
          challenged_id: string
          challenged_score?: number | null
          challenged_time_ms?: number | null
          challenger_accuracy?: number | null
          challenger_id: string
          challenger_score?: number | null
          challenger_time_ms?: number | null
          completed_at?: string | null
          created_at?: string
          duration_seconds?: number | null
          exercise_type?: string | null
          exercises_count?: number | null
          id?: string
          status?: string | null
          winner_id?: string | null
        }
        Update: {
          challenged_accuracy?: number | null
          challenged_id?: string
          challenged_score?: number | null
          challenged_time_ms?: number | null
          challenger_accuracy?: number | null
          challenger_id?: string
          challenger_score?: number | null
          challenger_time_ms?: number | null
          completed_at?: string | null
          created_at?: string
          duration_seconds?: number | null
          exercise_type?: string | null
          exercises_count?: number | null
          id?: string
          status?: string | null
          winner_id?: string | null
        }
        Relationships: []
      }
      friend_invitations: {
        Row: {
          created_at: string
          id: string
          receiver_id: string
          sender_id: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          receiver_id: string
          sender_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          receiver_id?: string
          sender_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      friends: {
        Row: {
          created_at: string
          friend_id: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          friend_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          friend_id?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      languages: {
        Row: {
          code: string
          created_at: string
          flag_emoji: string | null
          flag_url: string | null
          id: string
          is_active: boolean | null
          learner_count: number | null
          name: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          flag_emoji?: string | null
          flag_url?: string | null
          id?: string
          is_active?: boolean | null
          learner_count?: number | null
          name: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          flag_emoji?: string | null
          flag_url?: string | null
          id?: string
          is_active?: boolean | null
          learner_count?: number | null
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      lessons: {
        Row: {
          course_id: string
          created_at: string | null
          id: string
          order_index: number
          title: string
          updated_at: string | null
        }
        Insert: {
          course_id: string
          created_at?: string | null
          id?: string
          order_index?: number
          title: string
          updated_at?: string | null
        }
        Update: {
          course_id?: string
          created_at?: string | null
          id?: string
          order_index?: number
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      user_badges: {
        Row: {
          badge_id: string
          earned_at: string
          id: string
          user_id: string
        }
        Insert: {
          badge_id: string
          earned_at?: string
          id?: string
          user_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
        ]
      }
      user_course_progress: {
        Row: {
          course_id: string
          created_at: string
          id: string
          last_practiced_at: string | null
          lessons_completed: number | null
          total_lessons: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          last_practiced_at?: string | null
          lessons_completed?: number | null
          total_lessons?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          last_practiced_at?: string | null
          lessons_completed?: number | null
          total_lessons?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_course_progress_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "user_created_courses"
            referencedColumns: ["id"]
          },
        ]
      }
      user_created_courses: {
        Row: {
          average_rating: number | null
          color: string | null
          created_at: string
          description: string | null
          favorites_count: number | null
          id: string
          is_draft: boolean | null
          is_public: boolean | null
          likes_count: number | null
          plays_count: number | null
          source_language: string
          target_language: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          average_rating?: number | null
          color?: string | null
          created_at?: string
          description?: string | null
          favorites_count?: number | null
          id?: string
          is_draft?: boolean | null
          is_public?: boolean | null
          likes_count?: number | null
          plays_count?: number | null
          source_language: string
          target_language: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          average_rating?: number | null
          color?: string | null
          created_at?: string
          description?: string | null
          favorites_count?: number | null
          id?: string
          is_draft?: boolean | null
          is_public?: boolean | null
          likes_count?: number | null
          plays_count?: number | null
          source_language?: string
          target_language?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_created_lessons: {
        Row: {
          audio_url: string | null
          course_id: string
          created_at: string
          exercise_type: string
          id: string
          order_index: number | null
          source_text: string
          target_text: string
          user_id: string
        }
        Insert: {
          audio_url?: string | null
          course_id: string
          created_at?: string
          exercise_type?: string
          id?: string
          order_index?: number | null
          source_text: string
          target_text: string
          user_id: string
        }
        Update: {
          audio_url?: string | null
          course_id?: string
          created_at?: string
          exercise_type?: string
          id?: string
          order_index?: number | null
          source_text?: string
          target_text?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_created_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "user_created_courses"
            referencedColumns: ["id"]
          },
        ]
      }
      user_dojo_badges: {
        Row: {
          badge_id: string
          earned_at: string
          id: string
          user_id: string
        }
        Insert: {
          badge_id: string
          earned_at?: string
          id?: string
          user_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_dojo_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "dojo_badges"
            referencedColumns: ["id"]
          },
        ]
      }
      user_exercise_errors: {
        Row: {
          created_at: string
          error_count: number | null
          exercise_id: string
          id: string
          is_mastered: boolean | null
          last_error_at: string
          lesson_id: string
          next_review_at: string
          review_interval: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          error_count?: number | null
          exercise_id: string
          id?: string
          is_mastered?: boolean | null
          last_error_at?: string
          lesson_id: string
          next_review_at?: string
          review_interval?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          error_count?: number | null
          exercise_id?: string
          id?: string
          is_mastered?: boolean | null
          last_error_at?: string
          lesson_id?: string
          next_review_at?: string
          review_interval?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_language_preferences: {
        Row: {
          created_at: string
          id: string
          level: string | null
          source_language: string
          target_language: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          level?: string | null
          source_language: string
          target_language: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          level?: string | null
          source_language?: string
          target_language?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_lesson_progress: {
        Row: {
          completed_at: string | null
          course_id: string
          created_at: string
          id: string
          is_completed: boolean | null
          lesson_id: string
          mistakes_count: number | null
          updated_at: string
          user_id: string
          xp_earned: number | null
        }
        Insert: {
          completed_at?: string | null
          course_id: string
          created_at?: string
          id?: string
          is_completed?: boolean | null
          lesson_id: string
          mistakes_count?: number | null
          updated_at?: string
          user_id: string
          xp_earned?: number | null
        }
        Update: {
          completed_at?: string | null
          course_id?: string
          created_at?: string
          id?: string
          is_completed?: boolean | null
          lesson_id?: string
          mistakes_count?: number | null
          updated_at?: string
          user_id?: string
          xp_earned?: number | null
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          current_streak: number | null
          display_name: string | null
          email: string | null
          friend_code: string | null
          id: string
          is_banned: boolean | null
          last_activity_at: string | null
          league: string | null
          lessons_completed: number | null
          longest_streak: number | null
          profile_bg_color: string | null
          updated_at: string
          user_id: string
          xp_total: number | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          current_streak?: number | null
          display_name?: string | null
          email?: string | null
          friend_code?: string | null
          id?: string
          is_banned?: boolean | null
          last_activity_at?: string | null
          league?: string | null
          lessons_completed?: number | null
          longest_streak?: number | null
          profile_bg_color?: string | null
          updated_at?: string
          user_id: string
          xp_total?: number | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          current_streak?: number | null
          display_name?: string | null
          email?: string | null
          friend_code?: string | null
          id?: string
          is_banned?: boolean | null
          last_activity_at?: string | null
          league?: string | null
          lessons_completed?: number | null
          longest_streak?: number | null
          profile_bg_color?: string | null
          updated_at?: string
          user_id?: string
          xp_total?: number | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      leaderboard_profiles: {
        Row: {
          avatar_url: string | null
          current_streak: number | null
          display_name: string | null
          friend_code: string | null
          id: string | null
          league: string | null
          user_id: string | null
          xp_total: number | null
        }
        Insert: {
          avatar_url?: string | null
          current_streak?: number | null
          display_name?: string | null
          friend_code?: string | null
          id?: string | null
          league?: string | null
          user_id?: string | null
          xp_total?: number | null
        }
        Update: {
          avatar_url?: string | null
          current_streak?: number | null
          display_name?: string | null
          friend_code?: string | null
          id?: string | null
          league?: string | null
          user_id?: string | null
          xp_total?: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      generate_friend_code: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
