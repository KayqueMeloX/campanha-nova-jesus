/** Full navigation. Isolated so checkout tests can observe the destination. */
export function assignLocation(url: string): void {
  window.location.assign(url);
}
