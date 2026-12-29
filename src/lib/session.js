const KEY = 'chat.session';

export function loadSession() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return s && s.expires_at * 1000 > Date.now() ? s : null;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  try {
    if (session) localStorage.setItem(KEY, JSON.stringify(session));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage bloqueado: sessao fica so em memoria */
  }
}
