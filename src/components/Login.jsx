import { useState } from 'preact/hooks';
import { api } from '../lib/api.js';

export function Login({ onLogin }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onLogin(await api('/api/login', { body: { password } }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form class="login" onSubmit={submit}>
      <h1>Chat privado</h1>
      <input
        type="password"
        autocomplete="current-password"
        placeholder="Sua senha"
        aria-label="Senha"
        value={password}
        onInput={(e) => setPassword(e.currentTarget.value)}
        required
      />
      <button disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
      {error && <p class="error" role="alert">{error}</p>}
    </form>
  );
}
