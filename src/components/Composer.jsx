import { useRef, useState } from 'preact/hooks';

export function Composer({ disabled, onSend }) {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const picker = useRef(null);
  const area = useRef(null);

  function clearFile() {
    setFile(null);
    picker.current.value = '';
  }

  function submit(e) {
    e?.preventDefault();
    const body = text.trim();
    if (disabled || (!body && !file)) return;
    if (onSend(body, file)) {
      setText('');
      clearFile();
      area.current.focus();
    }
  }

  function onKeyDown(e) {
    // Enter envia so com teclado fisico; no celular Enter quebra linha.
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) {
      submit(e);
    }
  }

  return (
    <form class="composer" onSubmit={submit}>
      {file && (
        <div class="attachment">
          <span>📎 {file.name}</span>
          <button type="button" class="ghost" onClick={clearFile}>remover</button>
        </div>
      )}
      <button type="button" class="ghost" aria-label="Anexar foto ou vídeo"
        disabled={disabled} onClick={() => picker.current.click()}>📎</button>
      <input ref={picker} type="file" hidden
        accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
        onChange={(e) => setFile(e.currentTarget.files[0] || null)} />
      <textarea ref={area} rows="1" maxLength={4000} value={text}
        placeholder={disabled ? 'Sem internet' : 'Mensagem'} disabled={disabled}
        onInput={(e) => setText(e.currentTarget.value)} onKeyDown={onKeyDown} />
      <button disabled={disabled || (!text.trim() && !file)}>Enviar</button>
    </form>
  );
}
