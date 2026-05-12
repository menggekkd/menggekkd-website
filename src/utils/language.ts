/**
 * Helper to register a page render function that will be called whenever the language changes.
 * The function should rebuild the page content based on the latest language.
 */
export function registerPageRerender(renderFn: () => void): void {
  window.addEventListener('language-changed', () => {
    renderFn();
  });
}
