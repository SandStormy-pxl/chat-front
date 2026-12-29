import { useCallback, useState } from 'preact/hooks';
import { Login } from './components/Login.jsx';
import { Chat } from './components/Chat.jsx';
import { loadSession, saveSession } from './lib/session.js';

export function App() {
  const [session, setSession] = useState(loadSession);
  const update = useCallback((next) => {
    saveSession(next);
    setSession(next);
  }, []);
  const logout = useCallback(() => update(null), [update]);

  return session
    ? <Chat key={session.token} session={session} onLogout={logout} />
    : <Login onLogin={update} />;
}
