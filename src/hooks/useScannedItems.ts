import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ScannedItem {
  id: string;
  session_id: string;
  tag_number: string;
  gross_weight: number;
  net_weight: number;
  pieces: number;
  purity: string;
  making_charges: number;
  charge_type: string;
  vendor: string;
  scanned_at: string;
  deleted_at?: string | null;
}

export function useScannedItems(sessionId: string) {
  return useQuery({
    queryKey: ['scanned-items', sessionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('scanned_items')
        .select('*')
        .eq('session_id', sessionId)
        .is('deleted_at', null)
        .order('scanned_at', { ascending: false });
      
      if (error) throw error;
      return data as ScannedItem[];
    },
    enabled: !!sessionId,
  });
}

export function useAddScannedItem() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (item: Omit<ScannedItem, 'id' | 'scanned_at' | 'deleted_at'>) => {
      const { data, error } = await supabase
        .from('scanned_items')
        .insert(item)
        .select()
        .single();
      
      if (error) throw error;
      return data as ScannedItem;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['scanned-items', variables.session_id] });
    },
  });
}

function invalidateItems(queryClient: ReturnType<typeof useQueryClient>, sessionId: string) {
  queryClient.invalidateQueries({ queryKey: ['scanned-items', sessionId] });
  queryClient.invalidateQueries({ queryKey: ['deleted-items', sessionId] });
}

/** Moves scanned tags to the session's Recycle Bin (recoverable for 60 days). */
export function useDeleteScannedItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ itemId, sessionId }: { itemId: string; sessionId: string }) => {
      const { error } = await supabase
        .from('scanned_items')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', itemId);

      if (error) throw error;
      return sessionId;
    },
    onSuccess: (sessionId) => invalidateItems(queryClient, sessionId),
  });
}

export function useDeletedItems(sessionId: string) {
  return useQuery({
    queryKey: ['deleted-items', sessionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('scanned_items')
        .select('*')
        .eq('session_id', sessionId)
        .not('deleted_at', 'is', null)
        .order('deleted_at', { ascending: false });

      if (error) throw error;
      return data as ScannedItem[];
    },
    enabled: !!sessionId,
  });
}

export function useRestoreItems() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ itemIds, sessionId }: { itemIds: string[]; sessionId: string }) => {
      for (let i = 0; i < itemIds.length; i += 100) {
        const { error } = await supabase
          .from('scanned_items')
          .update({ deleted_at: null })
          .in('id', itemIds.slice(i, i + 100));
        if (error) throw error;
      }
      return sessionId;
    },
    onSuccess: (sessionId) => invalidateItems(queryClient, sessionId),
  });
}

/** Permanently deletes tags that are already in the Recycle Bin. */
export function usePermanentlyDeleteItems() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ itemIds, sessionId }: { itemIds: string[]; sessionId: string }) => {
      for (let i = 0; i < itemIds.length; i += 100) {
        const { error } = await supabase
          .from('scanned_items')
          .delete()
          .in('id', itemIds.slice(i, i + 100))
          .not('deleted_at', 'is', null);
        if (error) throw error;
      }
      return sessionId;
    },
    onSuccess: (sessionId) => invalidateItems(queryClient, sessionId),
  });
}
