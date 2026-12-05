# Step 06 — Stone theme and engraved preset

**Repo:** `c7one-dev` · **Stage:** v1 · **Depends on:** nothing · **Lab id:** existing `settings` and `gallery`

## Goal

The reward system's look, stone and gold, shipped as a library theme and preset, so any app can pick it.

## Read first

- `reward-system/docs/plan/02-library.md` §10 and `01-system.md` §11.
- `reward-system/materials/bills-system.html` (the `:root` palette) and `reward-system/materials/badges-example.png`.
- `src/context/collections/themes/builtInThemes.ts` (look at `deepFog`, a hand-written theme).
- `src/context/collections/presets/builtInPresets.ts` and `src/context/tokens/fonts.ts`.
- The collection rules in `AGENTS.md`: a theme covers colors only, and mixed looks go into presets.

## Decisions already made

- **Theme `stone`.** Every color token is set, from the prototype palette:

  | Prototype color | Hex | Use |
  | --- | --- | --- |
  | bg | `#15120d` | base |
  | panel | `#211b13` | elevated |
  | panel-2 | `#2a2318` | overlay |
  | cream | `#ece4d3` | primary text |
  | muted | `#a89a7c` | muted text |
  | gold | `#c9a24b` | accent |
  | gold-bright | `#e8c874` | accent highlight, where a token exists |
  | earn | `#6a9a5c` | success |
  | spend | `#b05b42` | error |
  | line | `#4a3f2a` | border, where a token exists |

  The warning color is picked in the same muted family. Check contrast for primary and muted text on every background.
- **Preset `engraved`:**
  - the display and heading font is Cinzel (a new `cinzel` serif stack in `fontStacks`, from `@fontsource-variable/cinzel`);
  - numbers use the mono font where a token exists;
  - double or inset borders and an inset shadow on surfaces, through existing shape tokens wherever they fit;
  - small radii.
  
  New tokens only where nothing existing fits, each a registry entry plus its `@theme` default.
- The theme and the preset are registered like the other built-ins and show in `SettingsPanel` with no extra code.

## Tests

- **Browser:**
  - applying `stone` sets each color variable on `:root` to the declared value;
  - applying `engraved` sets the heading font family;
  - `stone`→`default` and `default`→`stone` restore the definition defaults.
- **Unit:** the existing theme-completeness tests cover `stone`; add it to them if they're enumerated.

## Lab

No new page. Check `gallery` and `settings` with `stone` + `engraved`, and `stone` with other presets, in light and dark system modes.

## Out of scope

Badge tile artwork (step 14 renders tiles with icons; the engraved look comes from this preset).
