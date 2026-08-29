import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

export type Chamber = Database['public']['Tables']['chambers']['Row'];

export const chamberService = {
  async getChambers() {
    const { data, error } = await supabase
      .from('chambers')
      .select('*')
      .eq('status', 'ACTIVE');
      
    if (error) throw error;
    return data as Chamber[];
  },

  async getChamberBySlug(slug: string) {
    const { data, error } = await supabase
      .from('chambers')
      .select('*')
      .eq('slug', slug)
      .single();
      
    if (error) throw error;
    return data as Chamber;
  }
};
