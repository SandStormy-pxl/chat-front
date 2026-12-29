import { useEffect, useState } from 'preact/hooks';
import { enablePush, pushSupported, syncPush } from '../lib/push.js';

export function NotifyButton({ token }) {
  const [active, setActive] = useState(true); // escondido ate saber o estado
  const [error, setError] = useState('');

  useEffect(() => {
    if (!pushSupported()) return;
    syncPush(token).then(setActive, () => setActive(false));
  }, [token]);

  async function activate() {
    setError('');
    try {
      await enablePush(token);
      setActive(true);
    } catch (err) {
      setError(err.message);
    }
  }

  if (active) return null;
  return (
    <>
      {error && <small class="error" role="alert">{error}</small>}
      <button class="ghost" onClick={activate}>🔔 Ativar avisos</button>
    </>
  );
}
