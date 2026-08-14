import { type jsonValue } from '../vo/jsonValue.js';
import { type requestBodyRow } from '../vo/requestBodyRow.js';

/**
 * The body a scenario sends, described as flat rows and assembled into the
 * nesting those rows imply.
 *
 * Rows arrive already read and typed, so assembly is total: everything that
 * could have been wrong about the table was reported while parsing.
 */
export class RequestBody {
  constructor(private readonly rows: readonly requestBodyRow[]) {}

  get hasContent(): boolean {
    return this.rows.length > 0;
  }

  assemble(): jsonValue {
    const firstRow = this.rows[0];

    if (firstRow === undefined) {
      return {};
    }

    const root = firstRow.fieldPath.newRootContainer();

    for (const row of this.rows) {
      row.fieldPath.assignInto(root, row.value);
    }

    return root;
  }
}
