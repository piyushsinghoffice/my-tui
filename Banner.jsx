import React from 'react';
import { Box, Text } from 'ink';

/**
 * Renders multi-line ASCII/banner art inside an optional bordered box,
 * aligned left, center, or right within its container.
 *
 * The `align` prop moves the banner block as a unit. It does not re-align
 * each line of the art independently.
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
  const raw = art.split('\n');
  const firstNonEmpty = raw.findIndex(line => line.trim() !== '');
  const lastNonEmpty = raw.length - 1 - [...raw].reverse().findIndex(line => line.trim() !== '');
  const lines = firstNonEmpty === -1 ? [] : raw.slice(firstNonEmpty, lastNonEmpty + 1);

  const justifyContent =
    align === 'center' ? 'center'
    : align === 'right' ? 'flex-end'
    : 'flex-start';

  return (
    <Box
      borderStyle={borderStyle}
      borderColor={borderColor}
      paddingX={paddingX}
      paddingY={paddingY}
      flexGrow={1}
      width="100%"
    >
      <Box width="100%" justifyContent={justifyContent}>
        <Box flexDirection="column" flexShrink={0}>
          {lines.map((line, index) => (
            <Text key={index} color={color}>
              {line}
            </Text>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
