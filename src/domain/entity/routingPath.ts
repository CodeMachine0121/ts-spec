import { type namedParameter } from '../vo/namedParameter.js';
import { type pathSubstitution } from '../vo/pathSubstitution.js';

const placeholderPattern = /\{([^{}]*)\}/g;

/**
 * The path as written in the specification, including any `{name}` placeholders.
 *
 * Placeholders and supplied parameters must correspond exactly in both
 * directions. A placeholder without a value would send a request to a literal
 * `{userId}`, and a parameter matching nothing is nearly always a typo in one of
 * the two names — both are worth stopping for rather than guessing past.
 */
export class RoutingPath {
  constructor(readonly text: string) {}

  substitute(parameters: readonly namedParameter[]): pathSubstitution {
    const placeholderNames = [...this.text.matchAll(placeholderPattern)].map(
      (match) => match[1] ?? '',
    );

    const missingName = placeholderNames.find(
      (name) => !parameters.some((parameter) => parameter.name === name),
    );

    if (missingName !== undefined) {
      return {
        substituted: false,
        reason: `The path "${this.text}" has a placeholder "{${missingName}}" that was given no value.`,
      };
    }

    const unusedParameter = parameters.find(
      (parameter) => !placeholderNames.includes(parameter.name),
    );

    if (unusedParameter !== undefined) {
      return {
        substituted: false,
        reason: `The path parameter "${unusedParameter.name}" does not appear as a placeholder in "${this.text}".`,
      };
    }

    const path = this.text.replace(placeholderPattern, (_placeholder, name: string) => {
      const parameter = parameters.find((candidate) => candidate.name === name);
      return encodeURIComponent(parameter?.value ?? '');
    });

    return { substituted: true, path };
  }
}
