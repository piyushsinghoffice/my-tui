import React from 'react';
import { render } from 'ink';
import { execSync } from 'child_process';

function clearScreen() {
  if (process.platform === 'win32') {
    try {
      execSync('cls', { stdio: 'inherit' });
    } catch {
      process.stdout.write('\x1b[2J\x1b[H');
    }
  } else {
    process.stdout.write('\x1b[2J\x1b[H');
  }
}

function enterAltScreen() {
  process.stdout.write('\x1b[?1049h'); // enter alt screen
  process.stdout.write('\x1b[?7l');    // disable line wrap → overflow clips/scrolls
}

function leaveAltScreen() {
  process.stdout.write('\x1b[?7h');    // re-enable line wrap
  process.stdout.write('\x1b[?1049l'); // leave alt screen
}

/**
 * Mounts a TUI app with proper resize handling:
 *   - Renders into the alternate screen buffer so content doesn't mix with
 *     shell history and doesn't reflow on resize.
 *   - Disables line wrap so narrowing the window shows a horizontal scrollbar
 *     instead of folding content onto new lines.
 *   - Debounces resize: Ink is left untouched mid-drag (layout stays frozen at
 *     mount-time size), then unmounted + remounted clean after 150 ms of quiet.
 *   - Restores the main screen on exit so the shell is left in a sane state.
 *
 * @param {React.ComponentType} App - Root component to render.
 * @param {object} [options]
 * @param {number} [options.debounceMs=150] - Resize settle delay in ms.
 */
export function startTUI(App, { debounceMs = 150 } = {}) {
  let instance = null;
  let resizeTimer = null;

  function mount() {
    clearScreen();
    instance = render(React.createElement(App));
  }

  function exit() {
    leaveAltScreen();
    process.exit(0);
  }

  process.on('exit', leaveAltScreen);
  process.on('SIGINT', exit);
  process.on('SIGTERM', exit);

  process.stdout.on('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      instance?.unmount();
      mount();
    }, debounceMs);
  });

  enterAltScreen();
  mount();
}
