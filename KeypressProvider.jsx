import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import { useInput } from 'ink';

/**
 * Priority levels for the keypress dispatch queue.
 * Higher value = higher priority = receives the event first.
 */
export const KeypressPriority = {
  Low: -100,
  Normal: 0,
  High: 100,
  Critical: 200,
};

const KeypressContext = createContext(null);

/**
 * Priority-ordered, consuming keypress dispatch system.
 *
 * Place once near the root (already wired inside ResponsiveLayout).
 * Replaces direct useInput calls for any component that needs
 * scroll-stop / bubble behaviour.
 *
 * Dispatch order: Critical → High → Normal → Low.
 * Within a priority level, last-subscribed wins (innermost component first).
 *
 * A handler returns `true` to consume the event; anything else lets it
 * continue to the next lower priority.
 *
 * @example
 * // Scrollable at Normal priority — consumes only when it can scroll
 * useKeypress((input, key) => {
 *   if (key.upArrow && canScrollUp) { scrollBy(-1); return true; }
 * }, { isActive: isFocused });
 *
 * // Viewport at Low priority — fallback when no scrollable consumed
 * useKeypress((input, key) => {
 *   if (key.upArrow) { setScrollTop(t => t - 1); return true; }
 * }, { priority: KeypressPriority.Low });
 */
export function KeypressProvider({ children }) {
  // handler → priority (for fast O(1) unsubscribe)
  const handlerToPriorityRef = useRef(new Map());
  // priority → Set<handler>
  const priorityToHandlersRef = useRef(new Map());
  // sorted descending, rebuilt only when a priority level is added/removed
  const sortedPrioritiesRef = useRef([]);

  const rebuildSortedPriorities = useCallback(() => {
    sortedPrioritiesRef.current = Array.from(
      priorityToHandlersRef.current.keys(),
    ).sort((a, b) => b - a);
  }, []);

  const subscribe = useCallback(
    (handler, priority = KeypressPriority.Normal) => {
      handlerToPriorityRef.current.set(handler, priority);
      if (!priorityToHandlersRef.current.has(priority)) {
        priorityToHandlersRef.current.set(priority, new Set());
        rebuildSortedPriorities();
      }
      priorityToHandlersRef.current.get(priority).add(handler);
    },
    [rebuildSortedPriorities],
  );

  const unsubscribe = useCallback(
    (handler) => {
      const priority = handlerToPriorityRef.current.get(handler);
      if (priority === undefined) return;
      const set = priorityToHandlersRef.current.get(priority);
      set?.delete(handler);
      handlerToPriorityRef.current.delete(handler);
      if (set?.size === 0) {
        priorityToHandlersRef.current.delete(priority);
        rebuildSortedPriorities();
      }
    },
    [rebuildSortedPriorities],
  );

  // Single Ink useInput subscription — captures every keypress and re-broadcasts
  // through our priority queue. A handler returning true stops propagation.
  // Stable reference (reads from refs) so Ink never re-subscribes on re-renders.
  const broadcast = useCallback((input, key) => {
    for (const priority of sortedPrioritiesRef.current) {
      const handlers = priorityToHandlersRef.current.get(priority);
      if (!handlers) continue;
      // Reverse so last-subscribed (innermost component) gets first crack.
      const ordered = Array.from(handlers).reverse();
      for (const handler of ordered) {
        if (handler(input, key) === true) return;
      }
    }
  }, []);
  useInput(broadcast);

  const value = useMemo(
    () => ({ subscribe, unsubscribe }),
    [subscribe, unsubscribe],
  );

  return (
    <KeypressContext.Provider value={value}>
      {children}
    </KeypressContext.Provider>
  );
}

/**
 * Subscribe to the KeypressProvider dispatch queue.
 *
 * The handler receives `(input: string, key: InkKey)` — same as Ink's useInput.
 * Return `true` to consume the event; return `false`/`undefined` to let it bubble.
 *
 * Handler identity is stabilised internally — you can safely pass an inline
 * function without causing subscribe/unsubscribe churn on every render.
 *
 * @param {(input: string, key: object) => boolean|void} handler
 * @param {{ isActive?: boolean, priority?: number }} [options]
 */
export function useKeypress(
  handler,
  { isActive = true, priority = KeypressPriority.Normal } = {},
) {
  const context = useContext(KeypressContext);

  // Always call the latest handler without re-subscribing on every render.
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  const stableHandler = useCallback(
    (input, key) => handlerRef.current(input, key),
    [],
  );

  useEffect(() => {
    if (!context || !isActive) return;
    context.subscribe(stableHandler, priority);
    return () => context.unsubscribe(stableHandler);
  }, [context, isActive, priority, stableHandler]);
}
