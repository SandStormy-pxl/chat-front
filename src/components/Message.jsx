const time = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
});

export function Message({ message: m, mine, url, onExpired }) {
  return (
    <article class={mine ? 'bubble mine' : 'bubble'}>
      {m.kind !== 'text' && !url && <div class="placeholder">carregando mídia…</div>}
      {m.kind === 'image' && url && (
        <a href={url} target="_blank" rel="noreferrer">
          <img src={url} alt={m.body || 'imagem'} onError={onExpired} />
        </a>
      )}
      {m.kind === 'video' && url && (
        <video src={url} controls playsInline preload="metadata" onError={onExpired} />
      )}
      {m.body && <p>{m.body}</p>}
      <footer>
        <time dateTime={m.created_at}>{time.format(new Date(m.created_at))}</time>
        {mine && (
          <span class={m.read_at ? 'read' : ''} title={m.read_at ? 'lida' : 'enviada'}>
            {m.read_at ? '✓✓' : '✓'}
          </span>
        )}
      </footer>
    </article>
  );
}

export function Pending({ item, onRetry, onDiscard }) {
  return (
    <article class="bubble mine pending">
      {item.file && <div class="placeholder">📎 {item.file.name}</div>}
      {item.body && <p>{item.body}</p>}
      {item.error ? (
        <footer>
          <span class="error">{item.error}</span>
          <button class="ghost" onClick={() => onRetry(item)}>Reenviar</button>
          <button class="ghost" onClick={() => onDiscard(item.clientId)}>Descartar</button>
        </footer>
      ) : (
        <footer>{item.file ? `${Math.round(item.progress * 100)}%` : 'enviando…'}</footer>
      )}
    </article>
  );
}
