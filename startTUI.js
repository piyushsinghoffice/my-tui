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

  function mount() {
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

    // Height-only resize → ignore completely
    if (newCols === lastCols) return;

    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      lastCols = newCols;
      // Unmount leaves the current render in the scrollback buffer.
      // The new mount renders fresh below it at the new width.
      instance?.unmount();
      mount();
    }, debounceMs);
  });

  disableLineWrap();
  mount();
}
