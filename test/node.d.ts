// Tells TypeScript about the two parts of Node.js the tests use, so "npm run typecheck" can read the test file too.
// The full Node.js types are left out on purpose: they describe names that Figma's types also describe, such as console.

declare module "node:assert/strict" {
  type Assert = {
    ok(value: unknown, message?: string): asserts value;
    equal<T>(actual: unknown, expected: T, message?: string): asserts actual is T;
    notEqual(actual: unknown, expected: unknown, message?: string): void;
    deepEqual(actual: unknown, expected: unknown, message?: string): void;
    notDeepEqual(actual: unknown, expected: unknown, message?: string): void;
    match(text: string, pattern: RegExp, message?: string): void;
    throws(run: () => unknown, expected?: RegExp, message?: string): void;
    rejects(run: () => Promise<unknown>, expected?: RegExp, message?: string): Promise<void>;
    fail(message?: string): never;
  };
  const assert: Assert;
  export default assert;
}

declare module "node:fs" {
  export function readFileSync(path: string | URL, encoding: "utf8"): string;
}

interface ImportMeta { url: string }

declare class URL {
  constructor(path: string, base: string);
}

declare function structuredClone<T>(value: T): T;
