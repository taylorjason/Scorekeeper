export interface Choice<T extends string> {
  id: T;
  label: string;
  kind?: 'primary' | 'danger' | 'secondary';
}

const open = new Set<() => void>();

/** Ask a question with buttons below each other. Resolves to null when it is
 *  dismissed. The message is shown as plain text and keeps its line breaks. */
export function showChoice<T extends string>(title: string, message: string, choices: Choice<T>[]): Promise<T | null> {
  return new Promise(resolve => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal" role="alertdialog" aria-modal="true" tabindex="-1">
        <h2 class="modal-title"></h2>
        <p class="modal-message" style="white-space:pre-line; margin-top:0.5rem"></p>
        <div class="modal-choices"></div>
      </div>`;
    const modal = overlay.querySelector<HTMLElement>('.modal')!;
    modal.setAttribute('aria-label', title);
    overlay.querySelector('.modal-title')!.textContent = title;
    overlay.querySelector('.modal-message')!.textContent = message;

    const previousFocus = document.activeElement as HTMLElement | null;
    const finish = (result: T | null): void => {
      if (!open.delete(dismiss)) return;
      overlay.remove();
      previousFocus?.focus?.();
      resolve(result);
    };
    const dismiss = (): void => finish(null);
    open.add(dismiss);

    const buttons = overlay.querySelector('.modal-choices')!;
    for (const choice of choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn btn-${choice.kind ?? 'secondary'} btn-full`;
      btn.dataset['choice'] = choice.id;
      btn.textContent = choice.label;
      btn.addEventListener('click', () => finish(choice.id));
      buttons.append(btn);
    }
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'btn btn-ghost btn-full';
    cancel.dataset['choice'] = 'cancel';
    cancel.textContent = 'Cancel';
    cancel.addEventListener('click', dismiss);
    buttons.append(cancel);

    overlay.addEventListener('keydown', e => { if (e.key === 'Escape') dismiss(); });
    document.body.appendChild(overlay);
    modal.focus();
  });
}

/** Close everything that is open on top of the page. Questions count as dismissed. */
export function closeOverlays(): void {
  for (const dismiss of [...open]) dismiss();
  document.querySelectorAll('.modal-overlay, .modal-host').forEach(el => el.remove());
}

export function hasOverlay(): boolean {
  return document.querySelector('.modal-overlay, .modal-host') !== null;
}
