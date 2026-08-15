/**
 * Names the built-in sentence a written step was probably reaching for.
 *
 * Similarity is counted in shared words, which is enough to tell "I call GET
 * /users" from "the status code should be 200" and cheap enough to run on every
 * step that failed to match. A step that resembles nothing gets no suggestion
 * rather than a misleading one.
 */
export class SentenceSuggester {
  suggest(text: string, forms: readonly string[]): string | null {
    const writtenWords = new Set(
      text
        .toLowerCase()
        .split(/\s+/)
        .filter((word) => word !== ''),
    );

    const scored = forms
      .map((form) => ({
        form,
        sharedWordCount: form
          .toLowerCase()
          .split(/\s+/)
          .filter((word) => writtenWords.has(word)).length,
      }))
      .sort((left, right) => right.sharedWordCount - left.sharedWordCount);

    const best = scored[0];

    return best === undefined || best.sharedWordCount < 2 ? null : best.form;
  }
}
