# @piyush333/ink-responsive

Responsive layout components and resize handling for [Ink](https://github.com/vadimdemedes/ink) TUI apps.

**What it solves:** Ink doesn't handle terminal resize well out of the box — content reflows mid-drag and renders stack on top of each other. This library fixes that by:

- Rendering into the **alternate screen buffer** (no mixing with shell history)
- **Freezing the layout** during a resize drag so content overflows horizontally with a native scrollbar instead of reflowing downward
- **Remounting clean** once the drag settles, at the correct new terminal size

## Installation

```bash
npm install @piyush333/ink-responsive ink react
```

> `ink` and `react` are peer dependencies — install them alongside this package.

## Quick start

```jsx
import React from 'react';
import { Box, Text, useInput, useApp } from 'ink';
import { ResponsiveLayout, Header, TwoColumnLayout, startTUI } from '@piyush333/ink-responsive';

function App() {
  const { exit } = useApp();
  useInput((input, key) => {
    if (input === 'q' || (key.ctrl && input === 'c')) exit();
  });

  return (
    <ResponsiveLayout>
      <Header title="My App" />
      <TwoColumnLayout
        left={<Text>Sidebar</Text>}
        right={<Text>Main content</Text>}
      />
    </ResponsiveLayout>
  );
}

startTUI(App);
```

Run with:

```bash
node --import tsx/esm app.jsx
# or
npx tsx app.jsx
```

## API

### `startTUI(App, options?)`

Mounts your root component with full resize handling. Call this once at the entry point instead of Ink's `render()`.

```js
startTUI(App, { debounceMs: 150 });
```

| Option | Type | Default | Description |
|---|---|---|---|
| `debounceMs` | `number` | `150` | How long to wait after the last resize event before remounting |

Handles its own cleanup — switches back to the main screen on `exit`, `SIGINT`, and `SIGTERM`.

---

### `<ResponsiveLayout>`

Wrap your entire app in this. It is the single source of truth for terminal dimensions — reads `stdout.columns`/`stdout.rows` at mount time and provides them via context to all descendants.

```jsx
<ResponsiveLayout>
  {/* your app */}
</ResponsiveLayout>
```

---

### `useSize()`

Hook that returns the frozen `{ columns, rows }` from the nearest `ResponsiveLayout`. Use this anywhere you need to know the terminal size.

```jsx
function MyComponent() {
  const { columns, rows } = useSize();
  return <Text>Terminal is {columns} wide</Text>;
}
```

---

### `<Header title="..." />`

A full-width header bar that truncates the title with `…` if the terminal is too narrow to fit it.

```jsx
<Header title="My Responsive App" />
```

---

### `<TwoColumnLayout left={...} right={...} />`

Renders two columns side by side when the terminal is ≥ 80 columns wide, and stacks them vertically when narrower. The left column takes ~35% of the width.

```jsx
<TwoColumnLayout
  left={<Sidebar />}
  right={<MainContent />}
/>
```

---

### `<ResponsiveText>`

A text block that word-wraps correctly at the current container width. Ink's `<Text wrap>` requires an explicit width to work — this component reads it from context automatically.

```jsx
<ResponsiveText>
  This long paragraph will wrap at the right column without overflow or duplication.
</ResponsiveText>
```

Accepts an optional `color` prop that is passed through to Ink's `<Text>`.

---

### `<Grid>` + `<GridItem>`

Divides the terminal width into equal columns and arranges children into rows. Wrap each cell's content in `<GridItem>`. Items flow left-to-right, top-to-bottom, wrapping automatically when a row is full.

```jsx
<Grid columns={3} gap={1}>
  <GridItem><Stats /></GridItem>
  <GridItem><Chart /></GridItem>
  <GridItem><Log /></GridItem>

  {/* spans all 3 columns */}
  <GridItem colSpan={3}><Footer /></GridItem>
</Grid>
```

**`<Grid>` props**

| Prop | Type | Default | Description |
|---|---|---|---|
| `columns` | `number` | required | Number of equal-width columns |
| `gap` | `number` | `0` | Space in characters between cells (applied both horizontally and vertically) |

**`<GridItem>` props**

| Prop | Type | Default | Description |
|---|---|---|---|
| `colSpan` | `number` | `1` | How many columns this cell spans |

---

### `<Banner>`

Renders multi-line ASCII/banner art inside an optional bordered box, aligned left, center, or right within its container.

```jsx
<Banner
  art={`
    ██╗  ██╗███████╗██╗     ██╗      ██████╗
    ██║  ██║██╔════╝██║     ██║     ██╔═══██╗
    ███████║█████╗  ██║     ██║     ██║   ██║
  `}
  align="center"
  color="cyan"
  borderStyle="round"
  borderColor="cyan"
/>
```

| Prop | Type | Default | Description |
|---|---|---|---|
| `art` | `string` | required | Multi-line ASCII art string. Leading/trailing blank lines are stripped automatically. |
| `align` | `'left' \| 'center' \| 'right'` | `'left'` | Horizontal alignment within the container |
| `color` | `string` | — | Art text color (any Ink color) |
| `borderStyle` | `string` | — | Ink border style: `'single'`, `'double'`, `'round'`, `'bold'`, `'classic'` |
| `borderColor` | `string` | — | Border color |
| `paddingX` | `number` | `1` | Horizontal padding inside the box |
| `paddingY` | `number` | `0` | Vertical padding inside the box |

---

### `<Select>`

Single-selection list. Arrow keys navigate, Enter confirms.

```jsx
<Select
  options={[
    { label: 'Apple',  value: 'apple'  },
    { label: 'Banana', value: 'banana' },
    { label: 'Cherry', value: 'cherry' },
  ]}
  onSelect={option => console.log(option)} // { label, value }
/>
```

| Prop | Type | Default | Description |
|---|---|---|---|
| `options` | `{ label, value }[]` | required | List of items to display |
| `onSelect` | `(option) => void` | — | Called with the chosen item when Enter is pressed |
| `initialIndex` | `number` | `0` | Index to highlight on first render |
| `isFocused` | `boolean` | `true` | Set to `false` to suspend keyboard handling |

Keys: `↑↓` navigate · `enter` select

---

### `<MultiSelect>`

Multi-selection list. Arrow keys navigate, Space toggles, Enter confirms.

```jsx
<MultiSelect
  options={[
    { label: 'Apple',  value: 'apple'  },
    { label: 'Banana', value: 'banana' },
    { label: 'Cherry', value: 'cherry' },
  ]}
  onSubmit={options => console.log(options)} // [{ label, value }, ...]
  initialSelected={['apple']}
/>
```

| Prop | Type | Default | Description |
|---|---|---|---|
| `options` | `{ label, value }[]` | required | List of items to display |
| `onSubmit` | `(options[]) => void` | — | Called with all selected items when Enter is pressed |
| `initialSelected` | `any[]` | `[]` | Array of `value`s to pre-select |
| `isFocused` | `boolean` | `true` | Set to `false` to suspend keyboard handling |

Keys: `↑↓` navigate · `space` toggle · `enter` confirm

---

### `useTerminalSize()`

Low-level hook that returns `{ columns, rows }` frozen at mount time. Normally you don't need this directly — use `useSize()` inside a `<ResponsiveLayout>` instead. Useful if you need terminal dimensions outside of a layout context.

```js
const { columns, rows } = useTerminalSize();
```

## How resize works

During a drag:
1. The layout stays frozen at the size it was when the app last mounted
2. If the window narrows below the content width, a native horizontal scrollbar appears (no reflow)
3. Ink's internal resize handler is patched to a no-op so it doesn't fight the freeze

When the drag stops (after `debounceMs`):
1. The current Ink instance is unmounted
2. The screen is cleared
3. A fresh instance mounts at the new stable terminal size

The Ink patch is tracked in `patches/ink+6.8.0.patch` and re-applied automatically via `postinstall` after every `npm install`.

## Requirements

- Node.js 18+
- Ink 6+
- React 18+
- A terminal with ANSI support (Windows Terminal, iTerm2, any modern Linux terminal)
