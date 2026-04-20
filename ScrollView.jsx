import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Box, Text, useInput } from 'ink';
import { useScrollable } from './ScrollProvider.jsx';
import { useKeypress } from './KeypressProvider.jsx';

// Key matchers — same bindings as Gemini (bare arrows + Emacs-style ctrl keys)
const isScrollUp   = (input, key) => key.upArrow   || (key.ctrl && input === 'p');
const isScrollDown = (input, key) => key.downArrow || (key.ctrl && input === 'n');
const isPageUp     = (input, key) => key.pageUp    || (key.ctrl && input === 'b');
const isPageDown   = (input, key) => key.pageDown  || (key.ctrl && input === 'f');
const isScrollTop  = (input, key) => key.home      || (key.ctrl && input === 'a');
const isScrollEnd  = (input, key) => key.end       || (key.ctrl && input === 'e');

/**
 * Scrollable panel that renders a windowed slice of an items array.
 *
 * Keyboard events are handled via KeypressProvider at Normal priority.
 * A key is consumed (returns true) only when there is room to scroll in
 * that direction — at the edge the event bubbles to the next handler
 * (e.g. the root LayoutViewport at Low priority).
 *
 * Mouse-wheel routing is handled by ScrollProvider hit-testing.
 *
 * @param {any[]}    items        - Full data array.
 * @param {number}   height       - Number of visible rows.
 * @param {Function} children     - Render prop: (item, absoluteIndex) => ReactNode.
 * @param {boolean}  [isFocused]  - Suspends keyboard input when false.
 * @param {boolean}  [showScrollbar] - Show position indicator on the right.
 * @param {string}   [borderStyle]  - Optional Ink border style.
 * @param {string}   [borderColor]  - Border color.
 */
export function ScrollView({
  items = [],
  height,
  children,
  isFocused     = true,
  showScrollbar = true,
  borderStyle,
  borderColor,
}) {
  const [offset, setOffset] = useState(0);
  const containerRef = useRef(null);

  // Refs let keyboard/mouse handlers always read the latest values without
  // needing to re-subscribe on every render.
  const offsetRef    = useRef(0);
  const maxOffsetRef = useRef(0);
  maxOffsetRef.current = Math.max(0, items.length - height);

  const setNextOffset = useCallback((next) => {
    const max     = maxOffsetRef.current;
    const cur     = offsetRef.current;
    const clamped = Math.max(0, Math.min(max, next));
    if (clamped !== cur) {
      offsetRef.current = clamped;
      setOffset(clamped);
    }
  }, []);

  const scrollBy = useCallback((delta) => {
    setNextOffset(offsetRef.current + delta);
  }, [setNextOffset]);

  const scrollTo = useCallback((nextOffset) => {
    setNextOffset(nextOffset);
  }, [setNextOffset]);

  const getScrollState = useCallback(() => ({
    scrollTop:    offsetRef.current,
    scrollHeight: items.length,
    innerHeight:  height,
  }), [height, items.length]);

  // Register with ScrollProvider for mouse-wheel hit-testing.
  const scrollableEntry = useMemo(() => ({
    ref: containerRef,
    getScrollState,
    scrollBy,
    scrollTo,
    hasFocus: () => isFocused,
  }), [getScrollState, isFocused, scrollBy, scrollTo]);

  useScrollable(scrollableEntry, true);

  // Tracks the offset BEFORE each keypress so useKeypress (which fires after
  // useInput in the EventEmitter dispatch order) can check the pre-scroll state
  // and correctly decide whether to consume the event.
  const preScrollOffsetRef = useRef(0);

  // Primary keyboard handler: uses Ink's useInput directly (same pattern as
  // Select.jsx) so scrolling works regardless of KeypressProvider timing.
  useInput((input, key) => {
    const cur = offsetRef.current;
    const max = maxOffsetRef.current;
    preScrollOffsetRef.current = cur; // capture before scrolling

    if (isScrollUp(input, key) && cur > 0)          scrollBy(-1);
    else if (isScrollDown(input, key) && cur < max)  scrollBy(1);
    else if (isPageUp(input, key) && cur > 0)        scrollBy(-height);
    else if (isPageDown(input, key) && cur < max)    scrollBy(height);
    else if (isScrollTop(input, key) && cur > 0)     scrollTo(0);
    else if (isScrollEnd(input, key) && cur < max)   scrollTo(max);
  }, { isActive: isFocused });

  // Priority-queue consumer: fires after useInput (via KeypressProvider broadcast).
  // Returns true only when the scroll key was actionable (pre-scroll state),
  // so the event is consumed and the root LayoutViewport doesn't double-scroll
  // in alternate viewport mode. Does NOT call scrollBy — that's done above.
  useKeypress((input, key) => {
    const cur = preScrollOffsetRef.current; // pre-scroll offset
    const max = maxOffsetRef.current;

    if (isScrollUp(input, key) && cur > 0)          return true;
    if (isScrollDown(input, key) && cur < max)       return true;
    if (isPageUp(input, key) && cur > 0)             return true;
    if (isPageDown(input, key) && cur < max)         return true;
    if (isScrollTop(input, key) && cur > 0)          return true;
    if (isScrollEnd(input, key) && cur < max)        return true;
  }, { isActive: isFocused });

  const maxOffset = maxOffsetRef.current;
  const visible   = items.slice(offset, offset + height);

  // ── Scrollbar ─────────────────────────────────────────────────────────────
  const scrollbar = showScrollbar && items.length > height ? (() => {
    const trackH   = height;
    const thumbH   = Math.max(1, Math.round((height / items.length) * trackH));
    const thumbTop = maxOffset > 0
      ? Math.round((offset / maxOffset) * (trackH - thumbH))
      : 0;
    return Array.from({ length: trackH }, (_, i) => {
      const inThumb = i >= thumbTop && i < thumbTop + thumbH;
      return <Text key={i} color="#555555">{inThumb ? '█' : '│'}</Text>;
    });
  })() : null;

  const inner = (
    <Box flexDirection="row">
      <Box flexDirection="column" flexGrow={1} height={height} overflow="hidden">
        {visible.map((item, i) => children(item, offset + i))}
        {visible.length < height &&
          Array.from({ length: height - visible.length }, (_, i) => (
            <Text key={`pad-${i}`}> </Text>
          ))}
      </Box>
      {scrollbar && (
        <Box flexDirection="column" marginLeft={1}>
          {scrollbar}
        </Box>
      )}
    </Box>
  );

  if (borderStyle) {
    return (
      <Box ref={containerRef} borderStyle={borderStyle} borderColor={borderColor}>
        {inner}
      </Box>
    );
  }

  return (
    <Box ref={containerRef}>
      {inner}
    </Box>
  );
}