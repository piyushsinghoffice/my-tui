#!/usr/bin/env node
import React, { useMemo, useState } from "react";
import {
  Box,
  Text,
  useInput,
  useApp,
  useFocus,
  useStdin,
} from "ink";
import {
  ResponsiveLayout,
  Header,
  useSize,
  useMouse,
  Select,
  MultiSelect,
  Banner,
  Grid,
  GridItem,
  CodeBlock,
  ScrollView,
  startTUI,
  useScrollDebug,
} from "./index.js";

// ─── Data ─────────────────────────────────────────────

const FRUITS = [
  { label: "Apple", value: "apple" },
  { label: "Banana", value: "banana" },
  { label: "Cherry", value: "cherry" },
  { label: "Durian", value: "durian" },
  { label: "Elderberry", value: "elderberry" },
];

const LOG_LINES = Array.from(
  { length: 50 },
  (_, i) =>
    `[${String(i + 1).padStart(2, "0")}] INFO  ${"·".repeat(
      ((i * 3) % 28) + 4,
    )}`,
);

const CODE = `function App() { return <Text>Hello</Text>; }`;
const VIEWPORT_MODE = "inline";
// process.env.TUI_VIEWPORT_MODE === "inline" ? "inline" : "alternate";
const MANAGE_TERMINAL = process.env.TUI_MANAGE_TERMINAL !== "0";

const ART = `
 ██████╗ ███████╗███╗   ███╗ ██████╗
 ██╔══██╗██╔════╝████╗ ████║██╔═══██╗
 ██║  ██║█████╗  ██╔████╔██║██║   ██║
 ██║  ██║██╔══╝  ██║╚██╔╝██║██║   ██║
 ██████╔╝███████╗██║ ╚═╝ ██║╚██████╔╝
 ╚═════╝ ╚══════╝╚═╝     ╚═╝ ╚═════╝
`;

// ─── Focusable Wrapper ─────────────────────────────────

function FocusableBox({ id, title, color, autoFocus = false, children }) {
  const { isFocused } = useFocus({ id, autoFocus });

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={isFocused ? "cyan" : color}
      paddingX={1}
    >
      <Text bold color={color}>
        {title} {isFocused ? "(active)" : ""}
      </Text>

      {children(isFocused)}
    </Box>
  );
}

// ─── Footer Debug ─────────────────────────────────────

function SizeDebug() {
  const { columns, rows } = useSize();
  return (
    <Text dimColor>
      {columns}×{rows}
    </Text>
  );
}

// ─── App ─────────────────────────────────────────────

function MouseDebug() {
  const [lastEvent, setLastEvent] = useState("no mouse events yet");

  useMouse((event) => {
    setLastEvent(
      `${event.name} row=${event.row} col=${event.col} button=${event.button} ctrl=${event.ctrl} shift=${event.shift} meta=${event.meta}`,
    );
  });

  return <Text dimColor>Mouse: {lastEvent}</Text>;
}

function ScrollDebug() {
  const msg = useScrollDebug();
  return <Text dimColor>Scroll: {msg}</Text>;
}

function RawInputDebug() {
  const { stdin } = useStdin();
  const [lastChunk, setLastChunk] = useState("no stdin data yet");

  React.useEffect(() => {
    const handleData = (chunk) => {
      const asString =
        typeof chunk === "string" ? chunk : chunk.toString("utf8");
      setLastChunk(JSON.stringify(asString));
    };

    stdin.on("data", handleData);
    return () => {
      stdin.removeListener("data", handleData);
    };
  }, [stdin]);

  return <Text dimColor>Raw: {lastChunk}</Text>;
}

function App({ viewportMode = VIEWPORT_MODE }) {
  const { exit } = useApp();
  const { rows } = useSize();
  const [selectedFruit, setSelectedFruit] = useState(null);
  const [selectedFruits, setSelectedFruits] = useState([]);
  const logHeight = useMemo(() => Math.max(6, Math.min(12, rows - 18)), [rows]);

  useInput((input, key) => {
    if (input === "q" || (key.ctrl && input === "c")) {
      exit();
    }
    // Tab/Shift+Tab are handled internally by Ink's App component.
    // Calling focusManager here would double-advance focus on every Tab press.
  });

  return (
    <ResponsiveLayout viewportMode={viewportMode}>
      <Header title="Focus-based TUI (Ink correct)" />

      <Box flexDirection="column" paddingX={0} gap={1}>
        {/* ─── Grid ───────────────────────────── */}
        <Grid columns={2} gap={1}>
          <GridItem>
            <FocusableBox
              id="select"
              title="Pick one"
              color="yellow"
              autoFocus={true}
            >
              {(isFocused) => (
                <Box flexDirection="column">
                  <Select
                    options={FRUITS}
                    isFocused={isFocused}
                    onSelect={setSelectedFruit}
                  />
                  <Box marginTop={1}>
                    <Text dimColor>
                      {selectedFruit
                        ? `Selected: ${selectedFruit.label}`
                        : "Ctrl+N/P move, Ctrl+S selects"}
                    </Text>
                  </Box>
                </Box>
              )}
            </FocusableBox>
          </GridItem>

          <GridItem>
            <FocusableBox id="multi" title="Pick many" color="green">
              {(isFocused) => (
                <Box flexDirection="column">
                  <MultiSelect
                    options={FRUITS}
                    isFocused={isFocused}
                    onSubmit={setSelectedFruits}
                  />
                  <Box marginTop={1}>
                    <Text dimColor>
                      {selectedFruits.length > 0
                        ? `Submitted: ${selectedFruits.map((item) => item.label).join(", ")}`
                        : "Ctrl+N/P move, Ctrl+T toggles, Ctrl+S submits"}
                    </Text>
                  </Box>
                </Box>
              )}
            </FocusableBox>
          </GridItem>
        </Grid>

        {/* ─── ScrollView ─────────────────────── */}
        <FocusableBox id="scroll" title="Logs" color="blue">
          {(isFocused) => (
            <ScrollView
              items={LOG_LINES}
              height={logHeight}
              isFocused={isFocused}
              borderStyle="round"
              borderColor={isFocused ? "cyan" : "blue"}
            >
              {(line, i) => <Text key={i}>{line}</Text>}
            </ScrollView>
          )}
        </FocusableBox>

        {/* ─── Code ─────────────────────────── */}
        <FocusableBox id="code" title="Code" color="magenta">
          {() => <CodeBlock title="example.jsx" lang="jsx" code={CODE} />}
        </FocusableBox>

        {/* ─── Banner ───────────────────────── */}
        <FocusableBox id="banner" title="Banner" color="cyan">
          {() => (
            <Banner
              art={ART}
              align="right"
              color="cyan"
              borderStyle="round"
              borderColor="cyan"
            />
          )}
        </FocusableBox>
      </Box>

      {/* ─── Footer ───────────────────────────── */}
      <Box borderStyle="single" paddingX={1} flexDirection="column">
        <Text dimColor>
          Tab switch · Ctrl+N/P/S/T interact inside active box · Q quit
        </Text>
        <Text dimColor>Viewport: {viewportMode}</Text>
        <Text dimColor>
          Terminal wrapper: {MANAGE_TERMINAL ? "custom" : "plain Ink"}
        </Text>
        <SizeDebug />
        <MouseDebug />
        <ScrollDebug />
        <RawInputDebug />
      </Box>
    </ResponsiveLayout>
  );
}

startTUI(App, {
  viewportMode: VIEWPORT_MODE,
  manageTerminal: MANAGE_TERMINAL,
});
