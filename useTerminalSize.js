import { useState } from 'react';
import { useStdout } from 'ink';

/**
 * Returns terminal dimensions frozen at mount time.
 *
 * Ink has an internal resize listener that triggers re-renders when
 * stdout.columns changes. Without useState, the hook would return the new
 * (smaller) size on each of those re-renders, causing the layout to reflow
 * mid-drag. Freezing via useState means the layout stays at the mount-time
 * size no matter how many times Ink re-renders during a drag.
 *
 * The external unmount+remount in app.jsx is what actually updates the size
 * once the drag has settled.
 */
export function useTerminalSize() {
  const { stdout } = useStdout();
  const [size] = useState(() => ({
    columns: stdout?.columns ?? 80,
    rows: stdout?.rows ?? 24,
  }));
  return size;
}
