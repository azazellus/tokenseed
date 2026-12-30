// Input validation (foundations-spec.md section 5.1 and section 6.1 check names).
// Palette names are not inputs: they are chosen in naming.ts (section 1.1.8).

import { isValidHex } from "./color.ts";

export type Problem = { check: string; message: string };

export function validateHex(hex: string): Problem[] {
  return isValidHex(hex) ? [] : [{ check: "invalid_hex", message: `"${hex}" is not a #RRGGBB value.` }];
}

// What is wrong with the i-th name of a list: it is empty, has characters that are not allowed, is a name the spec keeps
// for itself, or is used earlier in the list. rule: the entry of the list in tokens.json (inputs).
export type NameProblem = "empty" | "characters" | "reserved" | "used";
export function nameProblem(names: string[], i: number, rule: { namePattern: string; reservedNames?: string[] }): NameProblem | null {
  const name = names[i];
  if (!name) return "empty";
  if (!new RegExp(rule.namePattern).test(name)) return "characters";
  if (rule.reservedNames?.includes(name)) return "reserved";
  return names.indexOf(name) === i ? null : "used";
}
