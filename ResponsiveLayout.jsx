import React, {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Box, Text, measureElement, useInput } from 'ink';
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
  const contentRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const contentHeightRef = useRef(0);

  useEffect(() => {
    if (!contentRef.current) return;

    const updateContentHeight = () => {
      if (!contentRef.current) return;

      const nextHeight = measureElement(contentRef.current).height;
      if (nextHeight !== contentHeightRef.current) {
        contentHeightRef.current = nextHeight;
        setContentHeight(nextHeight);
      }
    };

    updateContentHeight();

    const timer = setInterval(updateContentHeight, 50);
    return () => {
      clearInterval(timer);
    };
  }, [children, size.columns]);

  const maxScrollTop = Math.max(0, contentHeight - size.rows);
  const pageSize = Math.max(1, size.rows - 2);
  const lineStep = 1;

  useLayoutEffect(() => {
    if (scrollTop > maxScrollTop) {
      setScrollTop(maxScrollTop);
    }
  }, [scrollTop, maxScrollTop]);

  useInput((_, key) => {
    if (key.upArrow) {
      setScrollTop(current => Math.max(0, current - lineStep));
    }

    if (key.downArrow) {
      setScrollTop(current => Math.min(maxScrollTop, current + lineStep));
    }

    if (key.pageDown) {
      setScrollTop(current => Math.min(maxScrollTop, current + pageSize));
    }

    if (key.pageUp) {
      setScrollTop(current => Math.max(0, current - pageSize));
    }

    if (key.home) {
      setScrollTop(0);
    }

    if (key.end) {
      setScrollTop(maxScrollTop);
    }
  });

  const viewport = useMemo(
    () => ({
      scrollTop,
      maxScrollTop,
      contentHeight,
      pageSize,
    }),
    [scrollTop, maxScrollTop, contentHeight, pageSize],
  );

  return (
    <TerminalSizeContext.Provider value={{ ...size, viewport }}>
      <Box width={size.columns} height={size.rows} flexDirection="column" overflow="hidden">
        <Box
          ref={contentRef}
          width={size.columns}
          flexDirection="column"
          flexShrink={0}
          marginTop={-scrollTop}
        >
          {children}
        </Box>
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
