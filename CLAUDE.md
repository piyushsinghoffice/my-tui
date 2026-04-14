# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Run the TUI app
npm start
# or directly:
npx tsx app.jsx
```

No build step or test suite is configured.

## Architecture

This is a terminal UI (TUI) app built with [Ink](https://github.com/vadimdemedes/ink) (React for terminals) and Node.js ESM (`"type": "module"`).

### Responsive sizing pattern

The core pattern is a single source of truth for terminal dimensions, distributed via React context:

- **`useTerminalSize.js`** — custom hook that reads `stdout.columns`/`stdout.rows` from Ink and listens for `resize` events (debounced 80 ms). This is the only place that touches `stdout`.
- **`ResponsiveLayout.jsx`** — exports several composable primitives:
  - `ResponsiveLayout` — root provider; wraps the app in `TerminalSizeContext` and constrains the root `<Box>` to exactly `size.columns` wide.
  - `useSize()` — hook for any descendant to read `{ columns, rows }` without prop-drilling.
  - `Header` — truncates title at terminal width.
  - `TwoColumnLayout` — switches between side-by-side (≥ 80 cols) and stacked layouts automatically.
  - `ResponsiveText` — passes explicit `width` to Ink's `<Text wrap="wrap">` so word-wrap works correctly.
- **`app.jsx`** — entry point; composes the primitives into a demo app with a sidebar, main content area, and a footer that displays live terminal dimensions.

### Key constraint

Ink's `<Text wrap>` requires an explicit container width to word-wrap correctly — always pass `width={columns}` when rendering text that should wrap, rather than relying on implicit sizing.
