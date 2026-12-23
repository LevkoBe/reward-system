import { FullSetCollection, TokenDefinitions } from "@levkobe/c7one-dev";
import { lookTokens } from "./lookTokens";

const lookDefinitions = new TokenDefinitions(lookTokens);

export class LookCollection extends FullSetCollection {
  readonly name = "look";
  readonly tokenNames = lookDefinitions.cssNames;
  readonly presetByName = { default: lookDefinitions.defaults };
}
