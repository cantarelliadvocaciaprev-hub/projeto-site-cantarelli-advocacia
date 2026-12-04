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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      admin_login_attempts: {
        Row: {
          created_at: string
          id: string
          ip_hash: string
          success: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ip_hash: string
          success?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          ip_hash?: string
          success?: boolean
        }
        Relationships: []
      }
      application_send_log: {
        Row: {
          created_at: string
          id: string
          ip_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ip_hash: string
        }
        Update: {
          created_at?: string
          id?: string
          ip_hash?: string
        }
        Relationships: []
      }
      article_view_events: {
        Row: {
          article_slug: string
          article_title: string | null
          created_at: string
          device_type: string | null
          id: string
          referrer: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          article_slug: string
          article_title?: string | null
          created_at?: string
          device_type?: string | null
          id?: string
          referrer?: string | null
          user_agent?: string | null
        }
        Update: {
          article_slug?: string
          article_title?: string | null
          created_at?: string
          device_type?: string | null
          id?: string
          referrer?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      assistant_questions: {
        Row: {
          created_at: string
          device_type: string | null
          id: string
          ip_hash: string | null
          matched_count: number
          matched_slugs: string[]
          question: string
          summary: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_type?: string | null
          id?: string
          ip_hash?: string | null
          matched_count?: number
          matched_slugs?: string[]
          question: string
          summary?: string | null
        }
        Update: {
          created_at?: string
          device_type?: string | null
          id?: string
          ip_hash?: string | null
          matched_count?: number
          matched_slugs?: string[]
          question?: string
          summary?: string | null
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          author: string | null
          body: string
          category: string
          created_at: string
          excerpt: string
          faq: NonNullable<Json>
          id: string
          image_alt: string | null
          image_url: string | null
          key_takeaways: string[]
          meta_description: string | null
          published: boolean
          published_at: string | null
          read_time: string
          seo_title: string | null
          slug: string
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          body?: string
          category?: string
          created_at?: string
          excerpt?: string
          faq?: NonNullable<Json>
          id?: string
          image_alt?: string | null
          image_url?: string | null
          key_takeaways?: string[]
          meta_description?: string | null
          published?: boolean
          published_at?: string | null
          read_time?: string
          seo_title?: string | null
          slug: string
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          author?: string | null
          body?: string
          category?: string
          created_at?: string
          excerpt?: string
          faq?: NonNullable<Json>
          id?: string
          image_alt?: string | null
          image_url?: string | null
          key_takeaways?: string[]
          meta_description?: string | null
          published?: boolean
          published_at?: string | null
          read_time?: string
          seo_title?: string | null
          slug?: string
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      google_reviews_cache: {
        Row: {
          fetched_at: string
          id: number
          rating: number
          review_count: number
          reviews: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          fetched_at?: string
          id?: number
          rating?: number
          review_count?: number
          reviews?: NonNullable<Json>
        }
        Update: {
          fetched_at?: string
          id?: number
          rating?: number
          review_count?: number
          reviews?: NonNullable<Json>
        }
        Relationships: []
      }
      page_view_events: {
        Row: {
          campaign: string | null
          created_at: string
          device_type: string | null
          id: string
          medium: string | null
          page_title: string | null
          path: string
          referrer: string | null
          source: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          campaign?: string | null
          created_at?: string
          device_type?: string | null
          id?: string
          medium?: string | null
          page_title?: string | null
          path: string
          referrer?: string | null
          source?: string
          user_agent?: string | null
        }
        Update: {
          campaign?: string | null
          created_at?: string
          device_type?: string | null
          id?: string
          medium?: string | null
          page_title?: string | null
          path?: string
          referrer?: string | null
          source?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      review_click_events: {
        Row: {
          created_at: string
          device_type: string
          event_type: string
          id: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_type: string
          event_type: string
          id?: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          device_type?: string
          event_type?: string
          id?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      share_click_events: {
        Row: {
          article_slug: string
          article_title: string | null
          created_at: string
          device_type: string
          id: string
          network: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          article_slug: string
          article_title?: string | null
          created_at?: string
          device_type: string
          id?: string
          network: string
          user_agent?: string | null
        }
        Update: {
          article_slug?: string
          article_title?: string | null
          created_at?: string
          device_type?: string
          id?: string
          network?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      whatsapp_click_events: {
        Row: {
          campaign: string | null
          context_label: string | null
          created_at: string
          cta_location: string
          device_type: string | null
          id: string
          medium: string | null
          path: string
          referrer: string | null
          source: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          campaign?: string | null
          context_label?: string | null
          created_at?: string
          cta_location: string
          device_type?: string | null
          id?: string
          medium?: string | null
          path: string
          referrer?: string | null
          source?: string | null
          user_agent?: string | null
        }
        Update: {
          campaign?: string | null
          context_label?: string | null
          created_at?: string
          cta_location?: string
          device_type?: string | null
          id?: string
          medium?: string | null
          path?: string
          referrer?: string | null
          source?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
