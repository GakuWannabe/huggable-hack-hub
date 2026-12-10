import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface CountingSession {
  id: string;
  name: string;
  status: 'active' | 'completed';
  created_at: string;
  completed_at: string | null;
  deleted_at: string | null;
}

export function useCountingSessions() {
  return useQuery({
    queryKey: ['counting-sessions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('counting_sessions')
        .select('*')
        .is('deleted_at', null)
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

/** Moves a session to the Recycle Bin (recoverable for 60 days). */
export function useDeleteSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (sessionId: string) => {
      const { error } = await supabase
        .from('counting_sessions')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', sessionId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['counting-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['deleted-sessions'] });
    },
  });
}

export function useDeletedSessions() {
  return useQuery({
    queryKey: ['deleted-sessions'],
    queryFn: async () => {
      // Clear anything past 60 days first (uses the database clock)
      await supabase.rpc('purge_expired_recycle_bin');
      const { data, error } = await supabase
        .from('counting_sessions')
        .select('*')
        .not('deleted_at', 'is', null)
        .order('deleted_at', { ascending: false });

      if (error) throw error;
      return data as CountingSession[];
    },
  });
}

export function useRestoreSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (sessionId: string) => {
      const { error } = await supabase
        .from('counting_sessions')
        .update({ deleted_at: null })
        .eq('id', sessionId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['counting-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['deleted-sessions'] });
    },
  });
}

/** Permanently deletes sessions (and their tags). Only allowed for sessions already in the bin. */
export function usePermanentlyDeleteSessions() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (sessionIds: string[]) => {
      for (let i = 0; i < sessionIds.length; i += 100) {
        const { error } = await supabase
          .from('counting_sessions')
          .delete()
          .in('id', sessionIds.slice(i, i + 100))
          .not('deleted_at', 'is', null);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deleted-sessions'] });
    },
  });
}

/** Runs the 60-day clean-up quietly (called when the dashboard opens). */
export function usePurgeExpiredRecycleBin() {
  return useQuery({
    queryKey: ['purge-recycle-bin'],
    queryFn: async () => {
      await supabase.rpc('purge_expired_recycle_bin');
      return true;
    },
    staleTime: 60 * 60 * 1000,
    retry: false,
  });
}
