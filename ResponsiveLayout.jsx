import React, {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from 'react';
import { Box, Text, measureElement, useInput } from 'ink';
import { useTerminalSize } from './useTerminalSize.js';
import { ScrollProvider } from './ScrollProvider.jsx';
import { MouseProvider } from './useMouse.js';

// ─── Context ──────────────────────────────────────────────────────────────────
// Share dimensions with any descendant without prop-drilling.

const TerminalSizeContext = createContext({
  columns: 80,
  rows: 24,
  viewport: null,
  requestLayoutMeasure: () => {},
});

export function useSize() {
  return useContext(TerminalSizeContext);
}

export function useInvalidateLayout() {
  return useContext(TerminalSizeContext).requestLayoutMeasure;
}

// ─── Provider + Root Box ──────────────────────────────────────────────────────
// Wrap your entire app in this. It owns the single source of truth for size.

export function ResponsiveLayout({
  children,
  viewportMode = 'alternate',
}) {
  const size = useTerminalSize();
  const contentRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const [layoutVersion, setLayoutVersion] = useState(0);
  const usesInlineViewport = viewportMode === 'inline';

  const requestLayoutMeasure = useCallback(() => {
    setLayoutVersion(current => current + 1);
  }, []);

  useLayoutEffect(() => {
    if (!contentRef.current) return;

    const nextHeight = measureElement(contentRef.current).height;
    setContentHeight(current => {
      if (current === nextHeight) {
        return current;
      }

      return nextHeight;
    });
  }, [children, size.columns, layoutVersion]);

  const maxScrollTop = usesInlineViewport
    ? 0
    : Math.max(0, contentHeight - size.rows);
  const pageSize = Math.max(1, size.rows - 2);
  const lineStep = 1;

  useLayoutEffect(() => {
    if (scrollTop > maxScrollTop) {
      setScrollTop(maxScrollTop);
    }
  }, [scrollTop, maxScrollTop]);

  useInput((_, key) => {
    if (usesInlineViewport || key.ctrl) {
      return;
    }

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
      mode: viewportMode,
    }),
    [scrollTop, maxScrollTop, contentHeight, pageSize, viewportMode],
  );

  const contextValue = useMemo(
    () => ({
      ...size,
      viewport,
      requestLayoutMeasure,
    }),
    [size, viewport, requestLayoutMeasure],
  );

  return (
    <TerminalSizeContext.Provider value={contextValue}>
      <MouseProvider>
        <ScrollProvider>
          <Box
            width={size.columns}
            height={usesInlineViewport ? undefined : size.rows}
            flexDirection="column"
            overflow={usesInlineViewport ? undefined : 'hidden'}
          >
            <Box
              ref={contentRef}
              width={size.columns}
              flexDirection="column"
              flexShrink={0}
              marginTop={usesInlineViewport ? 0 : -scrollTop}
            >
              {children}
            </Box>
          </Box>
        </ScrollProvider>
      </MouseProvider>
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
