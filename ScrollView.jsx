import React, { useState, useCallback } from 'react';
import { Box, Text, useInput } from 'ink';

/**
 * Scrollable panel that renders a windowed slice of an items array.
 *
 * Since the app runs in the alternate screen buffer (no terminal scrollback),
 * this component provides keyboard-driven scrolling for long content like logs,
 * output traces, or code.
 *
 * @param {any[]}                        items        - Full data array.
 * @param {number}                       height       - Number of visible rows.
 * @param {(item: any, i: number) => ReactNode} children - Render prop called
 *   for each visible item. Receives the item and its absolute index.
 * @param {boolean} [isFocused=true]     - When false, keyboard input is suspended.
 * @param {boolean} [showScrollbar=true] - Show position indicator on the right.
 * @param {string}  [borderStyle]        - Optional Ink border style.
 * @param {string}  [borderColor]        - Border color.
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
  isFocused    = true,
  showScrollbar = true,
  borderStyle,
  borderColor,
}) {
  const [offset, setOffset] = useState(0);

  const maxOffset = Math.max(0, items.length - height);

  const scroll = useCallback((delta) => {
    setOffset(o => Math.max(0, Math.min(maxOffset, o + delta)));
  }, [maxOffset]);

  useInput((_, key) => {
    if (key.upArrow)   scroll(-1);
    if (key.downArrow) scroll(+1);
    if (key.pageUp)    scroll(-height);
    if (key.pageDown)  scroll(+height);
    // Home / End via ctrl+up / ctrl+down (common in TUI apps)
    if (key.ctrl && key.upArrow)   setOffset(0);
    if (key.ctrl && key.downArrow) setOffset(maxOffset);
  }, { isActive: isFocused });

  const visible = items.slice(offset, offset + height);

  // ── Scrollbar ────────────────────────────────────────────────────────────
  // A single-column track on the right showing thumb position.
  const scrollbar = showScrollbar && items.length > height ? (() => {
    const trackH  = height;
    const thumbH  = Math.max(1, Math.round((height / items.length) * trackH));
    const thumbTop = Math.round((offset / maxOffset) * (trackH - thumbH));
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
