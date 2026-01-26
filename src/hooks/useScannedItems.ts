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
}

export function useScannedItems(sessionId: string) {
  return useQuery({
    queryKey: ['scanned-items', sessionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('scanned_items')
        .select('*')
        .eq('session_id', sessionId)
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
    mutationFn: async (item: Omit<ScannedItem, 'id' | 'scanned_at'>) => {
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

export function useDeleteScannedItem() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ itemId, sessionId }: { itemId: string; sessionId: string }) => {
      const { error } = await supabase
        .from('scanned_items')
        .delete()
        .eq('id', itemId);
      
      if (error) throw error;
      return sessionId;
    },
    onSuccess: (sessionId) => {
      queryClient.invalidateQueries({ queryKey: ['scanned-items', sessionId] });
    },
  });
}
