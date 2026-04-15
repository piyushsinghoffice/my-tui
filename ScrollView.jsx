import React, { useState, useRef } from 'react';
import { Box, Text, useInput } from 'ink';

/**
 * Scrollable panel that renders a windowed slice of an items array.
 *
 * Since the app runs in the alternate screen buffer (no terminal scrollback),
 * this component provides keyboard-driven scrolling for long content like logs,
 * output traces, or code.
 *
 * Uses refs for offset and maxOffset so the useInput handler always reads
 * current values without re-subscribing on every render (same pattern as
 * Select.jsx — Ink's useInput re-subscribes when inputHandler changes reference,
 * which causes a timing gap after resizes).
 *
 * @param {any[]}                              items        - Full data array.
 * @param {number}                             height       - Number of visible rows.
 * @param {(item: any, index: number) => ReactNode} children - Render prop; receives
 *   the item and its absolute index in the full items array.
 * @param {boolean} [isFocused=true]           - When false, keyboard input is suspended.
 * @param {boolean} [showScrollbar=true]       - Show position indicator on the right.
 * @param {string}  [borderStyle]              - Optional Ink border style.
 * @param {string}  [borderColor]              - Border color.
 *
 * @example
 * <ScrollView items={logLines} height={10}>
 *   {(line, i) => <Text key={i}>{line}</Text>}
 * </ScrollView>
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

  // Refs so the useInput handler always has current values without
  // needing to re-subscribe on every render.
  const offsetRef   = useRef(0);
  const maxOffsetRef = useRef(0);
  maxOffsetRef.current = Math.max(0, items.length - height);

  useInput((_, key) => {
    const max = maxOffsetRef.current;
    const cur = offsetRef.current;

    let next = cur;
    if (key.upArrow)   next = Math.max(0, cur - 1);
    if (key.downArrow) next = Math.min(max, cur + 1);
    if (key.pageUp)    next = Math.max(0, cur - height);
    if (key.pageDown)  next = Math.min(max, cur + height);
    if (key.ctrl && key.upArrow)   next = 0;
    if (key.ctrl && key.downArrow) next = max;

    if (next !== cur) {
      offsetRef.current = next;
      setOffset(next);
    }
  }, { isActive: isFocused });

  const maxOffset = maxOffsetRef.current;
  const visible   = items.slice(offset, offset + height);

  // ── Scrollbar ────────────────────────────────────────────────────────────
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
      {/* Content column */}
      <Box flexDirection="column" flexGrow={1} height={height} overflow="hidden">
        {visible.map((item, i) => children(item, offset + i))}
        {/* Pad empty rows so the box doesn't collapse */}
        {visible.length < height && Array.from({ length: height - visible.length }, (_, i) => (
          <Text key={`pad-${i}`}> </Text>
        ))}
      </Box>

      {/* Scrollbar column */}
      {scrollbar && (
        <Box flexDirection="column" marginLeft={1}>
          {scrollbar}
        </Box>
      )}
    </Box>
  );

  if (borderStyle) {
    return (
      <Box borderStyle={borderStyle} borderColor={borderColor}>
        {inner}
      </Box>
    );
  }

  return inner;
}
