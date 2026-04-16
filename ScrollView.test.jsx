import React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from 'ink-testing-library';
import { Text } from 'ink';
import { KeypressProvider } from './KeypressProvider.jsx';
import { ScrollProvider } from './ScrollProvider.jsx';
import { ScrollView } from './ScrollView.jsx';

const CTRL_N = '\u000E';
const CTRL_P = '\u0010';
const CTRL_F = '\u0006';
const CTRL_A = '\u0001';

const ITEMS = Array.from({ length: 6 }, (_, index) => `Line ${index + 1}`);

const wait = (ms = 80) => new Promise((resolve) => setTimeout(resolve, ms));

function TestScrollView() {
  return (
    <KeypressProvider>
      <ScrollProvider>
        <ScrollView items={ITEMS} height={3} isFocused={true}>
          {(line, index) => <Text key={index}>{line}</Text>}
        </ScrollView>
      </ScrollProvider>
    </KeypressProvider>
  );
}

describe('ScrollView', () => {
  it('renders the first visible window by default', () => {
    const { lastFrame } = render(<TestScrollView />);
    expect(lastFrame()).toContain('Line 1');
    expect(lastFrame()).toContain('Line 2');
    expect(lastFrame()).toContain('Line 3');
    expect(lastFrame()).not.toContain('Line 4');
  });

  it('scrolls down through the provider shortcuts', async () => {
    const { lastFrame, stdin } = render(<TestScrollView />);
    await wait();
    stdin.write(CTRL_N);
    await wait();
    expect(lastFrame()).toContain('Line 2');
    expect(lastFrame()).toContain('Line 4');
    expect(lastFrame()).not.toContain('Line 1');
  });

  it('pages and jumps back to top through the provider shortcuts', async () => {
    const { lastFrame, stdin } = render(<TestScrollView />);
    await wait();
    stdin.write(CTRL_F);
    await wait();
    expect(lastFrame()).toContain('Line 4');
    expect(lastFrame()).toContain('Line 6');

    stdin.write(CTRL_P);
    await wait();
    expect(lastFrame()).toContain('Line 3');

    stdin.write(CTRL_A);
    await wait();
    expect(lastFrame()).toContain('Line 1');
    expect(lastFrame()).not.toContain('Line 4');
  });
});
