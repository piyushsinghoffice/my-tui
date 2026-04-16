import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from 'ink-testing-library';
import { Select, MultiSelect } from './Select.jsx';

const OPTIONS = [
  { label: 'Apple',  value: 'apple'  },
  { label: 'Banana', value: 'banana' },
  { label: 'Cherry', value: 'cherry' },
];

// Ctrl+letter key sequences emitted in raw mode.
const CTRL_N = '\u000E';
const CTRL_P = '\u0010';
const CTRL_S = '\u0013';
const CTRL_T = '\u0014';

// stdin.write() fires a Node event-emitter event, so React's state update
// lands on the next tick. Wait for it before asserting on lastFrame().
const tick = () => new Promise(resolve => setImmediate(resolve));

// ─── Select ───────────────────────────────────────────────────────────────────

describe('Select', () => {
  it('renders all options', () => {
    const { lastFrame } = render(<Select options={OPTIONS} />);
    expect(lastFrame()).toContain('Apple');
    expect(lastFrame()).toContain('Banana');
    expect(lastFrame()).toContain('Cherry');
  });

  it('highlights the first option by default', () => {
    const { lastFrame } = render(<Select options={OPTIONS} />);
    expect(lastFrame()).toContain('› Apple');
  });

  it('respects initialIndex', () => {
    const { lastFrame } = render(<Select options={OPTIONS} initialIndex={1} />);
    expect(lastFrame()).toContain('› Banana');
  });

  it('moves highlight down on arrow down', async () => {
    const { lastFrame, stdin } = render(<Select options={OPTIONS} />);
    stdin.write(CTRL_N);
    await tick();
    expect(lastFrame()).toContain('› Banana');
  });

  it('moves highlight up on arrow up', async () => {
    const { lastFrame, stdin } = render(<Select options={OPTIONS} initialIndex={1} />);
    stdin.write(CTRL_P);
    await tick();
    expect(lastFrame()).toContain('› Apple');
  });

  it('does not go above the first option', async () => {
    const { lastFrame, stdin } = render(<Select options={OPTIONS} />);
    stdin.write(CTRL_P);
    await tick();
    expect(lastFrame()).toContain('› Apple');
  });

  it('does not go below the last option', async () => {
    const { lastFrame, stdin } = render(<Select options={OPTIONS} initialIndex={2} />);
    stdin.write(CTRL_N);
    await tick();
    expect(lastFrame()).toContain('› Cherry');
  });

  it('calls onSelect with the highlighted option on Enter', async () => {
    const onSelect = vi.fn();
    const { stdin } = render(<Select options={OPTIONS} onSelect={onSelect} />);
    stdin.write(CTRL_N);
    await tick();
    stdin.write(CTRL_S);
    await tick();
    expect(onSelect).toHaveBeenCalledWith({ label: 'Banana', value: 'banana' });
  });

  it('does not respond to input when isFocused is false', async () => {
    const onSelect = vi.fn();
    const { lastFrame, stdin } = render(
      <Select options={OPTIONS} onSelect={onSelect} isFocused={false} />,
    );
    stdin.write(CTRL_N);
    await tick();
    stdin.write(CTRL_S);
    await tick();
    expect(lastFrame()).toContain('› Apple');
    expect(onSelect).not.toHaveBeenCalled();
  });
});

// ─── MultiSelect ──────────────────────────────────────────────────────────────

describe('MultiSelect', () => {
  it('renders all options unchecked by default', () => {
    const { lastFrame } = render(<MultiSelect options={OPTIONS} />);
    expect(lastFrame()).toContain('○ Apple');
    expect(lastFrame()).toContain('○ Banana');
    expect(lastFrame()).toContain('○ Cherry');
  });

  it('pre-checks initialSelected values', () => {
    const { lastFrame } = render(
      <MultiSelect options={OPTIONS} initialSelected={['banana']} />,
    );
    expect(lastFrame()).toContain('○ Apple');
    expect(lastFrame()).toContain('● Banana');
  });

  it('toggles an option on space', async () => {
    const { lastFrame, stdin } = render(<MultiSelect options={OPTIONS} />);
    stdin.write(CTRL_T);
    await tick();
    expect(lastFrame()).toContain('● Apple');
  });

  it('untogles an already-selected option on space', async () => {
    const { lastFrame, stdin } = render(
      <MultiSelect options={OPTIONS} initialSelected={['apple']} />,
    );
    stdin.write(CTRL_T);
    await tick();
    expect(lastFrame()).toContain('○ Apple');
  });

  it('navigates with arrow keys', async () => {
    const { lastFrame, stdin } = render(<MultiSelect options={OPTIONS} />);
    stdin.write(CTRL_N);
    await tick();
    expect(lastFrame()).toContain('› ○ Banana');
  });

  it('calls onSubmit with all selected options on Enter', async () => {
    const onSubmit = vi.fn();
    const { stdin } = render(
      <MultiSelect
        options={OPTIONS}
        onSubmit={onSubmit}
        initialSelected={['apple', 'cherry']}
      />,
    );
    stdin.write(CTRL_S);
    await tick();
    expect(onSubmit).toHaveBeenCalledWith([
      { label: 'Apple',  value: 'apple'  },
      { label: 'Cherry', value: 'cherry' },
    ]);
  });

  it('calls onSubmit with empty array when nothing selected', async () => {
    const onSubmit = vi.fn();
    const { stdin } = render(<MultiSelect options={OPTIONS} onSubmit={onSubmit} />);
    stdin.write(CTRL_S);
    await tick();
    expect(onSubmit).toHaveBeenCalledWith([]);
  });

  it('does not respond to input when isFocused is false', async () => {
    const onSubmit = vi.fn();
    const { lastFrame, stdin } = render(
      <MultiSelect options={OPTIONS} onSubmit={onSubmit} isFocused={false} />,
    );
    stdin.write(CTRL_T);
    await tick();
    stdin.write(CTRL_S);
    await tick();
    expect(lastFrame()).toContain('○ Apple');
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
