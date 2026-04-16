import React, {
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Box, Text } from 'ink';
import { useScrollable } from './ScrollProvider.jsx';

function getScrollbarColor(isFocused) {
  return isFocused ? 'cyan' : '#555555';
}

export function ScrollView({
  items = [],
  height,
  children,
  isFocused = true,
  showScrollbar = true,
  borderStyle,
  borderColor,
}) {
  const [scrollTop, setScrollTop] = useState(0);
  const viewportRef = useRef(null);
  const scrollTopRef = useRef(scrollTop);

  scrollTopRef.current = scrollTop;

  const maxScroll = Math.max(0, items.length - height);

  const scrollBy = useCallback((delta) => {
    setScrollTop((current) => Math.max(0, Math.min(maxScroll, current + delta)));
  }, [maxScroll]);

  const scrollTo = useCallback((nextScrollTop) => {
    setScrollTop(Math.max(0, Math.min(maxScroll, nextScrollTop)));
  }, [maxScroll]);

  const getScrollState = useCallback(() => ({
    scrollTop: scrollTopRef.current,
    scrollHeight: items.length,
    innerHeight: height,
  }), [height, items.length]);

  const getScrollStateRef = useRef(getScrollState);
  const scrollByRef = useRef(scrollBy);
  const scrollToRef = useRef(scrollTo);
  const isFocusedRef = useRef(isFocused);

  getScrollStateRef.current = getScrollState;
  scrollByRef.current = scrollBy;
  scrollToRef.current = scrollTo;
  isFocusedRef.current = isFocused;

  const scrollableEntry = useMemo(
    () => ({
      ref: viewportRef,
      getScrollState: () => getScrollStateRef.current(),
      scrollBy: (delta) => scrollByRef.current(delta),
      scrollTo: (nextScrollTop) => scrollToRef.current(nextScrollTop),
      hasFocus: () => isFocusedRef.current,
    }),
    [],
  );

  useScrollable(scrollableEntry, true);

  const content = (
    <Box
      ref={viewportRef}
      height={height}
      flexDirection="column"
      overflowY="scroll"
      overflowX="hidden"
      scrollTop={scrollTop}
      scrollbar={showScrollbar}
      scrollbarThumbColor={getScrollbarColor(isFocused)}
    >
      <Box flexDirection="column" flexShrink={0} paddingRight={showScrollbar ? 1 : 0}>
        {items.map((item, index) => children(item, index))}
        {items.length < height &&
          Array.from({ length: height - items.length }, (_, index) => (
            <Text key={`pad-${index}`}> </Text>
          ))}
      </Box>
    </Box>
  );

  if (borderStyle) {
    return (
      <Box borderStyle={borderStyle} borderColor={borderColor}>
        {content}
      </Box>
    );
  }

  return content;
}
