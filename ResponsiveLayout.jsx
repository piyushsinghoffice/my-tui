import React, {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Box, Text, measureElement } from 'ink';
import { useTerminalSize } from './useTerminalSize.js';
import { ScrollProvider, useScrollDebug } from './ScrollProvider.jsx';
import { MouseProvider } from './useMouse.js';
import { KeypressProvider, useKeypress, KeypressPriority } from './KeypressProvider.jsx';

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

export function ResponsiveLayout({
  children,
  viewportMode = 'alternate',
}) {
  const size = useTerminalSize();
  const [layoutVersion, setLayoutVersion] = useState(0);

  const requestLayoutMeasure = useCallback(() => {
    setLayoutVersion((current) => current + 1);
  }, []);

  const contextValue = useMemo(
    () => ({
      ...size,
      viewport: null,
      requestLayoutMeasure,
    }),
    [requestLayoutMeasure, size],
  );

  return (
    <TerminalSizeContext.Provider value={contextValue}>
      <KeypressProvider>
        <MouseProvider>
          <ScrollProvider debug={true}>
            <LayoutViewport
              size={size}
              viewportMode={viewportMode}
              layoutVersion={layoutVersion}
            >
              {children}
            </LayoutViewport>
          </ScrollProvider>
        </MouseProvider>
      </KeypressProvider>
    </TerminalSizeContext.Provider>
  );
}

function LayoutViewport({ children, size, viewportMode, layoutVersion }) {
  const contentRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const usesInlineViewport = viewportMode === 'inline';

  useLayoutEffect(() => {
    if (usesInlineViewport || !contentRef.current) return;
    const nextHeight = measureElement(contentRef.current).height;
    setContentHeight((current) => (current === nextHeight ? current : nextHeight));
  }, [children, layoutVersion, size.columns, usesInlineViewport]);

  const maxScrollTop = usesInlineViewport
    ? 0
    : Math.max(0, contentHeight - size.rows);
  const pageSize = Math.max(1, size.rows - 2);

  useLayoutEffect(() => {
    if (scrollTop > maxScrollTop) setScrollTop(maxScrollTop);
  }, [maxScrollTop, scrollTop]);

  // Stable refs so the keypress handler always reads current values without
  // needing to re-subscribe on every render.
  const scrollTopRef    = useRef(scrollTop);
  const maxScrollTopRef = useRef(maxScrollTop);
  scrollTopRef.current    = scrollTop;
  maxScrollTopRef.current = maxScrollTop;

  // Low priority: only fires when no higher-priority handler (e.g. a focused
  // ScrollView) consumed the event. Ctrl keys are left alone — they belong to
  // Select and other interactive components.
  useKeypress((_input, key) => {
    if (key.ctrl) return;

    const cur = scrollTopRef.current;
    const max = maxScrollTopRef.current;

    if (key.upArrow && cur > 0)    { setScrollTop(Math.max(0, cur - 1));   return true; }
    if (key.downArrow && cur < max) { setScrollTop(Math.min(max, cur + 1)); return true; }
    if (key.pageUp && cur > 0)     { setScrollTop(Math.max(0, cur - pageSize));   return true; }
    if (key.pageDown && cur < max) { setScrollTop(Math.min(max, cur + pageSize)); return true; }
    if (key.home && cur > 0)       { setScrollTop(0);   return true; }
    if (key.end && cur < max)      { setScrollTop(max); return true; }
  }, { isActive: !usesInlineViewport, priority: KeypressPriority.Low });

  return (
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
  );
}

export function Header({ title }) {
  const { columns } = useSize();
  const maxTitleLen = columns - 4;
  const display = title.length > maxTitleLen
    ? title.slice(0, maxTitleLen - 1) + '...'
    : title;

  return (
    <Box width={columns} borderStyle="single" paddingX={1}>
      <Text bold color="cyan">{display}</Text>
    </Box>
  );
}

const COLUMN_BREAK = 80;

export function TwoColumnLayout({ left, right }) {
  const { columns } = useSize();

  if (columns < COLUMN_BREAK) {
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

export function ResponsiveText({ children, color }) {
  const { columns } = useSize();

  return (
    <Box width={columns}>
      <Text wrap="wrap" color={color}>{children}</Text>
    </Box>
  );
}
