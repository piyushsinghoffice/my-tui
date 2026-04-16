import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useInput } from 'ink';
import { useMouse } from './useMouse.js';

const ScrollContext = createContext(null);

function getBoundingBox(ref) {
  if (!ref?.current) {
    return null;
  }

  let currentNode = ref.current;
  let x = 0;
  let y = 0;

  while (currentNode?.parentNode) {
    if (!currentNode.yogaNode) {
      return null;
    }

    x += currentNode.yogaNode.getComputedLeft();
    y += currentNode.yogaNode.getComputedTop();
    currentNode = currentNode.parentNode;
  }

  return {
    x,
    y,
    width: ref.current.yogaNode?.getComputedWidth() ?? 0,
    height: ref.current.yogaNode?.getComputedHeight() ?? 0,
  };
}

function findScrollableCandidates(mouseEvent, entries) {
  return entries
    .map((entry) => {
      const box = getBoundingBox(entry.ref);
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
  const [entries, setEntries] = useState([]);
  const entriesRef = useRef(entries);

  const register = useCallback((entry) => {
    setEntries((current) => {
      const next = current.filter((item) => item.id !== entry.id);
      next.push(entry);
      entriesRef.current = next;
      return next;
    });
  }, []);

  const unregister = useCallback((id) => {
    setEntries((current) => {
      const next = current.filter((entry) => entry.id !== id);
      entriesRef.current = next;
      return next;
    });
  }, []);

  const getFocusedEntry = useCallback(
    () => entriesRef.current.find((entry) => entry.hasFocus()),
    [],
  );

  useInput((input, key) => {
    const activeEntry = getFocusedEntry();
    if (!activeEntry) {
      return;
    }

    const { scrollTop, scrollHeight, innerHeight } = activeEntry.getScrollState();
    const maxScroll = Math.max(0, scrollHeight - innerHeight);

    if (maxScroll === 0) {
      return;
    }

    if (isMoveUp(input, key)) {
      activeEntry.scrollBy(-1);
      return;
    }

    if (isMoveDown(input, key)) {
      activeEntry.scrollBy(1);
      return;
    }

    if (isPageUp(input, key)) {
      activeEntry.scrollBy(-innerHeight);
      return;
    }

    if (isPageDown(input, key)) {
      activeEntry.scrollBy(innerHeight);
      return;
    }

    if (isStart(input, key)) {
      if (activeEntry.scrollTo) {
        activeEntry.scrollTo(0);
      } else {
        activeEntry.scrollBy(-scrollTop);
      }
      return;
    }

    if (isEnd(input, key)) {
      if (activeEntry.scrollTo) {
        activeEntry.scrollTo(maxScroll);
      } else {
        activeEntry.scrollBy(maxScroll - scrollTop);
      }
    }
  });

  useMouse((event) => {
    if (event.name !== 'scroll-up' && event.name !== 'scroll-down') {
      return;
    }

    const candidates = findScrollableCandidates(event, entriesRef.current);
    const candidate =
      candidates[0] ??
      entriesRef.current.find((entry) => entry.hasFocus());

    if (!candidate) {
      return;
    }

    const { scrollTop, scrollHeight, innerHeight } = candidate.getScrollState();
    const maxScroll = Math.max(0, scrollHeight - innerHeight);

    if (maxScroll === 0) {
      return;
    }

    if (event.name === 'scroll-up' && scrollTop > 0) {
      candidate.scrollBy(-1);
    }

    if (event.name === 'scroll-down' && scrollTop < maxScroll) {
      candidate.scrollBy(1);
    }
  });

  const contextValue = useMemo(
    () => ({
      register,
      unregister,
      hasFocusedScrollable: () => Boolean(getFocusedEntry()),
    }),
    [getFocusedEntry, register, unregister],
  );

  return (
    <ScrollContext.Provider value={contextValue}>
      {children}
    </ScrollContext.Provider>
  );
}

let nextId = 0;

export function useScrollable(entry, isActive = true) {
  const context = useContext(ScrollContext);
  const [id] = useState(() => `scrollable-${nextId++}`);

  useEffect(() => {
    if (!context || !isActive) {
      return;
    }

    context.register({ ...entry, id });
    return () => {
      context.unregister(id);
    };
  }, [context, entry, id, isActive]);
}

export function useHasFocusedScrollable() {
  const context = useContext(ScrollContext);
  return context?.hasFocusedScrollable?.() ?? false;
}
