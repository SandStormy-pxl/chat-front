import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { api, uploadFile } from './api.js';
import { subscribeMessages } from './supabase.js';

const MAX_UPLOAD = 50 * 1024 * 1024;
const TYPES = [
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'video/mp4', 'video/webm', 'video/quicktime',
];

// getRandomValues funciona em http://IP-local; randomUUID exige HTTPS.
function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
    (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16),
  );
}

function merge(list, rows) {
  const map = new Map(list.map((m) => [m.id, m]));
  for (const row of rows) {
    const old = map.get(row.id);
    // nunca "desler" por causa de uma resposta atrasada
    map.set(row.id, { ...row, read_at: row.read_at || old?.read_at || null });
  }
  return [...map.values()].sort((a, b) => a.id - b.id);
}

export function useChat(session, onExpired) {
  const { token, user } = session;
  const [messages, setMessages] = useState([]);
  const [pending, setPending] = useState([]);
  const [urls, setUrls] = useState({});
  const [hasMore, setHasMore] = useState(false);
  const [live, setLive] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [visible, setVisible] = useState(!document.hidden);
  const [error, setError] = useState('');
  const requested = useRef(new Map()); // path -> quando pedimos a URL
  const list = useRef(messages);
  list.current = messages;

  const call = useCallback(
    async (path, body) => {
      try {
        return await api(path, { token, body });
      } catch (err) {
        if (err.status === 401) onExpired();
        throw err;
      }
    },
    [token, onExpired],
  );

  // Busca a ultima pagina. Roda a cada (re)conexao para tapar buracos.
  const sync = useCallback(async () => {
    try {
      const data = await call('/api/messages');
      const newest = list.current.at(-1)?.id || 0;
      const gap = data.has_more && newest && data.messages[0].id > newest;
      if (gap || !list.current.length) setHasMore(data.has_more);
      setMessages((old) => merge(gap ? [] : old, data.messages));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [call]);

  useEffect(() => {
    sync();
    return subscribeMessages(token, {
      onRow: (row) => setMessages((old) => merge(old, [row])),
      onReady: () => {
        setLive(true);
        sync();
      },
      onDown: () => setLive(false),
    });
  }, [token, sync]);

  useEffect(() => {
    const net = () => {
      setOnline(navigator.onLine);
      if (navigator.onLine) sync();
    };
    const vis = () => {
      setVisible(!document.hidden);
      if (!document.hidden) sync();
    };
    window.addEventListener('online', net);
    window.addEventListener('offline', net);
    document.addEventListener('visibilitychange', vis);
    return () => {
      window.removeEventListener('online', net);
      window.removeEventListener('offline', net);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [sync]);

  // URLs assinadas das midias (valem 1h; renovamos com 50 min).
  const signUrls = useCallback(
    async (paths) => {
      const now = Date.now();
      const need = paths.filter((p) => now - (requested.current.get(p) || 0) > 50 * 60e3);
      for (let i = 0; i < need.length; i += 100) {
        const chunk = need.slice(i, i + 100);
        chunk.forEach((p) => requested.current.set(p, now));
        try {
          const data = await call('/api/media/urls', { paths: chunk });
          setUrls((old) => ({ ...old, ...data.urls }));
        } catch {
          chunk.forEach((p) => requested.current.delete(p));
        }
      }
    },
    [call],
  );

  useEffect(() => {
    signUrls(messages.filter((m) => m.media_path).map((m) => m.media_path));
  }, [messages, visible, signUrls]);

  // Confirmacao de leitura
  const lastUnread = messages.reduce(
    (max, m) => (m.sender_id !== user.id && !m.read_at ? m.id : max), 0);
  useEffect(() => {
    if (visible && lastUnread) call('/api/messages/read', { up_to: lastUnread }).catch(() => {});
  }, [visible, lastUnread, call]);

  const loadOlder = useCallback(async () => {
    const first = list.current[0];
    if (!first) return;
    try {
      const data = await call(`/api/messages?before=${first.id}`);
      setMessages((old) => merge(old, data.messages));
      setHasMore(data.has_more);
    } catch (err) {
      setError(err.message);
    }
  }, [call]);

  const patch = (clientId, changes) =>
    setPending((old) => old.map((p) => (p.clientId === clientId ? { ...p, ...changes } : p)));
  const drop = (clientId) => setPending((old) => old.filter((p) => p.clientId !== clientId));

  // Envio sem fila offline: falhou, fica marcado e o usuario decide.
  async function deliver(item) {
    patch(item.clientId, { error: '', progress: 0 });
    try {
      let data;
      if (item.file) {
        // reaproveita o ticket se so a confirmacao falhou
        if (!item.ticket) {
          const up = await call('/api/uploads', { mime: item.file.type, size: item.file.size });
          await uploadFile(up.upload_url, item.file, (progress) => patch(item.clientId, { progress }));
          item.ticket = up.ticket;
        }
        data = await call('/api/messages/media', {
          ticket: item.ticket, client_id: item.clientId, caption: item.body,
        });
      } else {
        data = await call('/api/messages', { body: item.body, client_id: item.clientId });
      }
      setMessages((old) => merge(old, [data.message]));
      drop(item.clientId);
    } catch (err) {
      patch(item.clientId, { error: err.message });
    }
  }

  function send(body, file) {
    if (file && !TYPES.includes(file.type)) return setError('Formato não suportado'), false;
    if (file && file.size > MAX_UPLOAD) return setError('Arquivo acima de 50 MB'), false;
    setError('');
    const item = { clientId: uuid(), body, file, progress: 0, error: '' };
    setPending((old) => [...old, item]);
    deliver(item);
    return true;
  }

  // o Realtime pode chegar antes da resposta do POST: esconde o rascunho
  const known = new Set(messages.map((m) => m.client_id));

  return {
    messages,
    pending: pending.filter((p) => !known.has(p.clientId)),
    urls, hasMore, live, online, error,
    send, loadOlder,
    retry: deliver,
    discard: drop,
    refreshUrl: (path) => signUrls([path]),
  };
}
