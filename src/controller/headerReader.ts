import { type namedParameter } from '../domain/vo/namedParameter.js';

/**
 * Reads a `--header "Name: value"` option.
 *
 * Splitting at the first colon only, so a value may contain colons of its own —
 * which a bearer token or a URL routinely does.
 */
export class HeaderReader {
  read(text: string): namedParameter | null {
    const separatorPosition = text.indexOf(':');

    if (separatorPosition <= 0) {
      return null;
    }

    const name = text.slice(0, separatorPosition).trim();
    const value = text.slice(separatorPosition + 1).trim();

    return name === '' ? null : { name, value };
  }
}
