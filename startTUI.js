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

  function mount() {
    instance = render(React.createElement(App));
  }

  function exit() {
    instance?.unmount();
    process.exit(0);
  }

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
