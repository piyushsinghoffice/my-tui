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

  function clearAll() {
    // \x1b[3J  — erase scrollback buffer
    // \x1b[2J  — erase visible screen
    // \x1b[H   — move cursor to top-left
    // Together these guarantee a completely clean slate so Ink renders with
    // no artifact lines left over from the previous mount.
    process.stdout.write('\x1b[3J\x1b[2J\x1b[H');
  }

  function mount() {
    instance = render(React.createElement(App));
  }

  function remount() {
    // Unmount FIRST — Ink writes its final frame(s) to stdout:
    //   settleThrottle() flushes any pending render,
    //   onRender() writes the current frame,
    //   log.done() commits the output with a trailing newline.
    // THEN clearAll() wipes everything those writes produced.
    // THEN mount() renders onto the clean slate.
    // Calling clearAll() before unmount() was wrong: unmount's final
    // writes landed after the clear and produced the duplicate.
    instance?.unmount();
    clearAll();
    mount();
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

    if (newCols === lastCols) {
      // Height-only resize — layout must not change.
      // Clamp Ink's line counter so the next render's eraseLines() doesn't
      // overshoot into scrollback and produce artifact lines.
      if (instance?.ink) {
        const newRows = process.stdout.rows ?? 24;
        if (instance.ink.lastOutputHeight > newRows) {
          instance.ink.lastOutputHeight = newRows;
        }
      }
      return;
    }

    // Width changed — layout must reflow.
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      lastCols = newCols;
      remount();
    }, debounceMs);
  });

  disableLineWrap();
  clearAll();
  mount();
}
