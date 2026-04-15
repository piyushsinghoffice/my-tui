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
  { label: "Apple", value: "apple" },
  { label: "Banana", value: "banana" },
  { label: "Cherry", value: "cherry" },
  { label: "Durian", value: "durian" },
  { label: "Elderberry", value: "elderberry" },
];

const LOG_LINES = Array.from(
  { length: 50 },
  (_, i) =>
    `[${String(i + 1).padStart(2, "0")}] ${
      ["INFO ", "WARN ", "ERROR", "DEBUG"][i % 4]
    }  ${"·".repeat(((i * 3) % 28) + 4)}`,
);

const CODE = `
  import { startTUI, ScrollView } from '@piyush333/ink-responsive';

  function App() {
    return (
      <ResponsiveLayout>
        <Text bold color="cyan">
          Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed non risus. Suspendisse
          lectus tortor, dignissim sit amet, adipiscing nec, ultricies sed, dolor. Cras elementum
          ultrices diam. Maecenas ligula massa, varius a, semper congue, euismod non, mi.
        </Text>
      </ResponsiveLayout>
    );
  }

  startTUI(App);
`;

// ─── Tabs ─────────────────────────────────────────────────────────────────────

const TABS = ["Scroll", "Select", "Code", "Banner"];

function SizeDebug() {
  const { columns, rows, viewport } = useSize();
  const page = viewport
    ? Math.floor(viewport.scrollTop / viewport.pageSize) + 1
    : 1;
  const pageCount = viewport
    ? Math.max(1, Math.ceil((viewport.maxScrollTop + rows) / viewport.pageSize))
    : 1;

  return (
    <Text dimColor>
      Terminal: {columns}×{rows} · Page {page}/{pageCount}
    </Text>
  );
}

function App() {
  const { exit } = useApp();
  const [tab, setTab] = useState(0);
  const [resetKey, setReset] = useState(0);

  useInput((input, key) => {
    if (input === "q" || (key.ctrl && input === "c")) exit();
    if (input === "r") setReset((k) => k + 1);
    if (key.tab || input === "l") setTab((t) => (t + 1) % TABS.length);
    if ((key.shift && key.tab) || input === "h")
      setTab((t) => (t - 1 + TABS.length) % TABS.length);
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
      <Box flexDirection="column" flexShrink={0} paddingX={1}>
        {tab === 0 && (
          <Box flexDirection="column">
            <Text bold color="cyan" dimColor>
              ↑ ↓ PgUp PgDn to scroll · 50 lines
            </Text>
          </Box>
        )}

        {tab === 1 && (
          <Grid columns={2} gap={2} key={resetKey}>
            <GridItem>
              <Box
                flexDirection="column"
                borderStyle="round"
                borderColor="yellow"
                paddingX={1}
                flexGrow={1}
              >
                <Text bold color="yellow">
                  Pick one
                </Text>
                <Box marginTop={1}>
                  <Select options={FRUITS} onSelect={() => {}} />
                </Box>
              </Box>
            </GridItem>
            <GridItem>
              <Box
                flexDirection="column"
                borderStyle="round"
                borderColor="green"
                paddingX={1}
                flexGrow={1}
              >
                <Text bold color="green">
                  Pick many
                </Text>
                <Box marginTop={1}>
                  <MultiSelect options={FRUITS} onSubmit={() => {}} />
                </Box>
              </Box>
            </GridItem>
          </Grid>
        )}

        {tab === 2 && <CodeBlock title="example.jsx" lang="jsx" code={CODE} />}

        {tab === 3 && (
          <Box>
            <Banner
              art={ART}
              align="left"
              color="cyan"
              borderStyle="round"
              borderColor="cyan"
            />
            <Banner
              art={ART}
              align="center"
              color="yellow"
              borderStyle="round"
              borderColor="yellow"
            />
            <Banner
              art={ART}
              align="right"
              color="magenta"
              borderStyle="round"
              borderColor="magenta"
            />
          </Box>
        )}
      </Box>

      {/* Footer */}
      <Box borderStyle="single" paddingX={1} justifyContent="space-between">
        <Text dimColor>
          Q quit · R reset · ↑↓ PgUp PgDn Home End move screen
        </Text>
        <SizeDebug />
      </Box>
    </ResponsiveLayout>
  );
}

startTUI(App);
