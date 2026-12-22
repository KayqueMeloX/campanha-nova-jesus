/** Full navigation. Isolated so checkout tests can observe the destination. */
export function assignLocation(url: string): void {
  window.location.assign(url);
}

/** Replace the current entry so Back does not land on a leftover checkout hop. */
export function replaceLocation(url: string): void {
  window.location.replace(url);
}
