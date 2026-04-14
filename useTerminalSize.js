import { useStdout } from 'ink';

/**
 * Returns terminal dimensions at mount time.
 * Resize is handled externally by unmounting + remounting the app,
 * so no resize listener is needed here.
 */
export function useTerminalSize() {
  const { stdout } = useStdout();
  return {
    columns: stdout?.columns ?? 80,
    rows: stdout?.rows ?? 24,
  };
}
