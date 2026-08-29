import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

export type Token = Database['public']['Tables']['tokens']['Row'];

export const tokenService = {
  async getTokensBySession(sessionId: string) {
    const { data, error } = await supabase
      .from('tokens')
      .select('*')
      .eq('session_id', sessionId)
      .order('sequence_number', { ascending: true });
      
    if (error) throw error;
    return data as Token[];
  },

  async reserveToken(sessionId: string, patientId: string) {
    // In a production app, this should ideally be an RPC call to handle concurrency safely
    const { data, error } = await supabase
      .from('tokens')
      .insert({
        session_id: sessionId,
        patient_id: patientId,
        source: 'ONLINE',
        status: 'RESERVED',
        // placeholder logic for sequence_number; needs atomic increment via DB
        sequence_number: 1, 
        token_number: 'A-001',
        token_label: 'A',
      })
      .select()
      .single();
      
    if (error) throw error;
    return data as Token;
  }
};
