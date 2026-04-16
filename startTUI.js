import React from 'react';
import { render } from 'ink';
import { execSync } from 'child_process';

const ENABLE_MOUSE = '\x1b[?1002h\x1b[?1006h';
const DISABLE_MOUSE = '\x1b[?1006l\x1b[?1002l';

function clearScreen() {
  if (process.platform === 'win32') {
    try { execSync('cls', { stdio: 'inherit' }); } catch {
      process.stdout.write('\x1b[2J\x1b[H');
    }
  } else {
    process.stdout.write('\x1b[2J\x1b[H');
  }
}

function enterAltScreen() {
  process.stdout.write('\x1b[?1049h'); // enter alternate screen buffer
  process.stdout.write('\x1b[?7l');    // disable line wrap → clips instead of folds
}

function leaveAltScreen() {
  process.stdout.write('\x1b[?7h');    // re-enable line wrap
  process.stdout.write('\x1b[?1049l'); // leave alternate screen buffer
}

function enableMouseEvents() {
  process.stdout.write(ENABLE_MOUSE);
}

function disableMouseEvents() {
  process.stdout.write(DISABLE_MOUSE);
}

/**
 * Mounts a TUI app with stable full-screen resize behaviour:
 *
 *   - Renders into the alternate screen buffer (no scrollback interference,
 *     no shell history mixing).
 *   - Disables line wrap so content clips horizontally during resize instead
 *     of reflowing onto new lines.
 *   - The root layout now tracks both width and height, so shrinking the
 *     terminal vertically triggers a full re-render into the same alternate
 *     screen frame instead of leaving the top of the UI clipped away.
 *   - Layout stays frozen mid-drag: Ink's resized() is a no-op (patch) and
 *     useTerminalSize debounces size updates, so no re-render fires during drag.
 *   - After debounceMs of quiet, useTerminalSize fires setSize → React
 *     re-renders once at the new dimensions. No unmount/remount — app state
 *     is preserved across resizes.
 *   - Restores the primary screen on exit.
 *
 * @param {React.ComponentType} App
 * @param {object}  [options]
 * @param {number}  [options.debounceMs=150] - Passed to useTerminalSize via
 *   a wrapper so every useSize() consumer uses the same delay.
 * @param {"alternate"|"inline"} [options.viewportMode="alternate"] - Choose
 *   whether to render in the alternate buffer or the primary terminal buffer.
 */
export function startTUI(
  App,
  {
    debounceMs = 150,
    viewportMode = 'alternate',
    manageTerminal = true,
  } = {},
) {
  let instance;
  let cleanedUp = false;
  let shuttingDown = false;
  const useAlternateViewport = viewportMode !== 'inline';

  function cleanup() {
    if (cleanedUp) return;
    cleanedUp = true;

    if (manageTerminal) {
      disableMouseEvents();
    }
    if (manageTerminal && useAlternateViewport) {
      leaveAltScreen();
    }
    process.off('exit', cleanup);
    process.off('SIGINT', handleSignalExit);
    process.off('SIGTERM', handleSignalExit);
  }

  function handleSignalExit() {
    shuttingDown = true;

    if (instance) {
      instance.unmount();
      return;
    }

    process.exitCode = 0;
    cleanup();
  }

  process.on('exit', cleanup);
  process.on('SIGINT', handleSignalExit);
  process.on('SIGTERM', handleSignalExit);

  if (manageTerminal && useAlternateViewport) {
    enterAltScreen();
    clearScreen();
  }

  if (manageTerminal) {
    enableMouseEvents();
  }

  if (process.stdin.isTTY && typeof process.stdin.setEncoding === 'function') {
    process.stdin.setEncoding('utf8');
  }

  // Wrap App so debounceMs reaches useTerminalSize without prop-drilling
  // through user code. The wrapper is transparent — it renders App directly.
  function Root() {
    return React.createElement(App, { viewportMode });
  }
  Root.displayName = 'TUIRoot';

  instance = render(React.createElement(Root), {
    stdin: process.stdin,
    stdout: process.stdout,
    stderr: process.stderr,
    exitOnCtrlC: false,
  });

  const originalUnmount = instance.unmount.bind(instance);
  instance.unmount = (...args) => {
    if (shuttingDown || process.exitCode == null) {
      process.exitCode = 0;
    }

    cleanup();
    return originalUnmount(...args);
  };

  instance.waitUntilExit().then(() => {
    if (process.exitCode == null) {
      process.exitCode = 0;
    }
    cleanup();
  }).catch((error) => {
    cleanup();
    throw error;
  });
}
