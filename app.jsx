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
  }  ${"·".repeat(((i * 3) % 28) + 4)}`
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

function SizeDebug() {
  const { columns, rows } = useSize();
  return <Text dimColor>Terminal: {columns}×{rows}</Text>;
}

function App() {
  const { exit } = useApp();
  const { rows } = useSize();
  const [resetKey, setReset] = useState(0);
  const [selected, setSelected] = useState(null);
  const [submitted, setSubmitted] = useState(null);

  useInput((input, key) => {
    if (input === "q" || (key.ctrl && input === "c")) exit();
    if (input === "r") setReset(k => k + 1);
  });

  // Fixed chrome: header(3) + banner(8) + footer(3) + margins(2) = 16
  const scrollHeight = Math.max(4, rows - 16);

  return (
    <ResponsiveLayout>
      <Header title="@piyush333/ink-responsive — component demo" />

      {/* Banner */}
      <Banner
        art={ART}
        align="center"
        color="cyan"
        borderStyle="round"
        borderColor="cyan"
      />

      {/* Main content: left panel + right scroll */}
      <Box flexGrow={1} gap={1}>

        {/* Left column */}
        <Box flexDirection="column" gap={1} flexShrink={0}>

          {/* Select */}
          <Box flexDirection="column" borderStyle="round" borderColor="yellow" paddingX={1}>
            <Text bold color="yellow">Pick one</Text>
            <Box marginTop={1}>
              {selected
                ? <Text color="green">✔ {selected.label}</Text>
                : <Select key={resetKey} options={FRUITS} onSelect={setSelected} isFocused={!selected && submitted === null} />
              }
            </Box>
          </Box>

          {/* MultiSelect */}
          <Box flexDirection="column" borderStyle="round" borderColor="green" paddingX={1}>
            <Text bold color="green">Pick many</Text>
            <Box marginTop={1}>
              {submitted !== null
                ? submitted.map(o => <Text key={o.value} color="green">● {o.label}</Text>)
                : <MultiSelect key={resetKey} options={FRUITS} onSubmit={setSubmitted} isFocused={selected !== null} />
              }
            </Box>
          </Box>

        </Box>

        {/* Right column — ScrollView */}
        <Box flexDirection="column" flexGrow={1}>
          <Text bold color="#888888"> Logs <Text dimColor>↑↓ scroll</Text></Text>
          <ScrollView
            items={LOG_LINES}
            height={scrollHeight}
            borderStyle="round"
            borderColor="#444444"
          >
            {(line, i) => (
              <Text key={i} color={
                line.includes("ERROR") ? "red"     :
                line.includes("WARN")  ? "yellow"  :
                line.includes("DEBUG") ? "#888888" :
                "#cccccc"
              }>
                {line}
              </Text>
            )}
          </ScrollView>
        </Box>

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
