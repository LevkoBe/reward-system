import { describe, expect, it } from "vitest";
import { schema, type Deed, type Member, type Profile, type TableName } from "../../data/data";
import { claim, replaceMember, type RowsByTable } from "../commands";
import { deedRow, memoryGroup, memoryTable, nextTime, storeDeedRow } from "./memoryGroup";

const ann = { id: "ann", name: "Ann", email: "ann@example.com", role: "player" } as Member;
const bob = { id: "bob", name: "Bob", role: "player" } as Member;

function groupWithTwoPlayers() {
  const group = memoryGroup();
  const members: Member[] = [ann, bob];
  const profiles: Profile[] = [{ id: "ann-look", memberId: "ann", copperSymbol: "🦊", goldSymbol: "🐉", color: "#f80" } as Profile];
  const annDeed = deedRow({ ownerId: "ann" });
  const bobDeed = deedRow({ ownerId: "bob" });
  const deeds: Deed[] = [annDeed, bobDeed];
  const rowsByTable = Object.fromEntries((Object.keys(schema) as TableName[]).map((name) => [name, []])) as unknown as RowsByTable;
  Object.assign(rowsByTable, { members, profiles, deeds, claims: group.claims, orders: group.orders, ledger: group.ledger });
  claim(group.tables, group.records(), "ann", annDeed, 1, nextTime());
  claim(group.tables, group.records(), "bob", bobDeed, 1, nextTime());
  group.tables.ledger.insert({ memberId: "ann", type: "earn", amount: 9, coin: "bronze", at: nextTime() });
  const tableByName: Partial<Record<TableName, { remove: (id: string) => void }>> = {
    members: memoryTable(members),
    profiles: memoryTable(profiles),
    deeds: memoryTable(deeds),
    claims: group.tables.claims,
    orders: group.tables.orders,
  };
  const tables = {
    members: memoryTable(members),
    profiles: memoryTable(profiles),
    removeRow: (tableName: TableName, id: string) => tableByName[tableName]?.remove(id),
  };
  return { group, members, profiles, deeds, rowsByTable, tables };
}

describe("restarting a player", () => {
  it("moves their look to the new member and removes the old member with everything they owned", () => {
    const { group, members, profiles, deeds, rowsByTable, tables } = groupWithTwoPlayers();

    const restarted = memoryTable(members).insert({ name: ann.name, email: ann.email, role: ann.role });

    replaceMember(tables, rowsByTable, ann, restarted);

    expect(members.map((member) => member.name)).toEqual(["Bob", "Ann"]);
    expect(profiles).toEqual([expect.objectContaining({ memberId: restarted.id, copperSymbol: "🦊", goldSymbol: "🐉", color: "#f80" })]);
    expect(deeds.map((deed) => deed.ownerId)).toEqual(["bob"]);
    expect(group.claims.map((row) => row.memberId)).toEqual(["bob"]);
    expect(group.spendRecords().available(restarted.id).isEmpty()).toBe(true);
  });

  it("removes the deeds they published to the store, and keeps the mentor's and everyone else's", () => {
    const { members, deeds, rowsByTable, tables } = groupWithTwoPlayers();
    deeds.push(
      storeDeedRow({ name: "By Ann", authorId: "ann" }),
      storeDeedRow({ name: "By Bob", authorId: "bob" }),
      storeDeedRow({ name: "By the mentor" }),
    );

    const restarted = memoryTable(members).insert({ name: ann.name, email: ann.email, role: ann.role });
    replaceMember(tables, rowsByTable, ann, restarted);

    expect(deeds.filter((deed) => deed.stage === "public").map((deed) => deed.name)).toEqual(["By Bob", "By the mentor"]);
  });
});
