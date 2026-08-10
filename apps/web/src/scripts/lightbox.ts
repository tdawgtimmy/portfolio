/**
 * Delegated so it survives the gallery's injection model: a project or
 * screens view is fetched and parsed via `DOMParser`, then appended into the
 * live DOM (see gallery.ts's `fetchView`) — any `<script>` inside that
 * markup is inert and never runs. Binding once here, at the document level,
 * means triggers/dialogs work whether they were present at initial load or
 * spliced in later.
 */
export function initLightbox(): void {
  document.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;

    const trigger = target.closest<HTMLElement>('[data-lightbox-trigger]');
    if (trigger) {
      const dialog = trigger
        .closest('[data-lightbox-scope]')
        ?.querySelector<HTMLDialogElement>('[data-lightbox-dialog]');
      dialog?.showModal();
      return;
    }

    const closeBtn = target.closest<HTMLElement>('[data-lightbox-close]');
    if (closeBtn) {
      closeBtn.closest<HTMLDialogElement>('[data-lightbox-dialog]')?.close();
      return;
    }

    if (target.matches('[data-lightbox-dialog]')) {
      (target as HTMLDialogElement).close();
    }
  });
}
