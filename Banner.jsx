import React from 'react';
import { Box, Text } from 'ink';

/**
 * Renders multi-line ASCII/banner art inside an optional bordered box,
 * aligned left, center, or right within its container.
 *
 * @param {string}                    art          - Multi-line ASCII art string.
 * @param {'left'|'center'|'right'}  [align]       - Horizontal alignment. Default 'left'.
 * @param {string}                   [color]        - Art text color.
 * @param {string}                   [borderStyle]  - Ink border style ('single','double','round','bold','classic').
 * @param {string}                   [borderColor]  - Border color.
 * @param {number}                   [paddingX]     - Horizontal padding inside the box.
 * @param {number}                   [paddingY]     - Vertical padding inside the box.
 *
 * @example
 * <Banner
 *   art={`
 *     ██╗  ██╗███████╗██╗     ██╗      ██████╗
 *     ██║  ██║██╔════╝██║     ██║     ██╔═══██╗
 *     ███████║█████╗  ██║     ██║     ██║   ██║
 *   `}
 *   align="center"
 *   color="cyan"
 *   borderStyle="round"
 *   borderColor="cyan"
 * />
 */
export function Banner({
  art,
  align = 'left',
  color,
  borderStyle,
  borderColor,
  paddingX = 1,
  paddingY = 0,
}) {
  // Split into lines and strip leading/trailing blank lines only,
  // preserving any intentional blank lines within the art itself.
  const raw = art.split('\n');
  const firstNonEmpty = raw.findIndex(l => l.trim() !== '');
  const lastNonEmpty  = raw.length - 1 - [...raw].reverse().findIndex(l => l.trim() !== '');
  const lines = firstNonEmpty === -1 ? [] : raw.slice(firstNonEmpty, lastNonEmpty + 1);

  // alignItems on a column-direction Box controls horizontal placement:
  //   flex-start → left, center → center, flex-end → right
  const alignItems =
    align === 'center' ? 'center'
    : align === 'right' ? 'flex-end'
    : 'flex-start';

  return (
    <Box
      flexDirection="column"
      alignItems={alignItems}
      borderStyle={borderStyle}
      borderColor={borderColor}
      paddingX={paddingX}
      paddingY={paddingY}
      flexGrow={1}
    >
      {lines.map((line, i) => (
        <Text key={i} color={color}>
          {line}
        </Text>
      ))}
    </Box>
  );
}
