import { type CallSentence } from './callSentence.js';
import { type PathParameterSentence } from './pathParameterSentence.js';
import { type QueryParameterSentence } from './queryParameterSentence.js';
import { type RequestBodySentence } from './requestBodySentence.js';
import { type ResponseFieldSentence } from './responseFieldSentence.js';
import { type StatusCodeSentence } from './statusCodeSentence.js';

/**
 * The whole vocabulary of this tool, as the set of sentences that can be
 * written. A new sentence is a new class in this union — never another branch
 * inside the translator.
 */
export type stepSentence =
  | CallSentence
  | RequestBodySentence
  | QueryParameterSentence
  | PathParameterSentence
  | StatusCodeSentence
  | ResponseFieldSentence;
