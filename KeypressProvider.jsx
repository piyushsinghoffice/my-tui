import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import { useInput } from 'ink';

export const KeypressPriority = {
  Low: -100,
  Normal: 0,
  High: 100,
  Critical: 200,
};

const KeypressContext = createContext(null);

export function KeypressProvider({ children }) {
  const handlerToPriorityRef = useRef(new Map());
  const priorityToHandlersRef = useRef(new Map());
  const sortedPrioritiesRef = useRef([]);

  const rebuildSortedPriorities = useCallback(() => {
    sortedPrioritiesRef.current = Array.from(
      priorityToHandlersRef.current.keys(),
    ).sort((left, right) => right - left);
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
      if (priority === undefined) {
        return;
      }

      const handlers = priorityToHandlersRef.current.get(priority);
      handlers?.delete(handler);
      handlerToPriorityRef.current.delete(handler);

      if (handlers?.size === 0) {
        priorityToHandlersRef.current.delete(priority);
        rebuildSortedPriorities();
      }
    },
    [rebuildSortedPriorities],
  );

  useInput((input, key) => {
    for (const priority of sortedPrioritiesRef.current) {
      const handlers = priorityToHandlersRef.current.get(priority);
      if (!handlers) {
        continue;
      }

      for (const handler of Array.from(handlers).reverse()) {
        if (handler(input, key) === true) {
          return;
        }
      }
    }
  });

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

export function useKeypress(
  handler,
  { isActive = true, priority = KeypressPriority.Normal } = {},
) {
  const context = useContext(KeypressContext);
  const handlerRef = useRef(handler);

  handlerRef.current = handler;

  const stableHandler = useCallback(
    (input, key) => handlerRef.current(input, key),
    [],
  );

  useLayoutEffect(() => {
    if (!context || !isActive) {
      return;
    }

    context.subscribe(stableHandler, priority);
    return () => {
      context.unsubscribe(stableHandler);
    };
  }, [context, isActive, priority, stableHandler]);

  useInput(
    (input, key) => {
      if (context || !isActive) {
        return;
      }

      handlerRef.current(input, key);
    },
    { isActive: !context && isActive },
  );
}
