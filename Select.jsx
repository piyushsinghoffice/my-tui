import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';

/**
 * Single-selection list. Arrow keys navigate, Enter confirms.
 *
 * @param {object[]} options        - Array of { label, value } items.
 * @param {function} onSelect       - Called with the chosen { label, value } on Enter.
 * @param {number}   [initialIndex] - Index to highlight on first render.
 * @param {boolean}  [isFocused]    - Set to false to suspend keyboard handling
 *                                    when another component owns input.
 */
export function Select({ options, onSelect, initialIndex = 0, isFocused = true }) {
  const [highlightedIndex, setHighlightedIndex] = useState(initialIndex);

  useInput((input, key) => {
    if (key.upArrow) {
      setHighlightedIndex(i => Math.max(0, i - 1));
    } else if (key.downArrow) {
      setHighlightedIndex(i => Math.min(options.length - 1, i + 1));
    } else if (key.return) {
      onSelect?.(options[highlightedIndex]);
    }
  }, { isActive: isFocused });

  return (
    <Box flexDirection="column">
      {options.map((option, index) => {
        const isHighlighted = index === highlightedIndex;
        return (
          <Box key={String(option.value)}>
            <Text color={isHighlighted ? 'cyan' : undefined} bold={isHighlighted}>
              {isHighlighted ? '› ' : '  '}
              {option.label}
            </Text>
          </Box>
        );
      })}
      <Box marginTop={1}>
        <Text dimColor>↑↓ navigate · enter select</Text>
      </Box>
    </Box>
  );
}

/**
 * Multi-selection list. Arrow keys navigate, Space toggles, Enter confirms.
 *
 * @param {object[]} options          - Array of { label, value } items.
 * @param {function} onSubmit         - Called with array of selected { label, value } on Enter.
 * @param {any[]}    [initialSelected] - Array of values pre-selected on first render.
 * @param {boolean}  [isFocused]      - Set to false to suspend keyboard handling.
 */
export function MultiSelect({
  options,
  onSubmit,
  initialSelected = [],
  isFocused = true,
}) {
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [selectedValues, setSelectedValues] = useState(
    () => new Set(initialSelected),
  );

  useInput((input, key) => {
    if (key.upArrow) {
      setHighlightedIndex(i => Math.max(0, i - 1));
    } else if (key.downArrow) {
      setHighlightedIndex(i => Math.min(options.length - 1, i + 1));
    } else if (input === ' ') {
      const { value } = options[highlightedIndex];
      setSelectedValues(prev => {
        const next = new Set(prev);
        if (next.has(value)) next.delete(value);
        else next.add(value);
        return next;
      });
    } else if (key.return) {
      onSubmit?.(options.filter(o => selectedValues.has(o.value)));
    }
  }, { isActive: isFocused });

  return (
    <Box flexDirection="column">
      {options.map((option, index) => {
        const isHighlighted = index === highlightedIndex;
        const isSelected = selectedValues.has(option.value);
        return (
          <Box key={String(option.value)}>
            <Text color={isHighlighted ? 'cyan' : isSelected ? 'green' : undefined} bold={isHighlighted}>
              {isHighlighted ? '› ' : '  '}
              {isSelected ? '● ' : '○ '}
              {option.label}
            </Text>
          </Box>
        );
      })}
      <Box marginTop={1}>
        <Text dimColor>↑↓ navigate · space toggle · enter confirm</Text>
      </Box>
    </Box>
  );
}
