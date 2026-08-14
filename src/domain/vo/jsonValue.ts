/**
 * Any value that can appear in parsed JSON.
 *
 * This union exists because `any` and `unknown` are both forbidden: every module
 * that touches a request or response body is typed through it, so a missing
 * field or an unexpected shape is a compile-time concern rather than a crash.
 *
 * The containers are mutable for two reasons: `Array.isArray` does not narrow a
 * `readonly` array, and assembling a request body needs to build them up.
 */
export type jsonValue = string | number | boolean | null | jsonArray | jsonObject;

export type jsonArray = jsonValue[];

export type jsonObject = { [key: string]: jsonValue };
