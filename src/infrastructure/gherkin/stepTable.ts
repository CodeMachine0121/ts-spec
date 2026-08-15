import { type Step } from '@cucumber/messages';
import { type tableReading } from './tableReading.js';
import { type tableRow } from './tableRow.js';

/**
 * Reads the two-column table under a step.
 *
 * The headings are fixed by the specification and checked here rather than
 * ignored, because a table headed `| key | value |` is a mistake the writer
 * wants told about — silently accepting it would make the heading meaningless.
 */
export class StepTable {
  read(step: Step, expectedHeadings: readonly [string, string]): tableReading {
    const table = step.dataTable;
    const writtenHeadings = `| ${expectedHeadings[0]} | ${expectedHeadings[1]} |`;

    if (table === undefined) {
      return {
        read: false,
        reason: `"${step.text.trim()}" needs a table headed ${writtenHeadings}.`,
      };
    }

    const headingRow = table.rows[0];

    if (headingRow === undefined) {
      return { read: false, reason: `The table is empty; it must be headed ${writtenHeadings}.` };
    }

    const headings = headingRow.cells.map((cell) => cell.value.trim().toLowerCase());

    if (headings[0] !== expectedHeadings[0] || headings[1] !== expectedHeadings[1]) {
      return {
        read: false,
        reason: `The table headings must be ${writtenHeadings}, not | ${headings.join(' | ')} |.`,
      };
    }

    const rows: tableRow[] = table.rows.slice(1).map((row) => ({
      left: row.cells[0]?.value ?? '',
      right: row.cells[1]?.value ?? '',
      lineNumber: row.location.line,
    }));

    return { read: true, rows };
  }
}
