# Step 02 — Record views

**Repo:** `c7one-dev` · **Stage:** v1 · **Depends on:** 01 · **Lab id:** `records` (extended)

## Goal

Forms and tables generated from the schema, so an app never writes a form or table per record kind. The app keeps the catalog editor, settings, logs and review lists as one-liners.

## Read first

- `reward-system/docs/plan/02-library.md` §3.
- `src/components/4-lists/forms/Form/` (the `items` API and its `FormSlots`) and `src/components/4-lists/data/Table/`.
- `src/utils/derivedLabel.ts` (`sentenceCase`).
- `src/capabilities/data/` from step 01.

## Decisions already made

- A field's kind maps to a `Form` item and to a `Table` cell through one table each (`formItemByFieldKind`, `cellByFieldKind`), and `slots` overrides an entry.
- Adding and editing are two components, so neither switches mode on an optional prop: `NewRecordForm` inserts and `RecordEditForm` updates one row.
- **Labels.** By default, a field's label is `sentenceCase(fieldName)`. That is consumer-derived text, so it isn't translated. An app with several locales passes `labelOf` once, to `DataProvider`, and every view uses it:
  - `labelOf({ tableName, fieldName })` labels a field;
  - `labelOf({ tableName, fieldName, choice })` labels a choice value.

## Contract (seam: show the owner first)

```tsx
const { NewRecordForm, RecordEditForm, RecordTable } = createData(schema);

<NewRecordForm table="todos" fields={["title", "listId"]} defaults={{ done: false }} onSaved={(row) => …} />
<RecordEditForm table="settings" id={settingsId} />
<RecordTable
  table="todos"
  columns={["title", "listId", "done"]}
  filter={(todo) => !todo.done}
  sort={{ by: "title", direction: "asc" }}
  actions={[{ label: t("app.archive"), run: (todo) => archive(todo) }]}
/>
```

- `fields` and `columns` default to every field in declaration order.
- `actions` are case-3 items (`{ label, icon?, tone?, run(row) }`), rendered as one trailing cell per row.
- **Field kind mapping:**

| Kind | Form item | Table cell |
| --- | --- | --- |
| text | text input | text |
| number | number input | right-aligned number |
| boolean | toggle | check icon |
| choice | `Select` | the choice's label |
| ref | `Select` over the referenced table, labelled by its `labelField` | the referenced row's label |
| date | date input | locale date |
| image | file input that reads to a data URL, with a preview | `Avatar` |
| icon | text input with an icon preview | `Icon` |
| json | textarea, validated as JSON | compact JSON |

## Behaviour

1. Required fields are the non-optional ones and are validated through `Form`'s existing `validate`. Number inputs parse to numbers.
2. `NewRecordForm` resets after a successful insert. `RecordEditForm` shows the row's current values and updates only the fields that changed.
3. `RecordTable` uses `Table`'s sorting, and its empty message comes from the library's `t()`.
4. Every new library text (buttons, empty messages, JSON error) is a `LibDictionary` key in `en`, `uk` and `de`.

## Tests

- Unit (jsdom), for every kind: submitting a `NewRecordForm` inserts a row with typed values, the number as a number and the ref as an id.
- A `RecordEditForm` change updates only the changed field.
- A `RecordTable` ref cell shows the referenced label, and updates when the referenced row is renamed.
- `filter` and `actions`: clicking an action calls `run` with that row.
- `labelOf` replaces both field and choice labels.

## Lab page

Extend `records` with a `NewRecordForm`, a `RecordTable` with an action, and a `RecordEditForm` on a single-row `settings` table.

## Out of scope

Inline cell editing, and a recurrence editor (18).
