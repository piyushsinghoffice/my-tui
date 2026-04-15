#!/usr/bin/env node
import React, { useState } from "react";
import { Box, Text, useInput, useApp } from "ink";
import {
  ResponsiveLayout,
  Header,
  TwoColumnLayout,
  useSize,
  Select,
  MultiSelect,
  startTUI,
} from "./index.js";

const FRUITS = [
  { label: 'Apple',      value: 'apple'      },
  { label: 'Banana',     value: 'banana'     },
  { label: 'Cherry',     value: 'cherry'     },
  { label: 'Durian',     value: 'durian'     },
  { label: 'Elderberry', value: 'elderberry' },
];

function Sidebar() {
  const [selected, setSelected] = useState(null);

  return (
    <Box flexDirection="column" borderStyle="round" borderColor="yellow" paddingX={1} flexGrow={1}>
      <Text bold color="yellow">Pick one fruit</Text>
      <Box marginTop={1}>
        <Select
          options={FRUITS}
          onSelect={option => setSelected(option)}
        />
      </Box>
      {selected && (
        <Box marginTop={1}>
          <Text color="green">✔ {selected.label}</Text>
        </Box>
      )}
    </Box>
  );
}

function MainContent() {
  const [submitted, setSubmitted] = useState(null);

  return (
    <Box flexDirection="column" borderStyle="round" borderColor="green" paddingX={1} flexGrow={1}>
      <Text bold color="green">Pick multiple fruits</Text>
      <Box marginTop={1}>
        <MultiSelect
          options={FRUITS}
          onSubmit={options => setSubmitted(options)}
        />
      </Box>
      {submitted && (
        <Box marginTop={1} flexDirection="column">
          <Text color="green">✔ Selected:</Text>
          {submitted.map(o => (
            <Text key={o.value} color="green">  · {o.label}</Text>
          ))}
        </Box>
      )}
    </Box>
  );
}

function SizeDebug() {
  const { columns, rows } = useSize();
  return <Text dimColor>Terminal: {columns}×{rows}</Text>;
}

function App() {
  const { exit } = useApp();
  useInput((input, key) => {
    if (input === "q" || (key.ctrl && input === "c")) exit();
  });

  return (
    <ResponsiveLayout>
      <Header title="@piyush333/ink-responsive — Select demo" />

      <Box flexGrow={1} marginY={1}>
        <TwoColumnLayout
          left={<Sidebar />}
          right={<MainContent />}
        />
      </Box>

      <Box borderStyle="single" paddingX={1} justifyContent="space-between">
        <Text dimColor>Press Q to quit</Text>
        <SizeDebug />
      </Box>
    </ResponsiveLayout>
  );
}

startTUI(App);
