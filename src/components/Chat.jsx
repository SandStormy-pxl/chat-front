import { useLayoutEffect, useRef } from 'preact/hooks';
import { useChat } from '../lib/useChat.js';
import { Message, Pending } from './Message.jsx';
import { Composer } from './Composer.jsx';
import { NotifyButton } from './NotifyButton.jsx';
import { disablePush } from '../lib/push.js';

export function Chat({ session, onLogout }) {
  const chat = useChat(session, onLogout);
  const box = useRef(null);
  const stick = useRef(true);
  const anchor = useRef(null); // altura antes de carregar antigas

  const toBottom = () => {
    if (stick.current) box.current.scrollTop = box.current.scrollHeight;
  };

  useLayoutEffect(() => {
    const el = box.current;
    if (anchor.current && chat.messages[0]?.id !== anchor.current.first) {
      el.scrollTop += el.scrollHeight - anchor.current.height;
      anchor.current = null;
    } else {
      toBottom();
    }
  }, [chat.messages, chat.pending.length, chat.urls]);

  function older() {
    anchor.current = { height: box.current.scrollHeight, first: chat.messages[0]?.id };
    chat.loadOlder();
  }

  function onScroll() {
    const el = box.current;
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  function send(body, file) {
    stick.current = true;
    return chat.send(body, file);
  }

  // quem sai nao deve continuar recebendo aviso neste aparelho
  async function logout() {
    await disablePush(session.token).catch(() => {});
    onLogout();
  }

  const status = !chat.online ? 'sem internet' : chat.live ? 'tempo real' : 'conectando…';

  return (
    <div class="chat">
      <header>
        <div>
          <strong>{session.peer.name}</strong>
          <small>{status}</small>
        </div>
        <div>
          <NotifyButton token={session.token} />
          <button class="ghost" onClick={logout}>Sair</button>
        </div>
      </header>

      <main ref={box} onScroll={onScroll} onLoadCapture={toBottom} onLoadedMetadataCapture={toBottom}>
        {chat.hasMore && <button class="ghost older" onClick={older}>Carregar anteriores</button>}
        {chat.messages.map((m) => (
          <Message
            key={m.id}
            message={m}
            mine={m.sender_id === session.user.id}
            url={chat.urls[m.media_path]}
            onExpired={() => chat.refreshUrl(m.media_path)}
          />
        ))}
        {chat.pending.map((p) => (
          <Pending key={p.clientId} item={p} onRetry={chat.retry} onDiscard={chat.discard} />
        ))}
      </main>

      {chat.error && <p class="error" role="alert">{chat.error}</p>}
      <Composer disabled={!chat.online} onSend={send} />
    </div>
  );
}
