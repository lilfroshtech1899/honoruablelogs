import { createClient, RealtimePostgresChangesPayload } from '@supabase/supabase-js';

const SUPABASE_URL = (import.meta as any).env?.VITE_SUPABASE_URL || 'https://nxwkwkjykyvhnkhblshn.supabase.co';
const SUPABASE_ANON_KEY = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im54d2t3a2p5a3l2aG5raGJsc2huIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5Njg3MTMsImV4cCI6MjA5NTU0NDcxM30.lHdb6Xp6Yy2Oh3cOVu7YTnBbtd_d0AYMyitzZHAsq0c';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

export type RealtimeCallback<T = any> = (payload: RealtimePostgresChangesPayload<T>) => void;

export function subscribeToTable<T = any>(
  table: string,
  event: 'INSERT' | 'UPDATE' | 'DELETE' | '*',
  callback: RealtimeCallback<T>,
  filter?: string,
) {
  const channelName = `${table}-${event}-${Date.now()}`;
  let channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event,
        schema: 'public',
        table,
        ...(filter ? { filter } : {}),
      },
      callback,
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export function subscribeToTableChanges<T = any>(
  table: string,
  callback: RealtimeCallback<T>,
) {
  return subscribeToTable<T>(table, '*', callback);
}
