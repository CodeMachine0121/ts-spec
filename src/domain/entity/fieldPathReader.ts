import { type IFieldPathSegment } from '../interface/iFieldPathSegment.js';
import { type fieldPathReading } from '../vo/fieldPathReading.js';
import { ArrayIndexSegment } from './arrayIndexSegment.js';
import { ObjectKeySegment } from './objectKeySegment.js';

const wholeNumberPattern = /^\d+$/;
const separatorCharacter = '.';
const indexOpeningCharacter = '[';
const indexClosingCharacter = ']';

/**
 * Reads written path text into the steps it denotes.
 *
 * A key runs until the next `.` or `[`, which is why a key containing either
 * character cannot be expressed — `a.b` always means nesting. That limitation is
 * in the specification; everything else the text could get wrong is reported
 * with the offending path quoted back.
 */
export class FieldPathReader {
  read(text: string): fieldPathReading {
    const pathText = text.trim();

    if (pathText === '') {
      return { readable: true, segments: [] };
    }

    const segments: IFieldPathSegment[] = [];
    let position = 0;
    let afterCompleteStep = false;

    while (position < pathText.length) {
      const character = pathText[position];

      if (character === indexOpeningCharacter) {
        const closingPosition = pathText.indexOf(indexClosingCharacter, position);

        if (closingPosition === -1) {
          return { readable: false, reason: `The path "${pathText}" has an unclosed index.` };
        }

        const indexText = pathText.slice(position + 1, closingPosition);

        if (!wholeNumberPattern.test(indexText)) {
          return {
            readable: false,
            reason: `The path "${pathText}" uses "${indexText}" as an array index; an index must be a whole number of zero or more.`,
          };
        }

        segments.push(new ArrayIndexSegment(Number(indexText)));
        position = closingPosition + 1;
        afterCompleteStep = true;
        continue;
      }

      if (character === separatorCharacter) {
        if (!afterCompleteStep) {
          return { readable: false, reason: `The path "${pathText}" has an empty name.` };
        }

        position += 1;
        afterCompleteStep = false;
        continue;
      }

      if (afterCompleteStep) {
        return {
          readable: false,
          reason: `The path "${pathText}" is missing a "." before "${pathText.slice(position)}".`,
        };
      }

      let keyEnd = position;

      while (
        keyEnd < pathText.length &&
        pathText[keyEnd] !== separatorCharacter &&
        pathText[keyEnd] !== indexOpeningCharacter &&
        pathText[keyEnd] !== indexClosingCharacter
      ) {
        keyEnd += 1;
      }

      if (keyEnd === position) {
        return { readable: false, reason: `The path "${pathText}" has an empty name.` };
      }

      segments.push(new ObjectKeySegment(pathText.slice(position, keyEnd)));
      position = keyEnd;
      afterCompleteStep = true;
    }

    if (!afterCompleteStep) {
      return { readable: false, reason: `The path "${pathText}" has an empty name.` };
    }

    return { readable: true, segments };
  }
}
