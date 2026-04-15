import { useState, useEffect } from 'react';
import { useStdout } from 'ink';

/**
 * Returns terminal dimensions, updated after resize settles.
 *
 * During a resize drag:
 *   - Ink's resized() is patched to a no-op (patches/ink+6.8.0.patch), so
 *     Ink does not recalculate layout on each resize event.
 *   - The size state here does NOT update mid-drag (debounced), so React
 *     does not re-render the layout either.
 *   - \x1b[?7l (set by startTUI) prevents line wrap, so content clips
 *     horizontally instead of folding.
 *
 * After debounceMs of no resize events:
 *   - setSize fires with the new dimensions.
 *   - React re-renders once, producing a clean full frame at the new size.
 *
 * @param {number} [debounceMs=150] - ms to wait after last resize event.
 */
export function useTerminalSize(debounceMs = 150) {
  const { stdout } = useStdout();

  const [size, setSize] = useState(() => ({
    columns: stdout?.columns ?? 80,
    rows:    stdout?.rows    ?? 24,
  }));

  useEffect(() => {
    if (!stdout) return;

    let timer = null;

    const onResize = () => {
      // Only react to width changes — height is never a layout input.
      if (stdout.columns === size.columns) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        setSize({ columns: stdout.columns, rows: stdout.rows });
      }, debounceMs);
    };

    stdout.on('resize', onResize);
    return () => {
      stdout.off('resize', onResize);
      clearTimeout(timer);
    };
  }, [stdout, debounceMs]);

  return size;
}
