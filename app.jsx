#!/usr/bin/env node
import React from 'react';
import { Box, Text, useInput, useApp } from 'ink';
import {
  ResponsiveLayout,
  Header,
  TwoColumnLayout,
  ResponsiveText,
  useSize,
  startTUI,
} from './index.js';

function SizeDebug() {
  const { columns, rows } = useSize();
  return (
    <Box>
      <Text dimColor>Terminal: {columns}×{rows}</Text>
    </Box>
  );
}

function Sidebar() {
  return (
    <Box flexDirection="column" borderStyle="round" borderColor="yellow" paddingX={1} flexGrow={1}>
      <Text bold color="yellow">Navigation</Text>
      <Text>› Dashboard</Text>
      <Text>  Reports</Text>
      <Text>  Settings</Text>
    </Box>
  );
}

function MainContent() {
  return (
    <Box flexDirection="column" borderStyle="round" borderColor="green" paddingX={1} flexGrow={1}>
      <Text bold color="green">Main Content</Text>
      <ResponsiveText>
        This text will word-wrap correctly at any terminal width because the
        ResponsiveText component knows exactly how wide its container is. No
        overflow, no duplication.
      </ResponsiveText>
    </Box>
  );
}

function App() {
  const { exit } = useApp();
  useInput((input, key) => {
    if (input === 'q' || (key.ctrl && input === 'c')) exit();
  });

  return (
    <ResponsiveLayout>
      <Header title="My Responsive Ink App" />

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
