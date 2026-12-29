import { createClient } from '@supabase/supabase-js';

/**
 * Cliente autenticado com o JWT emitido pelo Flask.
 * Escuta INSERT/UPDATE em messages; o RLS decide quem recebe.
 */
export function subscribeMessages(token, { onRow, onReady, onDown }) {
  const client = createClient(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    { accessToken: async () => token },
  );
  let closed = false;
  let channel;

  client.realtime.setAuth(token).then(() => {
    if (closed) return;
    const table = { schema: 'public', table: 'messages' };
    channel = client
      .channel('messages')
      .on('postgres_changes', { event: 'INSERT', ...table }, (p) => onRow(p.new))
      .on('postgres_changes', { event: 'UPDATE', ...table }, (p) => onRow(p.new))
      .subscribe((status) => {
        if (closed) return;
        if (status === 'SUBSCRIBED') onReady();
        else onDown();
      });
  });

  return () => {
    closed = true;
    if (channel) client.removeChannel(channel);
  };
}
