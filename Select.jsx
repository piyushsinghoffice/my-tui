import React, { useState, useRef } from 'react';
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
  // Ref so the useInput handler always reads the latest index without needing
  // to re-subscribe on every render (Ink doesn't re-subscribe automatically).
  const highlightedIndexRef = useRef(initialIndex);

  useInput((input, key) => {
    if (key.upArrow) {
      const next = Math.max(0, highlightedIndexRef.current - 1);
      highlightedIndexRef.current = next;
      setHighlightedIndex(next);
    } else if (key.downArrow) {
      const next = Math.min(options.length - 1, highlightedIndexRef.current + 1);
      highlightedIndexRef.current = next;
      setHighlightedIndex(next);
    } else if (key.return) {
      onSelect?.(options[highlightedIndexRef.current]);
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
  const highlightedIndexRef = useRef(0);
  const [selectedValues, setSelectedValues] = useState(
    () => new Set(initialSelected),
  );
  const selectedValuesRef = useRef(new Set(initialSelected));

  useInput((input, key) => {
    if (key.upArrow) {
      const next = Math.max(0, highlightedIndexRef.current - 1);
      highlightedIndexRef.current = next;
      setHighlightedIndex(next);
    } else if (key.downArrow) {
      const next = Math.min(options.length - 1, highlightedIndexRef.current + 1);
      highlightedIndexRef.current = next;
      setHighlightedIndex(next);
    } else if (input === ' ') {
      const { value } = options[highlightedIndexRef.current];
      const next = new Set(selectedValuesRef.current);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      selectedValuesRef.current = next;
      setSelectedValues(next);
    } else if (key.return) {
      onSubmit?.(options.filter(o => selectedValuesRef.current.has(o.value)));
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
