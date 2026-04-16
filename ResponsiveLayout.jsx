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
import {
  KeypressPriority,
  KeypressProvider,
  useKeypress,
} from './KeypressProvider.jsx';
import { ScrollProvider } from './ScrollProvider.jsx';
import { MouseProvider } from './useMouse.js';
import { useTerminalSize } from './useTerminalSize.js';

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
      viewport: viewportMode,
      requestLayoutMeasure,
    }),
    [requestLayoutMeasure, size, viewportMode],
  );

  return (
    <TerminalSizeContext.Provider value={contextValue}>
      <KeypressProvider>
        <MouseProvider>
          <ScrollProvider>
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
  const scrollTopRef = useRef(scrollTop);

  useLayoutEffect(() => {
    if (!contentRef.current) {
      return;
    }

    const nextHeight = measureElement(contentRef.current).height;
    setContentHeight((current) => (current === nextHeight ? current : nextHeight));
  }, [children, layoutVersion, size.columns]);

  const maxScrollTop = usesInlineViewport
    ? 0
    : Math.max(0, contentHeight - size.rows);
  const pageSize = Math.max(1, size.rows - 2);
  const lineStep = 1;

  scrollTopRef.current = scrollTop;

  useLayoutEffect(() => {
    if (scrollTop > maxScrollTop) {
      setScrollTop(maxScrollTop);
    }
  }, [maxScrollTop, scrollTop]);

  useKeypress(
    (_, key) => {
      if (usesInlineViewport || key.ctrl) {
        return false;
      }

      if (key.upArrow && scrollTopRef.current > 0) {
        setScrollTop((current) => Math.max(0, current - lineStep));
        return true;
      }

      if (key.downArrow && scrollTopRef.current < maxScrollTop) {
        setScrollTop((current) => Math.min(maxScrollTop, current + lineStep));
        return true;
      }

      if (key.pageDown && scrollTopRef.current < maxScrollTop) {
        setScrollTop((current) => Math.min(maxScrollTop, current + pageSize));
        return true;
      }

      if (key.pageUp && scrollTopRef.current > 0) {
        setScrollTop((current) => Math.max(0, current - pageSize));
        return true;
      }

      if (key.home && scrollTopRef.current > 0) {
        setScrollTop(0);
        return true;
      }

      if (key.end && scrollTopRef.current < maxScrollTop) {
        setScrollTop(maxScrollTop);
        return true;
      }

      return false;
    },
    { priority: KeypressPriority.Low },
  );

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
