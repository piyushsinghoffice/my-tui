import React from 'react';
import { render } from 'ink';

/**
 * Mounts a TUI app in the primary screen buffer so terminal scrollback works.
 *
 * Resize behaviour matches Claude Code's approach:
 *   - Layout stays frozen mid-drag (Ink's resized() is already patched to no-op)
 *   - After debounceMs of quiet, Ink is unmounted and remounted at the new size
 *   - Old renders remain in scrollback — scroll up to see previous output
 *
 * Trade-off vs the alternate-screen approach: resize artifacts are visible
 * mid-drag (content reflows), but the terminal scrollbar works normally.
 *
 * @param {React.ComponentType} App - Root component to render.
 * @param {object} [options]
 * @param {number} [options.debounceMs=150] - Resize settle delay in ms.
 */
export function startTUI(App, { debounceMs = 150 } = {}) {
  let instance = null;
  let resizeTimer = null;

  // Disable line wrap so content clips horizontally during resize
  // instead of folding onto new lines. Re-enable on exit so the
  // shell is left in a sane state.
  process.stdout.write('\x1b[?7l');

  function mount() {
    instance = render(React.createElement(App));
  }

  function exit() {
    process.stdout.write('\x1b[?7h'); // re-enable line wrap
    instance?.unmount();
    process.exit(0);
  }

  process.on('exit', () => process.stdout.write('\x1b[?7h'));
  process.on('SIGINT', exit);
  process.on('SIGTERM', exit);

  process.stdout.on('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      instance?.unmount();
      mount();
    }, debounceMs);
  });

  mount();
}
