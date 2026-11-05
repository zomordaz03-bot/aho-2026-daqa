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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      app_content: {
        Row: {
          active: boolean
          created_at: string
          ends_at: string | null
          id: string
          image_url: string | null
          old_price_piasters: number | null
          price_piasters: number | null
          section: string
          sort_order: number
          starts_at: string | null
          store_id: string | null
          store_name: string | null
          title: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          ends_at?: string | null
          id?: string
          image_url?: string | null
          old_price_piasters?: number | null
          price_piasters?: number | null
          section: string
          sort_order?: number
          starts_at?: string | null
          store_id?: string | null
          store_name?: string | null
          title?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          ends_at?: string | null
          id?: string
          image_url?: string | null
          old_price_piasters?: number | null
          price_piasters?: number | null
          section?: string
          sort_order?: number
          starts_at?: string | null
          store_id?: string | null
          store_name?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      crash_reports: {
        Row: {
          ai_diagnosis: string | null
          ai_status: string
          app_version: string | null
          build_number: string | null
          created_at: string
          device_model: string | null
          fingerprint: string
          id: string
          is_fatal: boolean
          message: string
          os_version: string | null
          platform: string
          screen: string | null
          stack: string | null
        }
        Insert: {
          ai_diagnosis?: string | null
          ai_status?: string
          app_version?: string | null
          build_number?: string | null
          created_at?: string
          device_model?: string | null
          fingerprint: string
          id?: string
          is_fatal?: boolean
          message: string
          os_version?: string | null
          platform: string
          screen?: string | null
          stack?: string | null
        }
        Update: {
          ai_diagnosis?: string | null
          ai_status?: string
          app_version?: string | null
          build_number?: string | null
          created_at?: string
          device_model?: string | null
          fingerprint?: string
          id?: string
          is_fatal?: boolean
          message?: string
          os_version?: string | null
          platform?: string
          screen?: string | null
          stack?: string | null
        }
        Relationships: []
      }
      email_otps: {
        Row: {
          attempts: number
          code_hash: string
          consumed_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          purpose: string
        }
        Insert: {
          attempts?: number
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          purpose?: string
        }
        Update: {
          attempts?: number
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          purpose?: string
        }
        Relationships: []
      }
      partner_requests: {
        Row: {
          business_name: string | null
          business_type: string
          city: string | null
          created_at: string
          email_sent: boolean
          id: string
          name: string
          notes: string | null
          phone: string
          whatsapp: string
        }
        Insert: {
          business_name?: string | null
          business_type: string
          city?: string | null
          created_at?: string
          email_sent?: boolean
          id?: string
          name: string
          notes?: string | null
          phone: string
          whatsapp: string
        }
        Update: {
          business_name?: string | null
          business_type?: string
          city?: string | null
          created_at?: string
          email_sent?: boolean
          id?: string
          name?: string
          notes?: string | null
          phone?: string
          whatsapp?: string
        }
        Relationships: []
      }
      payment_intents: {
        Row: {
          amount_piasters: number
          created_at: string
          currency: string
          external_user_id: string
          id: string
          metadata: Json
          paid_at: string | null
          payment_method: string | null
          provider: string
          provider_reference: string | null
          purpose: string
          redirect_url: string | null
          reference: string
          status: string
          updated_at: string
        }
        Insert: {
          amount_piasters: number
          created_at?: string
          currency?: string
          external_user_id: string
          id?: string
          metadata?: Json
          paid_at?: string | null
          payment_method?: string | null
          provider?: string
          provider_reference?: string | null
          purpose?: string
          redirect_url?: string | null
          reference: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount_piasters?: number
          created_at?: string
          currency?: string
          external_user_id?: string
          id?: string
          metadata?: Json
          paid_at?: string | null
          payment_method?: string | null
          provider?: string
          provider_reference?: string | null
          purpose?: string
          redirect_url?: string | null
          reference?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      plus_subscriptions: {
        Row: {
          auto_renew: boolean
          cancelled_at: string | null
          created_at: string
          current_period_end: string | null
          cycle: string
          external_user_id: string
          id: string
          last_event: string | null
          plan: string
          price_piasters: number
          provider_reference: string | null
          renewal_price_piasters: number
          status: string
          trial_ends_at: string | null
          updated_at: string
        }
        Insert: {
          auto_renew?: boolean
          cancelled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          cycle?: string
          external_user_id: string
          id?: string
          last_event?: string | null
          plan?: string
          price_piasters?: number
          provider_reference?: string | null
          renewal_price_piasters?: number
          status?: string
          trial_ends_at?: string | null
          updated_at?: string
        }
        Update: {
          auto_renew?: boolean
          cancelled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          cycle?: string
          external_user_id?: string
          id?: string
          last_event?: string | null
          plan?: string
          price_piasters?: number
          provider_reference?: string | null
          renewal_price_piasters?: number
          status?: string
          trial_ends_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      prescription_requests: {
        Row: {
          created_at: string
          email_sent: boolean
          external_user_id: string
          id: string
          image_path: string | null
          items: Json
          status: string
          store_id: string
          store_name: string | null
        }
        Insert: {
          created_at?: string
          email_sent?: boolean
          external_user_id: string
          id?: string
          image_path?: string | null
          items?: Json
          status?: string
          store_id: string
          store_name?: string | null
        }
        Update: {
          created_at?: string
          email_sent?: boolean
          external_user_id?: string
          id?: string
          image_path?: string | null
          items?: Json
          status?: string
          store_id?: string
          store_name?: string | null
        }
        Relationships: []
      }
      user_carts: {
        Row: {
          created_at: string
          external_user_id: string
          id: string
          payload: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          external_user_id: string
          id?: string
          payload?: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          external_user_id?: string
          id?: string
          payload?: Json
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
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
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
