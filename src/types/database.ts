export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          phone: string | null;
          email: string | null;
          avatar_url: string | null;
          role: 'PATIENT' | 'CHAMBER_OWNER' | 'DOCTOR' | 'RECEPTIONIST' | 'ADMIN';
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
      };
      patients: {
        Row: {
          id: string;
          user_id: string;
          date_of_birth: string | null;
          gender: 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY' | null;
          blood_group: string | null;
          emergency_contact: string | null;
          address: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['patients']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['patients']['Insert']>;
      };
      family_members: {
        Row: {
          id: string;
          owner_patient_id: string;
          full_name: string;
          relationship: string;
          gender: 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY' | null;
          age: number | null;
          blood_group: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['family_members']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['family_members']['Insert']>;
      };
      chambers: {
        Row: {
          id: string;
          owner_user_id: string | null;
          name: string;
          slug: string;
          description: string | null;
          phone: string | null;
          email: string | null;
          address: string | null;
          city: string | null;
          district: string | null;
          state: string | null;
          pincode: string | null;
          latitude: number | null;
          longitude: number | null;
          logo_url: string | null;
          cover_image_url: string | null;
          status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
          verification_status: 'PENDING' | 'VERIFIED' | 'REJECTED';
          booking_status: 'OPEN' | 'CLOSED';
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['chambers']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['chambers']['Insert']>;
      };
      chamber_staff: {
        Row: {
          id: string;
          chamber_id: string;
          user_id: string;
          role: 'RECEPTIONIST' | 'MANAGER';
          status: 'ACTIVE' | 'INACTIVE';
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['chamber_staff']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['chamber_staff']['Insert']>;
      };
      doctors: {
        Row: {
          id: string;
          user_id: string | null;
          full_name: string;
          profile_photo: string | null;
          specialty: string;
          qualification: string;
          registration_number: string | null;
          experience_years: number | null;
          bio: string | null;
          consultation_fee: number;
          token_prefix: string | null;
          status: 'ACTIVE' | 'INACTIVE';
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['doctors']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['doctors']['Insert']>;
      };
      doctor_chambers: {
        Row: {
          id: string;
          doctor_id: string;
          chamber_id: string;
          status: 'ACTIVE' | 'INACTIVE';
          consultation_fee: number | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['doctor_chambers']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['doctor_chambers']['Insert']>;
      };
      doctor_schedules: {
        Row: {
          id: string;
          doctor_id: string;
          chamber_id: string;
          day_of_week: number;
          start_time: string;
          end_time: string;
          max_tokens: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['doctor_schedules']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['doctor_schedules']['Insert']>;
      };
      doctor_sessions: {
        Row: {
          id: string;
          doctor_id: string;
          chamber_id: string;
          schedule_id: string | null;
          session_date: string;
          start_time: string;
          end_time: string;
          max_tokens: number;
          booking_status: 'NOT_OPEN' | 'OPEN' | 'CLOSED';
          status: 'SCHEDULED' | 'LIVE' | 'PAUSED' | 'COMPLETED' | 'CANCELLED';
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['doctor_sessions']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['doctor_sessions']['Insert']>;
      };
      queues: {
        Row: {
          id: string;
          session_id: string;
          current_token_id: string | null;
          current_sequence: number;
          status: 'WAITING' | 'LIVE' | 'PAUSED' | 'COMPLETED';
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['queues']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['queues']['Insert']>;
      };
      tokens: {
        Row: {
          id: string;
          queue_id: string;
          session_id: string;
          patient_id: string;
          family_member_id: string | null;
          token_number: string;
          token_label: string;
          token_prefix: string | null;
          source: 'ONLINE' | 'WALK_IN';
          status: 'RESERVED' | 'PAYMENT_PENDING' | 'CONFIRMED' | 'WAITING' | 'CALLED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW' | 'EXPIRED';
          sequence_number: number;
          reserved_at: string;
          confirmed_at: string | null;
          called_at: string | null;
          completed_at: string | null;
          cancelled_at: string | null;
          no_show_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['tokens']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['tokens']['Insert']>;
      };
      appointments: {
        Row: {
          id: string;
          token_id: string;
          patient_id: string;
          doctor_id: string;
          chamber_id: string;
          session_id: string;
          appointment_date: string;
          status: 'BOOKED' | 'CHECKED_IN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['appointments']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['appointments']['Insert']>;
      };
      payments: {
        Row: {
          id: string;
          appointment_id: string | null;
          token_id: string | null;
          patient_id: string;
          chamber_id: string;
          amount: number;
          platform_fee: number;
          status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
          payment_method: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['payments']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['payments']['Insert']>;
      };
      reviews: {
        Row: {
          id: string;
          patient_id: string;
          doctor_id: string;
          chamber_id: string;
          rating: number;
          comment: string | null;
          is_approved: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['reviews']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['reviews']['Insert']>;
      };
      audit_logs: {
        Row: {
          id: string;
          user_id: string | null;
          action: string;
          entity: string;
          entity_id: string;
          details: Json | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['audit_logs']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['audit_logs']['Insert']>;
      };
      platform_settings: {
        Row: {
          id: string;
          key: string;
          value: Json;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['platform_settings']['Row'], 'id' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['platform_settings']['Insert']>;
      };
    };
  };
}
