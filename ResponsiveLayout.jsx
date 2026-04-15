import React, { createContext, useContext } from 'react';
import { Box, Text } from 'ink';
import { useTerminalSize } from './useTerminalSize.js';

// ─── Context ──────────────────────────────────────────────────────────────────
// Share dimensions with any descendant without prop-drilling.

const TerminalSizeContext = createContext({ columns: 80, rows: 24 });

export function useSize() {
  return useContext(TerminalSizeContext);
}

// ─── Provider + Root Box ──────────────────────────────────────────────────────
// Wrap your entire app in this. It owns the single source of truth for size.

export function ResponsiveLayout({ children }) {
  const size = useTerminalSize();

  return (
    <TerminalSizeContext.Provider value={size}>
      {/*
        Width = terminal columns (only terminal dimension used for layout).
        Height is intentionally absent — content takes its natural height and
        the terminal scrolls to reveal it. Terminal rows are never a layout
        constraint.
      */}
      <Box width={size.columns} flexDirection="column">
        {children}
      </Box>
    </TerminalSizeContext.Provider>
  );
}

// ─── Example: Responsive Header ───────────────────────────────────────────────
// Truncates title if the terminal is too narrow.

export function Header({ title }) {
  const { columns } = useSize();

  // Leave room for padding
  const maxTitleLen = columns - 4;
  const display = title.length > maxTitleLen
    ? title.slice(0, maxTitleLen - 1) + '…'
    : title;

  return (
    <Box width={columns} borderStyle="single" paddingX={1}>
      <Text bold color="cyan">{display}</Text>
    </Box>
  );
}

// ─── Example: Responsive Two-Column Layout ────────────────────────────────────
// Switches to single column when the terminal is too narrow.

const COLUMN_BREAK = 80; // px below which we go single-column

export function TwoColumnLayout({ left, right }) {
  const { columns } = useSize();

  if (columns < COLUMN_BREAK) {
    // Single column — stack vertically
    return (
      <Box flexDirection="column" width={columns}>
        <Box marginBottom={1}>{left}</Box>
        <Box>{right}</Box>
      </Box>
    );
  }

  const leftWidth = Math.floor(columns * 0.35);
  const rightWidth = columns - leftWidth;

  return (
    <Box flexDirection="row" width={columns}>
      <Box width={leftWidth} flexShrink={0}>{left}</Box>
      <Box width={rightWidth} flexGrow={1}>{right}</Box>
    </Box>
  );
}

// ─── Example: Responsive Text Block ───────────────────────────────────────────
// Ink's <Text wrap> handles word-wrap, but it needs to know its container width.
// This component makes that explicit.

export function ResponsiveText({ children, color }) {
  const { columns } = useSize();

  return (
    <Box width={columns}>
      <Text wrap="wrap" color={color}>{children}</Text>
    </Box>
  );
}
