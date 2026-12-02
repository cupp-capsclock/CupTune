'use client';
import { useEffect, useState } from 'react';
import { useDialogs } from '@/stores/dialogs';
import Modal from './Modal';

export default function DialogHost() {
  const { confirmState, promptState, closeConfirm, closePrompt } = useDialogs();
  const [text, setText] = useState('');

  useEffect(() => {
    if (promptState) setText(promptState.initial ?? '');
  }, [promptState]);

  return (
    <>
      <Modal open={!!confirmState} onClose={() => closeConfirm(false)} title={confirmState?.title ?? ''}>
        {confirmState?.message && <p className="mb-4 px-1 text-sm text-muted">{confirmState.message}</p>}
        <div className="flex justify-end gap-2">
          <button onClick={() => closeConfirm(false)} className="glass-btn h-11 px-5 text-sm font-medium">
            Batal
          </button>
          <button
            data-autofocus
            onClick={() => closeConfirm(true)}
            className={`h-11 px-5 text-sm ${confirmState?.danger ? 'glass-btn-primary glass-btn-danger' : 'glass-btn-primary'}`}
          >
            {confirmState?.confirmLabel ?? 'Ya'}
          </button>
        </div>
      </Modal>

      <Modal open={!!promptState} onClose={() => closePrompt(null)} title={promptState?.title ?? ''}>
        <input
          data-autofocus
          value={text}
          maxLength={60}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && text.trim()) closePrompt(text.trim());
          }}
          placeholder={promptState?.placeholder}
          aria-label={promptState?.title}
          className="glass-input mb-4 h-12 w-full rounded-2xl px-4 text-sm"
        />
        <div className="flex justify-end gap-2">
          <button onClick={() => closePrompt(null)} className="glass-btn h-11 px-5 text-sm font-medium">
            Batal
          </button>
          <button
            disabled={!text.trim()}
            onClick={() => closePrompt(text.trim())}
            className="glass-btn-primary h-11 px-5 text-sm"
          >
            {promptState?.confirmLabel ?? 'Simpan'}
          </button>
        </div>
      </Modal>
    </>
  );
}
