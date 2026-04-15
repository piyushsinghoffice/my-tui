import React from 'react';
import { Box } from 'ink';
import { useSize } from './ResponsiveLayout.jsx';

/**
 * Divides the terminal width into equal columns and arranges children
 * into rows, with an optional gap between cells.
 *
 * Direct children are placed left-to-right, top-to-bottom, one per cell.
 * Use GridItem to span multiple columns or rows.
 *
 * @param {number}              columns   - Number of equal-width columns.
 * @param {number}             [gap=0]    - Space (in characters) between cells.
 * @param {React.ReactNode}     children  - GridItem elements.
 *
 * @example
 * <Grid columns={3} gap={1}>
 *   <GridItem><Stats /></GridItem>
 *   <GridItem colSpan={2}><Chart /></GridItem>
 *   <GridItem colSpan={3}><Footer /></GridItem>
 * </Grid>
 */
export function Grid({ columns, gap = 0, children }) {
  const { columns: terminalWidth } = useSize();

  // Total gap space in a row: (columns - 1) gaps
  const totalGap  = gap * (columns - 1);
  const cellWidth = Math.floor((terminalWidth - totalGap) / columns);

  // Collect children into a flat array, resolving colSpan/rowSpan
  const items = React.Children.toArray(children);

  // Build rows: pack items left-to-right, wrapping when the row is full
  const rows = [];
  let currentRow = [];
  let currentRowCols = 0;

  for (const item of items) {
    const colSpan = item.props?.colSpan ?? 1;

    // If this item doesn't fit on the current row, start a new one
    if (currentRowCols + colSpan > columns) {
      rows.push(currentRow);
      currentRow = [];
      currentRowCols = 0;
    }

    currentRow.push({ item, colSpan });
    currentRowCols += colSpan;

    // If the row is exactly full, flush it
    if (currentRowCols === columns) {
      rows.push(currentRow);
      currentRow = [];
      currentRowCols = 0;
    }
  }

  // Flush any remaining partial row
  if (currentRow.length > 0) rows.push(currentRow);

  return (
    <Box flexDirection="column" width={terminalWidth}>
      {rows.map((row, rowIndex) => (
        <Box
          key={rowIndex}
          flexDirection="row"
          marginTop={rowIndex > 0 ? gap : 0}
        >
          {row.map(({ item, colSpan }, colIndex) => {
            const width = cellWidth * colSpan + gap * (colSpan - 1);
            return (
              <Box
                key={colIndex}
                width={width}
                flexShrink={0}
                marginLeft={colIndex > 0 ? gap : 0}
              >
                {item}
              </Box>
            );
          })}
        </Box>
      ))}
    </Box>
  );
}

/**
 * A single cell inside a Grid. Wrap your content in this.
 *
 * @param {number}           [colSpan=1]  - How many columns this cell spans.
 * @param {React.ReactNode}   children    - Cell content.
 *
 * @example
 * <GridItem colSpan={2}><MyWidget /></GridItem>
 */
export function GridItem({ children, colSpan: _colSpan = 1 }) {
  // colSpan is read by Grid above; here we just render the children
  // inside a full-size box so the content can use flexGrow freely.
  return (
    <Box flexDirection="column" flexGrow={1}>
      {children}
    </Box>
  );
}
