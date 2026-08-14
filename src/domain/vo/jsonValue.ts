/**
 * Any value that can appear in parsed JSON.
 *
 * This union exists because `any` and `unknown` are both forbidden: every module
 * that touches a request or response body is typed through it, so a missing
 * field or an unexpected shape is a compile-time concern rather than a crash.
 */
export type jsonValue = string | number | boolean | null | jsonArray | jsonObject;

export type jsonArray = readonly jsonValue[];

export type jsonObject = { readonly [key: string]: jsonValue };
