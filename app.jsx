#!/usr/bin/env node
import React, { useState } from "react";
import { Box, Text, useInput, useApp } from "ink";
import {
  ResponsiveLayout,
  Header,
  useSize,
  Select,
  MultiSelect,
  Banner,
  Grid,
  GridItem,
  CodeBlock,
  ScrollView,
  startTUI,
} from "./index.js";

const ART = `
 ██████╗ ███████╗███╗   ███╗ ██████╗
 ██╔══██╗██╔════╝████╗ ████║██╔═══██╗
 ██║  ██║█████╗  ██╔████╔██║██║   ██║
 ██║  ██║██╔══╝  ██║╚██╔╝██║██║   ██║
 ██████╔╝███████╗██║ ╚═╝ ██║╚██████╔╝
 ╚═════╝ ╚══════╝╚═╝     ╚═╝ ╚═════╝
`;

const FRUITS = [
  { label: "Apple",      value: "apple"      },
  { label: "Banana",     value: "banana"     },
  { label: "Cherry",     value: "cherry"     },
  { label: "Durian",     value: "durian"     },
  { label: "Elderberry", value: "elderberry" },
];

const LOG_LINES = Array.from({ length: 50 }, (_, i) =>
  `[${String(i + 1).padStart(2, "0")}] ${
    ["INFO ", "WARN ", "ERROR", "DEBUG"][i % 4]
  }  ${"·".repeat((i * 3) % 28 + 4)}`
);

const CODE = `
  import { startTUI, ScrollView } from '@piyush333/ink-responsive';

  function App() {
    return (
      <ResponsiveLayout>
        <ScrollView items={logs} height={10}>
          {(line, i) => <Text key={i}>{line}</Text>}
        </ScrollView>
      </ResponsiveLayout>
    );
  }

  startTUI(App);
`;

// ─── Tabs ─────────────────────────────────────────────────────────────────────

const TABS = ["Scroll", "Select", "Code", "Banner"];

function SizeDebug() {
  const { columns, rows } = useSize();
  return <Text dimColor>Terminal: {columns}×{rows}</Text>;
}

function App() {
  const { exit } = useApp();
  const { rows } = useSize();
  const [tab, setTab]       = useState(0);
  const [resetKey, setReset] = useState(0);

  // Header=3  TabBar=1  Footer=3  margin=2  → remaining for content
  const contentHeight = Math.max(4, rows - 9);

  useInput((input, key) => {
    if (input === "q" || (key.ctrl && input === "c")) exit();
    if (input === "r") setReset(k => k + 1);
    if (key.tab || input === "l") setTab(t => (t + 1) % TABS.length);
    if (key.shift && key.tab || input === "h") setTab(t => (t - 1 + TABS.length) % TABS.length);
  });

  return (
    <ResponsiveLayout>
      <Header title="@piyush333/ink-responsive — component demo" />

      {/* Tab bar */}
      <Box paddingX={1} marginBottom={1}>
        {TABS.map((name, i) => (
          <Box key={name} marginRight={2}>
            <Text bold={i === tab} color={i === tab ? "cyan" : undefined}>
              {i === tab ? `› ${name}` : `  ${name}`}
            </Text>
          </Box>
        ))}
        <Box flexGrow={1} />
        <Text dimColor>Tab / h l to switch</Text>
      </Box>

      {/* Content area — fills available rows */}
      <Box flexDirection="column" flexGrow={1} paddingX={1}>

        {tab === 0 && (
          <Box flexDirection="column">
            <Text bold color="cyan" dimColor>↑ ↓ PgUp PgDn to scroll · 50 lines</Text>
            <ScrollView
              items={LOG_LINES}
              height={contentHeight}
              borderStyle="round"
              borderColor="#444444"
            >
              {(line, i) => (
                <Text key={i} color={
                  line.includes("ERROR") ? "red"    :
                  line.includes("WARN")  ? "yellow" :
                  line.includes("DEBUG") ? "#888888":
                  "#cccccc"
                }>
                  {line}
                </Text>
              )}
            </ScrollView>
          </Box>
        )}

        {tab === 1 && (
          <Grid columns={2} gap={1} key={resetKey}>
            <GridItem>
              <Box flexDirection="column" borderStyle="round" borderColor="yellow" paddingX={1} flexGrow={1}>
                <Text bold color="yellow">Pick one</Text>
                <Box marginTop={1}>
                  <Select options={FRUITS} onSelect={() => {}} />
                </Box>
              </Box>
            </GridItem>
            <GridItem>
              <Box flexDirection="column" borderStyle="round" borderColor="green" paddingX={1} flexGrow={1}>
                <Text bold color="green">Pick many</Text>
                <Box marginTop={1}>
                  <MultiSelect options={FRUITS} onSubmit={() => {}} />
                </Box>
              </Box>
            </GridItem>
          </Grid>
        )}

        {tab === 2 && (
          <CodeBlock title="example.jsx" lang="jsx" code={CODE} />
        )}

        {tab === 3 && (
          <Box>
            <Banner art={ART} align="left"   color="cyan"    borderStyle="round" borderColor="cyan"    />
            <Banner art={ART} align="center" color="yellow"  borderStyle="round" borderColor="yellow"  />
            <Banner art={ART} align="right"  color="magenta" borderStyle="round" borderColor="magenta" />
          </Box>
        )}

      </Box>

      {/* Footer */}
      <Box borderStyle="single" paddingX={1} justifyContent="space-between">
        <Text dimColor>Q quit · R reset</Text>
        <SizeDebug />
      </Box>
    </ResponsiveLayout>
  );
}

startTUI(App);
