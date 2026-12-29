import { api } from './api.js';

export const pushSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

function toBytes(base64url) {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

async function subscription() {
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

/** Inscreve (se preciso) e registra este aparelho para o usuario logado. */
async function register(token) {
  const { key } = await api('/api/push/key', { token });
  if (!key) throw new Error('Notificações não configuradas no servidor');
  const registration = await navigator.serviceWorker.ready;
  const sub =
    (await registration.pushManager.getSubscription()) ||
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: toBytes(key),
    }));
  await api('/api/push/subscribe', { token, body: sub.toJSON() });
}

/** Chamar direto do toque no botao: a permissao exige gesto do usuario. */
export async function enablePush(token) {
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new Error('Permissão de notificação negada no navegador');
  }
  await register(token);
}

/** Ao abrir o app: devolve true se este aparelho ja esta ativo. */
export async function syncPush(token) {
  if (!pushSupported() || Notification.permission !== 'granted') return false;
  if (!(await subscription())) return false;
  await register(token);
  return true;
}

export async function disablePush(token) {
  if (!pushSupported()) return;
  const sub = await subscription();
  if (!sub) return;
  await api('/api/push/unsubscribe', { token, body: { endpoint: sub.endpoint } }).catch(() => {});
  await sub.unsubscribe();
}
