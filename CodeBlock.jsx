import React, { useState, useEffect } from 'react';
import { Box, Text } from 'ink';
import { createHighlighter } from 'shiki';
import { useInvalidateLayout } from './ResponsiveLayout.jsx';

// ─── Singleton highlighter ────────────────────────────────────────────────────
// Creating a Shiki highlighter loads TextMate grammars — expensive.
// We create one instance and reuse it across every CodeBlock.

const DEFAULT_LANGS = [
  'javascript', 'typescript', 'jsx', 'tsx',
  'json', 'bash', 'sh', 'css', 'html', 'python',
  'markdown', 'yaml', 'sql',
];

const DEFAULT_THEMES = ['github-dark', 'github-light'];

let _hl = null;
let _promise = null;

function getHighlighter() {
  if (_hl) return Promise.resolve(_hl);
  if (!_promise) {
    _promise = createHighlighter({
      themes: DEFAULT_THEMES,
      langs:  DEFAULT_LANGS,
    }).then(hl => { _hl = hl; return hl; });
  }
  return _promise;
}

// ─── CodeBlock ────────────────────────────────────────────────────────────────

/**
 * Syntax-highlighted code block powered by Shiki.
 * Tokens are rendered as Ink <Text color="#hex"> spans — no HTML, no ANSI
 * escape strings, just native Ink coloring.
 *
 * @param {string}  code                     - Source code to display.
 * @param {string} [lang='javascript']       - Language for syntax highlighting.
 * @param {string} [theme='github-dark']     - Shiki theme name.
 * @param {boolean}[showLineNumbers=true]    - Show line numbers.
 * @param {string} [title]                   - Optional filename shown in the title bar.
 * @param {string} [borderStyle='round']     - Ink border style.
 * @param {string} [borderColor='#444444']   - Border color.
 *
 * @example
 * <CodeBlock
 *   title="index.js"
 *   lang="javascript"
 *   code={`
 *     const greet = name => \`Hello, \${name}!\`;
 *     console.log(greet('world'));
 *   `}
 * />
 */
export function CodeBlock({
  code,
  lang         = 'javascript',
  theme        = 'github-dark',
  showLineNumbers = true,
  title,
  borderStyle  = 'round',
  borderColor  = '#444444',
}) {
  const [lines, setLines]   = useState(null);
  const [error, setError]   = useState(null);
  const invalidateLayout = useInvalidateLayout();

  // Strip common leading indentation so template-literal code looks clean
  const normalised = (() => {
    const raw = code.split('\n');
    // Remove leading/trailing blank lines
    const trimmed = raw
      .slice(raw.findIndex(l => l.trim() !== ''))
      .reverse()
      .slice(([...raw].reverse()).findIndex(l => l.trim() !== ''))
      .reverse();
    // Strip common leading whitespace
    const indent = Math.min(
      ...trimmed.filter(l => l.trim()).map(l => l.match(/^(\s*)/)[1].length),
    );
    return trimmed.map(l => l.slice(indent)).join('\n');
  })();

  useEffect(() => {
    let cancelled = false;
    getHighlighter()
      .then(hl => {
        if (cancelled) return;
        try {
          const result = hl.codeToTokens(normalised, { lang, theme });
          setLines(result.tokens);
        } catch (e) {
          if (!cancelled) setError(e.message);
        }
      })
      .catch(e => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [normalised, lang, theme]);

  useEffect(() => {
    invalidateLayout();
  }, [invalidateLayout, lines, error, title, showLineNumbers]);

  if (error) {
    return (
      <Box borderStyle={borderStyle} borderColor="red" paddingX={1}>
        <Text color="red">Highlight error: {error}</Text>
      </Box>
    );
  }

  const lineNumWidth = lines ? String(lines.length).length : 0;

  return (
    <Box flexDirection="column" borderStyle={borderStyle} borderColor={borderColor}>

      {/* Optional title bar */}
      {title && (
        <Box paddingX={1} borderStyle="single" borderTop={false} borderLeft={false} borderRight={false} borderColor={borderColor}>
          <Text color="#888888">{title}</Text>
        </Box>
      )}

      {/* Code area */}
      <Box flexDirection="column" paddingX={1} paddingY={0}>
        {!lines ? (
          <Text dimColor>Loading…</Text>
        ) : (
          lines.map((lineTokens, lineIndex) => (
            <Box key={lineIndex}>
              {showLineNumbers && (
                <Text color="#555555">
                  {String(lineIndex + 1).padStart(lineNumWidth)} │{' '}
                </Text>
              )}
              {lineTokens.length === 0
                ? <Text> </Text>
                : lineTokens.map((token, i) => (
                    <Text key={i} color={token.color}>
                      {token.content}
                    </Text>
                  ))
              }
            </Box>
          ))
        )}
      </Box>

    </Box>
  );
}
