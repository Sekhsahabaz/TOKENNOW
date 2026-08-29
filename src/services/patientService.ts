import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

export type Patient = Database['public']['Tables']['patients']['Row'];
export type FamilyMember = Database['public']['Tables']['family_members']['Row'];

export const patientService = {
  async getPatientProfile(userId: string) {
    const { data, error } = await supabase
      .from('patients')
      .select('*')
      .eq('user_id', userId)
      .single();
      
    if (error) throw error;
    return data as Patient;
  },

  async getFamilyMembers(patientId: string) {
    const { data, error } = await supabase
      .from('family_members')
      .select('*')
      .eq('owner_patient_id', patientId);
      
    if (error) throw error;
    return data as FamilyMember[];
  }
};
