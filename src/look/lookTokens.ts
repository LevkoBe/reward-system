import { FullSetCollection, token } from "@levkobe/c7one-dev";

export const lookTokens = [
  token("category-tint", "number", "8", { range: { min: 0, max: 40, step: 1 } }),
  token("value-shade", "number", "30", { range: { min: 0, max: 80, step: 1 } }),
  token("value-range", "number", "999", { range: { min: 50, max: 5000, step: 50 } }),
];

export class LookCollection extends FullSetCollection<"--category-tint" | "--value-shade"> {
  readonly name = "look";
  readonly tokenNames = ["--category-tint", "--value-shade"] as const;
  readonly presetByName = {
    off: { "--category-tint": "0", "--value-shade": "0" },
    subtle: { "--category-tint": "8", "--value-shade": "30" },
    vivid: { "--category-tint": "18", "--value-shade": "55" },
  };
}
