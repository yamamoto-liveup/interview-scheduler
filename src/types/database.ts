export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          name: string
          email: string
          role: 'admin' | 'member'
          avatar_url: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at'>
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
      }
      candidates: {
        Row: {
          id: string
          name: string
          email: string
          phone: string | null
          position: string | null
          status: CandidateStatus
          notes: string | null
          source: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['candidates']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['candidates']['Insert']>
      }
      availability_slots: {
        Row: {
          id: string
          interviewer_id: string
          start_at: string
          end_at: string
          is_booked: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['availability_slots']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['availability_slots']['Insert']>
      }
      interviews: {
        Row: {
          id: string
          candidate_id: string
          slot_id: string | null
          interviewer_id: string | null
          stage: InterviewStage
          start_at: string
          end_at: string
          location: string | null
          status: InterviewStatus
          result: 'pass' | 'fail' | null
          feedback: string | null
          booking_token: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['interviews']['Row'], 'id' | 'booking_token' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['interviews']['Insert']>
      }
      tasks: {
        Row: {
          id: string
          title: string
          description: string | null
          candidate_id: string | null
          interview_id: string | null
          assigned_to: string | null
          created_by: string | null
          due_at: string | null
          is_done: boolean
          priority: 'high' | 'medium' | 'low'
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['tasks']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['tasks']['Insert']>
      }
      booking_pages: {
        Row: {
          id: string
          slug: string
          title: string
          description: string | null
          interviewer_id: string
          duration_minutes: number
          is_active: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['booking_pages']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['booking_pages']['Insert']>
      }
    }
  }
}

export type CandidateStatus =
  | 'screening'
  | 'first_interview'
  | 'second_interview'
  | 'final_interview'
  | 'offer'
  | 'hired'
  | 'rejected'

export type InterviewStage = 'first' | 'second' | 'final'
export type InterviewStatus = 'scheduled' | 'completed' | 'cancelled'

export type Profile = Database['public']['Tables']['profiles']['Row']
export type Candidate = Database['public']['Tables']['candidates']['Row']
export type AvailabilitySlot = Database['public']['Tables']['availability_slots']['Row']
export type Interview = Database['public']['Tables']['interviews']['Row']
export type Task = Database['public']['Tables']['tasks']['Row']
export type BookingPage = Database['public']['Tables']['booking_pages']['Row']
