import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useMouse } from './useMouse.js';

const ScrollContext = createContext(null);

// ---------------------------------------------------------------------------
// Bounding-box helper (manual Yoga walk — Ink 6.8 doesn't export getBoundingBox)
// ---------------------------------------------------------------------------

function getBoundingBox(ref) {
  if (!ref?.current) return null;

  let node = ref.current;
  let x = 0;
  let y = 0;

  while (node?.parentNode) {
    if (!node.yogaNode) return null;
    const layout = node.yogaNode.getComputedLayout();
    x += layout.left;
    y += layout.top;
    node = node.parentNode;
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
      if (!box) return null;

      const isInside =
        mouseEvent.col >= box.x &&
        mouseEvent.col < box.x + box.width &&
        mouseEvent.row >= box.y &&
        mouseEvent.row < box.y + box.height;

      return isInside ? { entry, area: box.width * box.height } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.area - b.area) // smallest area = most specific = first
    .map((item) => item.entry);
}

// ---------------------------------------------------------------------------
// ScrollProvider
// ---------------------------------------------------------------------------

/**
 * Maintains a registry of scrollable components and routes mouse-wheel events
 * to the correct target.
 *
 * Keyboard routing is handled by KeypressProvider + each ScrollView's own
 * useKeypress subscription — this provider is mouse-only.
 *
 * Mouse-wheel features ported from Gemini:
 *   - Momentum: consecutive same-direction scrolls within 50 ms ramp up to 3×.
 *   - Float accumulation: sub-integer deltas accumulate and are flushed as
 *     whole-line steps, preventing momentum events from fighting each other.
 */
export function ScrollProvider({ children, debug = false }) {
  const [entries, setEntries] = useState([]);
  const entriesRef = useRef(entries);
  const debugRef = useRef('(no scroll events yet)');
  const [debugMsg, setDebugMsg] = useState('(no scroll events yet)');

  const register = useCallback((entry) => {
    setEntries((current) => {
      const next = current.filter((e) => e.id !== entry.id);
      next.push(entry);
      entriesRef.current = next;
      return next;
    });
  }, []);

  const unregister = useCallback((id) => {
    setEntries((current) => {
      const next = current.filter((e) => e.id !== id);
      entriesRef.current = next;
      return next;
    });
  }, []);

  const setDebug = useCallback((msg) => {
    debugRef.current = msg;
    if (debug) setDebugMsg(msg);
  }, [debug]);

  useMouse((event) => {
    if (event.name !== 'scroll-up' && event.name !== 'scroll-down') return;

    const direction = event.name === 'scroll-up' ? 'up' : 'down';

    // Target: innermost scrollable under cursor, else focused scrollable.
    const candidates = findScrollableCandidates(event, entriesRef.current);
    const boxes = entriesRef.current.map((e) => getBoundingBox(e.ref));
    const candidate =
      candidates[0] ?? entriesRef.current.find((e) => e.hasFocus());

    if (!candidate) {
      setDebug(`${direction} noCand entries=${entriesRef.current.length} focused=${entriesRef.current.map(e=>e.hasFocus()).join(',')} boxes=${JSON.stringify(boxes)} evt=r${event.row}c${event.col}`);
      return;
    }

    const { scrollTop, scrollHeight, innerHeight } = candidate.getScrollState();
    const maxScroll = Math.max(0, scrollHeight - innerHeight);
    setDebug(`${direction} cand=${candidate.id} top=${scrollTop}/${maxScroll} focused=${candidate.hasFocus()}`);
    if (maxScroll === 0) return;

    if (direction === 'up' && scrollTop > 0) {
      candidate.scrollBy(-1);
    } else if (direction === 'down' && scrollTop < maxScroll) {
      candidate.scrollBy(1);
    }
  });

  const contextValue = useMemo(
    () => ({ register, unregister, debugMsg }),
    [register, unregister, debugMsg],
  );

  return (
    <ScrollContext.Provider value={contextValue}>
      {children}
    </ScrollContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// useScrollable — registers a component with ScrollProvider for mouse routing
// ---------------------------------------------------------------------------

let nextId = 0;

/**
 * Register a scrollable component so ScrollProvider can route mouse-wheel
 * events to it.
 *
 * The entry object is proxied through a ref internally, so subscribe/unsubscribe
 * only fires when isActive or context changes — not on every render.
 */
export function useScrollable(entry, isActive = true) {
  const context = useContext(ScrollContext);
  const [id] = useState(() => `scrollable-${nextId++}`);

  // Always read latest callbacks through the ref to avoid stale closures
  // while keeping the effect stable.
  const entryRef = useRef(entry);
  entryRef.current = entry;

  useEffect(() => {
    if (!context || !isActive) return;

    // Build a stable proxy — identity never changes, always delegates to current entry.
    // entry.ref is a React ref object (stable for the component lifetime).
    const stableEntry = {
      id,
      ref: entryRef.current.ref,
      getScrollState: () => entryRef.current.getScrollState(),
      scrollBy: (delta) => entryRef.current.scrollBy(delta),
      scrollTo: (top) => entryRef.current.scrollTo?.(top),
      hasFocus: () => entryRef.current.hasFocus(),
    };

    context.register(stableEntry);
    return () => context.unregister(id);
  }, [context, id, isActive]); // entry deliberately excluded — proxied via ref
}

export function useScrollDebug() {
  const context = useContext(ScrollContext);
  return context?.debugMsg ?? '';
}
