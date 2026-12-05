# Step 12 — Google Sheets source

**Repo:** `c7one-dev` · **Stage:** v2 · **Depends on:** 01 · **Lab id:** `records-sheets`

## Goal

A `Source` that keeps an app's tables in one Google spreadsheet, with Google sign-in. Several people can share one group, each on their own device, with no server.

## Read first

- `reward-system/docs/plan/02-library.md` §2. **This brief revises its mapping;** see below.
- `src/capabilities/data/` (step 01), especially the `Source` base class and its JSDoc.
- `src/capabilities/code/useC7OneMonacoProps.ts` and its tests, the reference for testing an external API through fakes.

## Decisions already made

- **One spreadsheet per group** instead of 02's group sheet plus one personal sheet per member. Sheets enforces **protected ranges** per tab, so one file gives the same guarantees with one share and one invite:
  - **A table without `ownedBy`** is one tab, protected so that only the owner (the admin) edits it.
  - **A table with `ownedBy`** gets one tab per member, `<table>__<memberId>`. It's protected so that only that member's email and the owner edit it. Reading merges all of a table's tabs.
  - Everyone the spreadsheet is shared with can read every tab.
- **Rows:** row 1 holds the field names, plus `id` and `_version`. Values are written `RAW` and parsed by field kind.
- **Writes:**
  - **Batching.** Changes made within a short window (option `batchMs`, default 800) go in one `batchUpdate`.
  - **Insert** appends a row.
  - **Update** finds the row by `id` (re-reading the tab first) and writes it.
  - **Remove** deletes the row with `deleteDimension`.
  - **Failures.** Failed writes stay queued and are retried with backoff. The status is `offline` while retrying, and `error` after a 4xx.
- **Reads:** one `values.batchGet` for every tab, every `pollSeconds` (default 30), and when the window regains focus. Remote rows reach the store through `subscribe`.
- **Sign-in:** Google Identity Services, loaded from `https://accounts.google.com/gsi/client` at runtime, with no npm dependency.
  - **Scopes:** `openid email spreadsheets drive.file`.
  - **Tokens.** The access token lives in memory. On expiry it's renewed silently (`prompt: ""`); if silent renewal fails, the status becomes `signed-out`.
  - The signed-in email comes from the `userinfo` endpoint.
- **Setup and invite helpers:**
  - `createGroupSpreadsheet(schema, title)` creates the file, its tabs and their protections, and returns the id.
  - `inviteMember(sheetId, email, memberId)` shares the file (Drive `permissions.create`, writer), creates that member's `ownedBy` tabs and protects them for that email.
  - The app builds the join link (`#/join/<sheetId>`).
- **Where:** `capabilities/data/sheets/`, exported only through the subpath `/data-sheets`.

## Contract (seam: show the owner first)

```tsx
const source = new SheetsSource({ clientId, sheetId, schema, pollSeconds: 30 });
<DataProvider source={source}>…</DataProvider>

<SignInButton />                          // case 2: shows the email when signed in, sign-out in a menu
const { status, email, signIn, signOut } = useConnection();
await createGroupSpreadsheet(source, "Family");
await inviteMember(source, "brother@gmail.com", memberId);
```

## Tests (unit, with a fake transport and a fake GIS)

- Insert, update and remove each produce the expected `batchUpdate` request, and a burst of five inserts is one request.
- An `ownedBy` row goes to its member's tab, and reading merges every member's tab.
- A failing request is retried and then succeeds, with the status moving `syncing` → `offline` → `ready`.
- A polled remote change reaches `useRows`.
- An expired token renews silently, and a failed renewal reports `signed-out`.
- `inviteMember` creates the tabs and protections for that email.

## Lab page `records-sheets`

The `records` demo over a real spreadsheet. The client id comes from a `.env` file in the lab and is never committed. The page also has buttons for create, invite and sign-out.

## Owner setup (documented in the README)

1. Create a Google Cloud project and enable the Sheets and Drive APIs.
2. Set up the OAuth consent screen in testing mode and add the family's emails as test users.
3. Create a web client id with the Pages origin and the localhost origin.

## Out of scope

Offline-first conflict resolution beyond last-write-wins, which is acceptable because each member writes only their own tabs.
