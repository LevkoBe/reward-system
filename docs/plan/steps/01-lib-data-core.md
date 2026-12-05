# Step 01 — Data core

**Repo:** `c7one-dev` · **Stage:** v1 · **Depends on:** nothing · **Lab id:** `records`

## Goal

Add `capabilities/data`: an app declares its tables once and gets typed hooks over plain rows that live in a pluggable source. This step ships the local source; Google Sheets comes in step 12. Every app keeps its records here instead of in per-app persistence code.

## Read first

- `c7one-dev/AGENTS.md` (all of it).
- `reward-system/docs/plan/02-library.md` §1.
- `src/utils/persist.ts` and `src/utils/useLocalStorageState.ts`.
- `src/i18n/createI18n.ts`: this step copies its pattern, where a factory returns hooks typed for one app.

## Decisions already made

- This reverses the "persistence out of scope" rule. Update the "Out of scope" bullet in `AGENTS.md` and rewrite `docs/roadmap.md` §3's "Deliberately out of scope" part. The new rule: records and sources are a capability; servers are not.
- Data uses the words "table", "row" and "source", never "collection", which already means token collections and the `Collection` component.
- Rows are plain objects with an `id` string, and they never carry methods.
- A field's kind decides everything about it. The label column of a referenced table is declared in the table's options (`labelField`), never guessed from a field called `name`.

## Contract (seam: show the owner first)

```ts
// capabilities/data/types.ts
type FieldKind = "text" | "number" | "boolean" | "choice" | "ref" | "date" | "image" | "icon" | "json";

interface FieldDefinition<Value> { kind: FieldKind; optional: boolean; choices?: readonly Value[]; refTable?: string }

interface TableOptions<Fields> {
  labelField?: keyof Fields & string;
  appendOnly?: boolean;
  ownedBy?: keyof Fields & string;
  version?: number;
  migrate?: (storedRow: Record<string, unknown>, storedVersion: number) => Record<string, unknown>;
}

type RowOf<Fields> = { id: string } & { [Name in keyof Fields]: ValueOf<Fields[Name]> };

type Change =
  | { kind: "insert"; tableName: string; row: Row }
  | { kind: "update"; tableName: string; id: string; patch: Partial<Row> }
  | { kind: "remove"; tableName: string; id: string };
```

```ts
// usage
export const schema = defineSchema({
  todos: table({ title: field.text(), done: field.boolean(), listId: field.ref("lists") }, { labelField: "title" }),
  lists: table({ name: field.text() }, { labelField: "name" }),
});
export const { DataProvider, useRows, useRow, useTable } = createData(schema);

<DataProvider source={new LocalSource("my-app")}>…</DataProvider>
const openTodos = useRows("todos", (todo) => !todo.done);
const todos = useTable("todos");
todos.insert({ title: "Buy milk", done: false, listId });
todos.update(id, { done: true });
todos.remove(id);
```

- `field.text()`, `field.number()`, `field.boolean()`, `field.choice(values)`, `field.ref(tableName)`, `field.date()` (ISO string), `field.image()` (data URL), `field.icon()` (lucide name) and `field.json<T>()`. Each returns a definition with `.optional()`.
- `Source` is a **base class**, so it gets JSDoc per `AGENTS.md`. It has:
  - `read(tableName, version)`, which resolves the stored rows and runs the table's migration;
  - `write(changes)`, which resolves or rejects;
  - `subscribe(onRemoteRows)` for changes from elsewhere, such as another tab or a remote;
  - `status`, which is `"ready" | "syncing" | "offline" | "error"`.
- `LocalSource(storageKey)` extends `Source`. It keeps one key per table, `<storageKey>:<tableName>`, in a versioned envelope, and listens to the window `storage` event.

## Behaviour

1. **Loading.** The provider reads every table on mount. Hooks return `[]` while loading, and a `useDataStatus()` hook exposes the status.
2. **Optimistic writes.** A write updates the in-memory rows and notifies at once, then calls `source.write`. If the write rejects, it rolls back and the status becomes `error`.
3. **Ids.** `insert` assigns `crypto.randomUUID()` and returns the new row.
4. **Append-only tables.** `update` and `remove` on an `appendOnly` table throw.
5. **Subscriptions.** Hooks subscribe through `useSyncExternalStore`. A component re-renders only when its table changes.
6. **Migrations.** When the stored version is lower than the table's `version`, each row goes through `migrate`, and the result is saved under the new version. This replaces reject-and-reset for app data; `persist.ts` keeps its behaviour for the library's own state. Extend it, for example with a per-key version, without changing existing callers.
7. **`ownedBy`.** Stored as given; the local source ignores it. Step 12 uses it.

## Files

- `src/capabilities/data/`:
  - `data.ts`, the door;
  - `types.ts`;
  - `fields.ts`;
  - `defineSchema.ts`;
  - `createData.tsx`;
  - `DataStore.ts`, the in-memory rows and optimistic apply;
  - `sources/Source.ts` and `sources/LocalSource.ts`.
- `src/entries/data.ts`, the `/data` subpath, wired into `tsup.config.ts` and the `package.json` `exports`. Whether the root also re-exports it is decided at the seam review; it has no dependency, so it may.

## Tests (unit, jsdom)

- Insert, update and remove are each seen by two components reading the same table.
- A second provider over the same storage key reads back what the first wrote.
- A table stored at version 1 is read under version 2 through `migrate`, and is saved at version 2 afterwards.
- `update` on an `appendOnly` table throws.
- A source whose `write` rejects rolls the rows back and sets the status to `error`.
- A `storage` event from another tab updates the rows.
- `useRows` with a filter returns only the matching rows, and updates when a row starts or stops matching. Cover both orders.

## Lab page `records`

Two lists, side by side, over the same `todos` table, each with add, toggle and delete. A third pane shows the raw rows as JSON. Reload to see persistence; open a second tab to see the sync.

## Out of scope

The Sheets source (12), the form and table views (02), and field kinds `recurrence` (18).
