/** Ref callback: the `<dialog>` is modal while mounted. A new identity each render would reopen it. */
export function openAsModal(dialog: HTMLDialogElement): () => void {
  dialog.showModal();
  // Over `showModal`'s own choice, the first link.
  dialog.focus();
  // `close()` gives the focus back only while still in the page, as it is in a ref cleanup.
  return () => dialog.close();
}
