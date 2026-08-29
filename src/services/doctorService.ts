import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

export type Doctor = Database['public']['Tables']['doctors']['Row'];

export const doctorService = {
  async getDoctorsByChamber(chamberId: string) {
    const { data, error } = await supabase
      .from('doctor_chambers')
      .select(`
        doctor_id,
        doctors (*)
      `)
      .eq('chamber_id', chamberId)
      .eq('status', 'ACTIVE');
      
    if (error) throw error;
    // Map the nested join
    return data.map((d: any) => d.doctors as Doctor);
  },

  async getDoctorById(id: string) {
    const { data, error } = await supabase
      .from('doctors')
      .select('*')
      .eq('id', id)
      .single();
      
    if (error) throw error;
    return data as Doctor;
  }
};
