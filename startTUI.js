import React from 'react';
import { render } from 'ink';

// Disable line wrap so content clips horizontally when the terminal is
// narrower than the layout width, instead of folding onto new lines.
// Re-enable on exit so the shell is left in a sane state.
const disableLineWrap = () => process.stdout.write('\x1b[?7l');
const enableLineWrap  = () => process.stdout.write('\x1b[?7h');

/**
 * Document-style renderer. Mental model:
 *
 *   layout_height = sum of component heights  (never constrained by terminal)
 *   terminal      = a viewport over the document
 *
 * - Runs in the PRIMARY buffer — terminal native scrollback works.
 * - Layout is width-only responsive. Height is never a layout input.
 * - On WIDTH change: remount so the layout reflows at the new column count.
 *   The previous render stays in scrollback above the new one.
 * - On HEIGHT change: nothing happens. The viewport just shows more or less
 *   of the document.
 * - Line wrap is disabled so narrowing the window clips horizontally
 *   instead of reflowing mid-drag.
 *
 * @param {React.ComponentType} App
 * @param {object} [options]
 * @param {number} [options.debounceMs=150] - ms after last resize event before
 *   reacting to a width change.
 */
export function startTUI(App, { debounceMs = 150 } = {}) {
  let instance   = null;
  let lastCols   = process.stdout.columns ?? 80;
  let resizeTimer = null;

  function clearVisible() {
    // Clear the visible screen and move cursor to top-left.
    // \x1b[2J clears the viewport (not scrollback), \x1b[H moves to origin.
    // This ensures Ink always renders onto a clean slate after a remount,
    // regardless of how many lines it thinks it previously wrote.
    process.stdout.write('\x1b[2J\x1b[H');
  }

  function mount() {
    clearVisible();
    instance = render(React.createElement(App));
  }

  function exit() {
    enableLineWrap();
    instance?.unmount();
    process.exit(0);
  }

  process.on('exit',   enableLineWrap);
  process.on('SIGINT', exit);
  process.on('SIGTERM', exit);

  process.stdout.on('resize', () => {
    const newCols = process.stdout.columns ?? 80;
    const colsChanged = newCols !== lastCols;

    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      // Always remount so Ink resets lastOutputHeight to match the current
      // screen state. Without this, a height decrease pushes lines into
      // scrollback while Ink's cursor tracking stays at the old position —
      // the next render calls eraseLines(oldHeight), overshoots into the
      // scrollback, and duplicates content.
      //
      // On width change: layout reflows at the new column count.
      // On height-only change: layout is identical (columns unchanged) so
      //   the remount is just a cursor reset with no visible difference.
      if (colsChanged) lastCols = newCols;
      instance?.unmount();
      mount();
    }, debounceMs);
  });

  disableLineWrap();
  mount();
}
