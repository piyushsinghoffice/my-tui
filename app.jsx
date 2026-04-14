#!/usr/bin/env node
import React from 'react';
import { render, Box, Text, useInput, useApp } from 'ink';
import { execSync } from 'child_process';
import {
  ResponsiveLayout,
  Header,
  TwoColumnLayout,
  ResponsiveText,
  useSize,
} from './ResponsiveLayout.jsx';

// ─── A component that shows the live size (useful for debugging) ───────────────

function SizeDebug() {
  const { columns, rows } = useSize();
  return (
    <Box>
      <Text dimColor>Terminal: {columns}×{rows}</Text>
    </Box>
  );
}

// ─── Sidebar content ──────────────────────────────────────────────────────────

function Sidebar() {
  return (
    <Box flexDirection="column" borderStyle="round" borderColor="yellow" paddingX={1} flexGrow={1}>
      <Text bold color="yellow">Navigation</Text>
      <Text>› Dashboard</Text>
      <Text>  Reports</Text>
      <Text>  Settings</Text>
    </Box>
  );
}

// ─── Main content area ────────────────────────────────────────────────────────

function MainContent() {
  return (
    <Box flexDirection="column" borderStyle="round" borderColor="green" paddingX={1} flexGrow={1}>
      <Text bold color="green">Main Content</Text>
      <ResponsiveText>
        This text will word-wrap correctly at any terminal width because the
        ResponsiveText component knows exactly how wide its container is. No
        overflow, no duplication.
      </ResponsiveText>
    </Box>
  );
}

// ─── Root App ─────────────────────────────────────────────────────────────────

function App() {
  const { exit } = useApp();
  useInput((input, key) => {
    if (input === 'q' || (key.ctrl && input === 'c')) exit();
  });

  return (
    <ResponsiveLayout>
      <Header title="My Responsive Ink App" />

      <Box flexGrow={1} marginY={1}>
        <TwoColumnLayout
          left={<Sidebar />}
          right={<MainContent />}
        />
      </Box>

      {/* Footer always pinned to terminal width */}
      <Box borderStyle="single" paddingX={1} justifyContent="space-between">
        <Text dimColor>Press Q to quit</Text>
        <SizeDebug />
      </Box>
    </ResponsiveLayout>
  );
}

// ─── Entry point ──────────────────────────────────────────────────────────────
// On resize: unmount the current Ink instance, clear the screen, remount fresh.
// This avoids Ink's cursor-up overwrite getting confused by terminal reflow —
// a fresh instance has no stale line count and always draws into a blank slate.

let instance = null;
let resizeTimer = null;

// Alt screen: isolated buffer, no interaction with shell scroll history.
// No-wrap (?7l): when the window is narrower than the rendered content,
// lines stay on one row and the terminal shows a native horizontal scrollbar
// (same behaviour as an image wider than its container) instead of reflowing
// text downward. Re-enable wrap on exit so the shell is left in a sane state.
function enterAltScreen() {
  process.stdout.write('\x1b[?1049h'); // enter alt screen
  process.stdout.write('\x1b[?7l');    // disable line wrap
}
function leaveAltScreen() {
  process.stdout.write('\x1b[?7h');    // re-enable line wrap
  process.stdout.write('\x1b[?1049l'); // leave alt screen
}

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

function mount() {
  clearScreen();
  instance = render(<App />);
}

// Restore the main screen on any kind of exit so the shell isn't left broken.
function exit() { leaveAltScreen(); process.exit(0); }
process.on('exit', leaveAltScreen);
process.on('SIGINT', exit);
process.on('SIGTERM', exit);

process.stdout.on('resize', () => {
  // Leave Ink alone during the drag — its last frame stays visible on the
  // alt-screen and overflows horizontally (scrollbar) rather than reflowing.
  // Only remount once the drag has settled.
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    instance?.unmount();
    mount();
  }, 150);
});

enterAltScreen();
mount();
