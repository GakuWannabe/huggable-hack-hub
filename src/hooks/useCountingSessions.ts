import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface CountingSession {
  id: string;
  name: string;
  status: 'active' | 'completed';
  created_at: string;
  completed_at: string | null;
}

export function useCountingSessions() {
  return useQuery({
    queryKey: ['counting-sessions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('counting_sessions')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as CountingSession[];
    },
  });
}

export function useCreateSession() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (name: string) => {
      const { data, error } = await supabase
        .from('counting_sessions')
        .insert({ name })
        .select()
        .single();
      
      if (error) throw error;
      return data as CountingSession;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['counting-sessions'] });
    },
  });
}

export function useCompleteSession() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (sessionId: string) => {
      const { error } = await supabase
        .from('counting_sessions')
        .update({ status: 'completed', completed_at: new Date().toISOString() })
        .eq('id', sessionId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['counting-sessions'] });
    },
  });
}

export function useReopenSession() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (sessionId: string) => {
      const { error } = await supabase
        .from('counting_sessions')
        .update({ status: 'active', completed_at: null })
        .eq('id', sessionId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['counting-sessions'] });
    },
  });
}

export function useDeleteSession() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (sessionId: string) => {
      const { error } = await supabase
        .from('counting_sessions')
        .delete()
        .eq('id', sessionId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['counting-sessions'] });
    },
  });
}
