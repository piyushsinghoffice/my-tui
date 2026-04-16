import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import { useStdin, useStdout } from 'ink';

const ESC = '\u001B';
const SGR_EVENT_PREFIX = `${ESC}[<`;
const X11_EVENT_PREFIX = `${ESC}[M`;
const ENABLE_MOUSE = '\x1b[?1002h\x1b[?1006h';
const DISABLE_MOUSE = '\x1b[?1006l\x1b[?1002l';
const MAX_MOUSE_BUFFER_SIZE = 4096;

const MouseContext = createContext(null);

function getMouseEventName(buttonCode, isRelease) {
  const isMove = (buttonCode & 32) !== 0;

  if (buttonCode === 66) {
    return 'scroll-left';
  }

  if (buttonCode === 67) {
    return 'scroll-right';
  }

  if ((buttonCode & 64) === 64) {
    return (buttonCode & 1) === 0 ? 'scroll-up' : 'scroll-down';
  }

  if (isMove) {
    return 'move';
  }

  const button = buttonCode & 3;
  const type = isRelease ? 'release' : 'press';

  switch (button) {
    case 0:
      return `left-${type}`;
    case 1:
      return `middle-${type}`;
    case 2:
      return `right-${type}`;
    default:
      return null;
  }
}

function getButtonFromCode(code) {
  const button = code & 3;
  switch (button) {
    case 0:
      return 'left';
    case 1:
      return 'middle';
    case 2:
      return 'right';
    default:
      return 'none';
  }
}

function parseSGRMouseEvent(buffer) {
  const match = buffer.match(/^\x1b\[<(\d+);(\d+);(\d+)([mM])/);
  if (!match) {
    return null;
  }

  const buttonCode = Number.parseInt(match[1], 10);
  const col = Number.parseInt(match[2], 10) - 1;
  const row = Number.parseInt(match[3], 10) - 1;
  const isRelease = match[4] === 'm';
  const name = getMouseEventName(buttonCode, isRelease);

  if (!name) {
    return null;
  }

  return {
    event: {
      name,
      ctrl: (buttonCode & 16) !== 0,
      meta: (buttonCode & 8) !== 0,
      shift: (buttonCode & 4) !== 0,
      col,
      row,
      button: getButtonFromCode(buttonCode),
    },
    length: match[0].length,
  };
}

function parseX11MouseEvent(buffer) {
  const match = buffer.match(/^\x1b\[M([\s\S]{3})/);
  if (!match) {
    return null;
  }

  const code = match[1].charCodeAt(0) - 32;
  const col = match[1].charCodeAt(1) - 33;
  const row = match[1].charCodeAt(2) - 33;
  const shift = (code & 4) !== 0;
  const meta = (code & 8) !== 0;
  const ctrl = (code & 16) !== 0;
  const isMove = (code & 32) !== 0;
  const isWheel = (code & 64) !== 0;

  let name = null;

  if (isWheel) {
    const button = code & 3;
    if (button === 0) {
      name = 'scroll-up';
    } else if (button === 1) {
      name = 'scroll-down';
    }
  } else if (isMove) {
    name = 'move';
  } else {
    switch (code & 3) {
      case 0:
        name = 'left-press';
        break;
      case 1:
        name = 'middle-press';
        break;
      case 2:
        name = 'right-press';
        break;
      case 3:
        name = 'left-release';
        break;
      default:
        break;
    }
  }

  if (!name) {
    return null;
  }

  let button = getButtonFromCode(code);
  if (name === 'left-release' && button === 'none') {
    button = 'left';
  }

  return {
    event: {
      name,
      ctrl,
      meta,
      shift,
      col,
      row,
      button,
    },
    length: match[0].length,
  };
}

function parseMouseEvent(buffer) {
  return parseSGRMouseEvent(buffer) || parseX11MouseEvent(buffer);
}

function isIncompleteMouseSequence(buffer) {
  if (buffer.length === 0) {
    return true;
  }

  const couldBeMouseSequence =
    SGR_EVENT_PREFIX.startsWith(buffer) ||
    buffer.startsWith(SGR_EVENT_PREFIX) ||
    X11_EVENT_PREFIX.startsWith(buffer) ||
    buffer.startsWith(X11_EVENT_PREFIX);

  if (!couldBeMouseSequence) {
    return false;
  }

  if (parseMouseEvent(buffer)) {
    return false;
  }

  if (buffer.startsWith(X11_EVENT_PREFIX)) {
    return buffer.length < X11_EVENT_PREFIX.length + 3;
  }

  if (buffer.startsWith(SGR_EVENT_PREFIX)) {
    return !/[mM]/.test(buffer) && buffer.length < 50;
  }

  return true;
}

function writeMouseMode(stdout, sequence) {
  if (process.env.NODE_ENV === 'test') {
    return;
  }

  stdout.write(sequence);
}

export function MouseProvider({ children, mouseEventsEnabled = true }) {
  const { stdin, setRawMode } = useStdin();
  const { stdout } = useStdout();
  const subscribers = useRef(new Set());

  const subscribe = useCallback((handler) => {
    subscribers.current.add(handler);
  }, []);

  const unsubscribe = useCallback((handler) => {
    subscribers.current.delete(handler);
  }, []);

  useEffect(() => {
    if (!mouseEventsEnabled) {
      return;
    }

    const wasRaw = stdin.isRaw;
    if (wasRaw === false) {
      setRawMode(true);
    }

    if (typeof process.stdin.setEncoding === 'function') {
      process.stdin.setEncoding('utf8');
    }

    writeMouseMode(stdout, ENABLE_MOUSE);

    let mouseBuffer = '';

    const handleData = (data) => {
      mouseBuffer += typeof data === 'string' ? data : data.toString('utf8');

      if (mouseBuffer.length > MAX_MOUSE_BUFFER_SIZE) {
        mouseBuffer = mouseBuffer.slice(-MAX_MOUSE_BUFFER_SIZE);
      }

      while (mouseBuffer.length > 0) {
        const parsed = parseMouseEvent(mouseBuffer);

        if (parsed) {
          for (const subscriber of subscribers.current) {
            subscriber(parsed.event);
          }
          mouseBuffer = mouseBuffer.slice(parsed.length);
          continue;
        }

        if (isIncompleteMouseSequence(mouseBuffer)) {
          break;
        }

        const nextEscape = mouseBuffer.indexOf(ESC, 1);
        if (nextEscape !== -1) {
          mouseBuffer = mouseBuffer.slice(nextEscape);
        } else {
          mouseBuffer = '';
          break;
        }
      }
    };

    stdin.on('data', handleData);

    return () => {
      stdin.removeListener('data', handleData);
      writeMouseMode(stdout, DISABLE_MOUSE);
      if (wasRaw === false) {
        setRawMode(false);
      }
    };
  }, [mouseEventsEnabled, setRawMode, stdin, stdout]);

  const contextValue = useMemo(
    () => ({ subscribe, unsubscribe }),
    [subscribe, unsubscribe],
  );

  return React.createElement(
    MouseContext.Provider,
    { value: contextValue },
    children,
  );
}

export function useMouse(handler, { isActive = true } = {}) {
  const context = useContext(MouseContext);

  useEffect(() => {
    if (!context || !isActive) {
      return;
    }

    context.subscribe(handler);
    return () => {
      context.unsubscribe(handler);
    };
  }, [context, handler, isActive]);
}
