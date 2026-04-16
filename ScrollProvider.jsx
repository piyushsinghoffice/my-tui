import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { getBoundingBox } from 'ink';
import { KeypressPriority, useKeypress } from './KeypressProvider.jsx';
import { useMouse } from './useMouse.js';

const ScrollContext = createContext(null);
const SCROLL_STATIC_FRICTION = 0.001;

function findScrollableCandidates(mouseEvent, entries) {
  return Array.from(entries.values())
    .map((entry) => {
      const box = entry.ref?.current ? getBoundingBox(entry.ref.current) : null;
      if (!box) {
        return null;
      }

      const isInside =
        mouseEvent.col >= box.x &&
        mouseEvent.col < box.x + box.width &&
        mouseEvent.row >= box.y &&
        mouseEvent.row < box.y + box.height;

      if (!isInside) {
        return null;
      }

      return {
        entry,
        area: box.width * box.height,
      };
    })
    .filter(Boolean)
    .sort((left, right) => left.area - right.area)
    .map((item) => item.entry);
}

function getClampedScrollTop(scrollTop, scrollHeight, innerHeight) {
  const maxScroll = Math.max(0, scrollHeight - innerHeight);
  return Math.max(0, Math.min(scrollTop, maxScroll));
}

function isMoveUp(input, key) {
  return key.upArrow || (key.ctrl && input === 'p');
}

function isMoveDown(input, key) {
  return key.downArrow || (key.ctrl && input === 'n');
}

function isPageUp(input, key) {
  return key.pageUp || (key.ctrl && input === 'b');
}

function isPageDown(input, key) {
  return key.pageDown || (key.ctrl && input === 'f');
}

function isStart(input, key) {
  return key.home || (key.ctrl && input === 'a');
}

function isEnd(input, key) {
  return key.end || (key.ctrl && input === 'e');
}

export function ScrollProvider({ children }) {
  const [entries, setEntries] = useState(() => new Map());
  const entriesRef = useRef(entries);
  const trueScrollRef = useRef(new Map());
  const pendingFlushRef = useRef(new Set());
  const flushScheduledRef = useRef(false);
  const scrollMomentumRef = useRef({
    count: 0,
    lastTime: 0,
    lastDirection: null,
  });

  useEffect(() => {
    entriesRef.current = entries;
  }, [entries]);

  const register = useCallback((entry) => {
    setEntries((current) => {
      const next = new Map(current);
      next.set(entry.id, entry);
      return next;
    });
  }, []);

  const unregister = useCallback((id) => {
    setEntries((current) => {
      const next = new Map(current);
      next.delete(id);
      return next;
    });
    trueScrollRef.current.delete(id);
    pendingFlushRef.current.delete(id);
  }, []);

  const getFocusedEntry = useCallback(
    () => Array.from(entriesRef.current.values()).find((entry) => entry.hasFocus()),
    [],
  );

  const scheduleFlush = useCallback(() => {
    if (flushScheduledRef.current) {
      return;
    }

    flushScheduledRef.current = true;
    setTimeout(() => {
      flushScheduledRef.current = false;
      const ids = Array.from(pendingFlushRef.current);
      pendingFlushRef.current.clear();

      for (const id of ids) {
        const entry = entriesRef.current.get(id);
        const trueScroll = trueScrollRef.current.get(id);

        if (!entry || !trueScroll) {
          trueScrollRef.current.delete(id);
          continue;
        }

        const { scrollTop, scrollHeight, innerHeight } = entry.getScrollState();
        if (trueScroll.expectedScrollTop !== scrollTop) {
          trueScrollRef.current.set(id, {
            floatValue: scrollTop,
            expectedScrollTop: scrollTop,
          });
          continue;
        }

        const clampedFloat = getClampedScrollTop(
          trueScroll.floatValue,
          scrollHeight,
          innerHeight,
        );
        const roundedTarget = Math.round(clampedFloat);
        const deltaToApply = roundedTarget - scrollTop;

        if (deltaToApply !== 0) {
          entry.scrollBy(deltaToApply);
          trueScroll.expectedScrollTop = roundedTarget;
        }

        trueScroll.floatValue = clampedFloat;
      }
    }, 0);
  }, []);

  useKeypress(
    (input, key) => {
      const activeEntry = getFocusedEntry();
      if (!activeEntry) {
        return false;
      }

      const { scrollTop, scrollHeight, innerHeight } = activeEntry.getScrollState();
      const maxScroll = Math.max(0, scrollHeight - innerHeight);

      if (maxScroll === 0) {
        return false;
      }

      if (isMoveUp(input, key) && scrollTop > 0) {
        activeEntry.scrollBy(-1);
        return true;
      }

      if (isMoveDown(input, key) && scrollTop < maxScroll) {
        activeEntry.scrollBy(1);
        return true;
      }

      if (isPageUp(input, key) && scrollTop > 0) {
        activeEntry.scrollBy(-innerHeight);
        return true;
      }

      if (isPageDown(input, key) && scrollTop < maxScroll) {
        activeEntry.scrollBy(innerHeight);
        return true;
      }

      if (isStart(input, key) && scrollTop > 0) {
        if (activeEntry.scrollTo) {
          activeEntry.scrollTo(0);
        } else {
          activeEntry.scrollBy(-scrollTop);
        }
        return true;
      }

      if (isEnd(input, key) && scrollTop < maxScroll) {
        if (activeEntry.scrollTo) {
          activeEntry.scrollTo(maxScroll);
        } else {
          activeEntry.scrollBy(maxScroll - scrollTop);
        }
        return true;
      }

      return false;
    },
    { priority: KeypressPriority.Normal },
  );

  const handleWheel = useCallback(
    (direction, event) => {
      let multiplier = 1;
      const now = Date.now();
      const momentum = scrollMomentumRef.current;
      const isSameDirection = momentum.lastDirection === direction;

      if (now - momentum.lastTime < 50 && isSameDirection) {
        momentum.count += 1;
        multiplier = Math.min(3, 1 + Math.max(0, momentum.count - 5) * 0.1);
      } else {
        momentum.count = 0;
      }

      momentum.lastTime = now;
      momentum.lastDirection = direction;

      const delta = (direction === 'up' ? -1 : 1) * multiplier;
      const candidates = findScrollableCandidates(event, entriesRef.current);
      const focusedEntry = getFocusedEntry();
      const orderedCandidates = candidates.length > 0
        ? candidates
        : focusedEntry
          ? [focusedEntry]
          : [];

      for (const candidate of orderedCandidates) {
        const { scrollTop, scrollHeight, innerHeight } = candidate.getScrollState();
        const maxScroll = Math.max(0, scrollHeight - innerHeight);

        if (maxScroll === 0) {
          continue;
        }

        let trueScroll = trueScrollRef.current.get(candidate.id);
        if (!trueScroll || trueScroll.expectedScrollTop !== scrollTop) {
          trueScroll = {
            floatValue: scrollTop,
            expectedScrollTop: scrollTop,
          };
        }

        const canScrollUp = trueScroll.floatValue > SCROLL_STATIC_FRICTION;
        const canScrollDown =
          trueScroll.floatValue < maxScroll - SCROLL_STATIC_FRICTION;

        if (
          (direction === 'up' && !canScrollUp) ||
          (direction === 'down' && !canScrollDown)
        ) {
          continue;
        }

        trueScrollRef.current.set(candidate.id, {
          floatValue: getClampedScrollTop(
            trueScroll.floatValue + delta,
            scrollHeight,
            innerHeight,
          ),
          expectedScrollTop: trueScroll.expectedScrollTop,
        });
        pendingFlushRef.current.add(candidate.id);
        scheduleFlush();
        return true;
      }

      return false;
    },
    [getFocusedEntry, scheduleFlush],
  );

  useMouse((event) => {
    if (event.name === 'scroll-up') {
      handleWheel('up', event);
      return;
    }

    if (event.name === 'scroll-down') {
      handleWheel('down', event);
    }
  });

  const contextValue = useMemo(
    () => ({
      register,
      unregister,
    }),
    [register, unregister],
  );

  return (
    <ScrollContext.Provider value={contextValue}>
      {children}
    </ScrollContext.Provider>
  );
}

export function useScrollable(entry, isActive = true) {
  const context = useContext(ScrollContext);
  const idRef = useRef(null);
  const entryRef = useRef(entry);

  entryRef.current = entry;

  if (idRef.current === null) {
    idRef.current =
      `scrollable-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  const stableEntry = useMemo(
    () => ({
      id: idRef.current,
      get ref() {
        return entryRef.current.ref;
      },
      getScrollState(...args) {
        return entryRef.current.getScrollState(...args);
      },
      scrollBy(...args) {
        return entryRef.current.scrollBy(...args);
      },
      scrollTo(...args) {
        return entryRef.current.scrollTo?.(...args);
      },
      hasFocus() {
        return entryRef.current.hasFocus();
      },
    }),
    [],
  );

  useLayoutEffect(() => {
    if (!context || !isActive) {
      return;
    }

    context.register(stableEntry);
    return () => {
      context.unregister(stableEntry.id);
    };
  }, [context, isActive, stableEntry]);
}
