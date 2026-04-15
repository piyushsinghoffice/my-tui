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
  { label: "Apple", value: "apple" },
  { label: "Banana", value: "banana" },
  { label: "Cherry", value: "cherry" },
  { label: "Durian", value: "durian" },
  { label: "Elderberry", value: "elderberry" },
];

function Sidebar() {
  const [selected, setSelected] = useState(null);

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor="yellow"
      paddingX={1}
      flexGrow={1}
    >
      <Text bold color="yellow">
        Pick one fruit
      </Text>
      <Box marginTop={1}>
        <Select options={FRUITS} onSelect={(option) => setSelected(option)} />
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
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor="green"
      paddingX={1}
      flexGrow={1}
    >
      <Text bold color="green">
        Pick multiple fruits
      </Text>
      <Box marginTop={1} flexDirection="column">
        {submitted === null ? (
          <MultiSelect options={FRUITS} onSubmit={setSubmitted} />
        ) : submitted.length === 0 ? (
          <>
            <Text dimColor>Nothing selected.</Text>
            <Box marginTop={1}>
              <Text dimColor>Press R to try again</Text>
            </Box>
          </>
        ) : (
          <>
            <Text color="green">✔ Selected:</Text>
            {submitted.map((o) => (
              <Text key={o.value} color="green">
                {" "}
                · {o.label}
              </Text>
            ))}
            <Box marginTop={1}>
              <Text dimColor>Press R to try again</Text>
            </Box>
          </>
        )}
      </Box>
    </Box>
  );
}

function SizeDebug() {
  const { columns, rows } = useSize();
  return (
    <Text dimColor>
      Terminal: {columns}×{rows}
    </Text>
  );
}

function App() {
  const { exit } = useApp();
  const [resetKey, setResetKey] = useState(0);
  useInput((input, key) => {
    if (input === "q" || (key.ctrl && input === "c")) exit();
    if (input === "r") setResetKey((k) => k + 1);
  });

  return (
    <ResponsiveLayout>
      <Header title="@piyush333/ink-responsive — component demo" />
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

      <Box flexGrow={1} marginY={1} flexDirection="column">
        {/* Grid demo: 3 equal columns, row 2 spans all 3 */}
        <Grid columns={3} gap={1}>
          <GridItem><Sidebar key={resetKey} /></GridItem>
          <GridItem><MainContent key={resetKey} /></GridItem>
          <GridItem>
            <Box flexDirection="column" borderStyle="round" borderColor="cyan" paddingX={1} flexGrow={1}>
              <Text bold color="cyan">Info</Text>
              <Text dimColor>colSpan demo below ↓</Text>
            </Box>
          </GridItem>
          <GridItem colSpan={3}>
            <Box borderStyle="single" borderColor="white" paddingX={1} width="100%">
              <Text dimColor>This cell spans all 3 columns  ·  colSpan=3</Text>
            </Box>
          </GridItem>
        </Grid>
      </Box>

      <Box marginBottom={1} gap={1}>
        <CodeBlock
          title="example.js"
          lang="javascript"
          code={`
            import { startTUI, ResponsiveLayout, CodeBlock } from '@piyush333/ink-responsive';

            function App() {
              return (
                <ResponsiveLayout>
                  <CodeBlock title="hello.js" lang="javascript" code={src} />
                </ResponsiveLayout>
              );
            }

            startTUI(App);
          `}
        />
        <Box flexDirection="column" borderStyle="round" borderColor="#444444" paddingX={1}>
          <Text bold color="#888888">ScrollView demo  <Text dimColor>↑↓ to scroll</Text></Text>
          <ScrollView
            items={Array.from({ length: 30 }, (_, i) => `Log line ${i + 1}: ${'·'.repeat(i % 20)}`)}
            height={8}
            borderStyle="single"
            borderColor="#444444"
          >
            {(item, i) => (
              <Text key={i} color={i % 2 === 0 ? '#cccccc' : '#888888'}>{item}</Text>
            )}
          </ScrollView>
        </Box>
      </Box>

      <Box borderStyle="single" paddingX={1} justifyContent="space-between">
        <Text dimColor>Q quit · R reset</Text>
        <SizeDebug />
      </Box>
    </ResponsiveLayout>
  );
}

startTUI(App);
