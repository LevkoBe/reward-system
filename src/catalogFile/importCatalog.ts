import { removeReward } from "../commands/catalogCommands";
import { now, type WriterOf } from "../commands/writers";
import { withoutFields, type Achievement, type Category, type Member, type NewRowIn, type Order } from "../data/data";
import { categoriesOfSideInTreeOrder, deedOwnershipFor, isMentor, isPublic, nextOrder, ownershipFor } from "../derived/derived";
import { deedCoins, newDeedDefaults, repeats, type Side } from "../rules/rules";
import type { CatalogFile, CatalogRows, FileCategory, FileItem, ImportMode, ImportScope } from "./catalogFileContent";

export interface CatalogImportTables {
  categories: Pick<WriterOf<"categories">, "insert">;
  deeds: Pick<WriterOf<"deeds">, "insert" | "remove">;
  rewards: Pick<WriterOf<"rewards">, "insert" | "update" | "remove">;
  achievements: Pick<WriterOf<"achievements">, "insert" | "update" | "remove">;
}

export type ImportRows = CatalogRows & { orders: readonly Order[] };

export interface ImportedCounts {
  deeds: number;
  rewards: number;
  achievements: number;
}

export interface ImportChoice {
  scope: ImportScope;
  mode: ImportMode;
}

const fallbackCategoryIcon = "folder";

function isSamePath(first: readonly string[], second: readonly string[]): boolean {
  return first.length === second.length && first.every((name, index) => name === second[index]);
}

class CategoryResolver {
  private readonly categories: Category[];

  constructor(
    categories: readonly Category[],
    private readonly fileCategories: readonly FileCategory[],
    private readonly writer: CatalogImportTables["categories"] | undefined,
  ) {
    this.categories = [...categories];
  }

  idOf(side: Side, path: readonly string[]): string | undefined {
    let parentId: string | undefined;
    for (let depth = 0; depth < path.length; depth++) {
      const childId = this.childIdOf(side, parentId, path[depth]) ?? this.created(side, parentId, path.slice(0, depth + 1));
      if (childId === undefined) return parentId;
      parentId = childId;
    }
    return parentId;
  }

  firstIdOf(side: Side): string | undefined {
    return categoriesOfSideInTreeOrder(this.categories, side)[0]?.row.id;
  }

  private childIdOf(side: Side, parentId: string | undefined, name: string): string | undefined {
    return this.categories.find(
      (category) => category.side === side && category.parentId === parentId && category.name === name,
    )?.id;
  }

  private created(side: Side, parentId: string | undefined, path: readonly string[]): string | undefined {
    if (!this.writer) return undefined;
    const fileCategory = this.fileCategories.find((candidate) => candidate.side === side && isSamePath(candidate.path, path));
    const category = this.writer.insert({
      name: path[path.length - 1],
      parentId,
      side,
      icon: fileCategory?.icon ?? fallbackCategoryIcon,
      color: fileCategory?.color,
      order: nextOrder(this.categories),
    });
    this.categories.push(category);
    return category.id;
  }
}

function hasName(item: FileItem): boolean {
  return typeof item.content.name === "string" && item.content.name !== "";
}

function itemsInScope(items: readonly FileItem[], scope: ImportScope): FileItem[] {
  return items.filter((item) => hasName(item) && (scope === "all" || item.isExportersOwn));
}

function isOneOf(choices: readonly string[], value: unknown): boolean {
  return typeof value === "string" && choices.includes(value);
}

function hasDeedShape({ content }: FileItem): boolean {
  return isOneOf(deedCoins, content.coin) && isOneOf(repeats, content.repeat);
}

function estimateOf({ estimate }: Record<string, unknown>) {
  return typeof estimate === "number" ? { estimate } : {};
}

function deedContentOf(content: Record<string, unknown>) {
  const { name, examples, steps, tags, coin, repeat, dueOn } = content;
  return { name, examples, steps, tags, coin, repeat, dueOn, ...newDeedDefaults, ...estimateOf(content) };
}

function hasAchievementShape({ content }: FileItem): boolean {
  const rule = content.rule as { type?: unknown; levels?: unknown } | undefined;
  return typeof content.bonusRate === "number" && typeof rule?.type === "string" && Array.isArray(rule.levels);
}

function achievementContentOf({ content, categoryPath }: FileItem, resolver: CategoryResolver) {
  const { name, icon, rule, bonusRate } = content;
  if (categoryPath.length === 0) return { name, icon, rule, bonusRate };
  const categoryId = resolver.idOf("earn", categoryPath);
  return categoryId === undefined ? undefined : { name, icon, rule: { ...(rule as object), categoryId }, bonusRate };
}

function clearStore(tables: CatalogImportTables, rows: ImportRows, file: CatalogFile): void {
  const fileAchievementNames = new Set((file.achievements ?? []).map((item) => item.content.name));
  rows.deeds.filter(isPublic).forEach((deed) => tables.deeds.remove(deed.id));
  rows.rewards.filter(isPublic).forEach((reward) => removeReward(tables.rewards, reward, rows.orders));
  rows.achievements
    .filter((achievement) => isPublic(achievement) && !fileAchievementNames.has(achievement.name))
    .forEach((achievement) => tables.achievements.remove(achievement.id));
}

function importAchievements(
  tables: CatalogImportTables,
  items: readonly FileItem[],
  rows: ImportRows,
  member: Member,
  resolver: CategoryResolver,
): Achievement[] {
  const publicByName = new Map(rows.achievements.filter(isPublic).map((achievement) => [achievement.name, achievement]));
  return items.filter(hasAchievementShape).flatMap((item): Achievement[] => {
    const content = achievementContentOf(item, resolver);
    if (!content) return [];
    const existing = publicByName.get(String(content.name));
    if (existing === undefined) return [tables.achievements.insert({ ...content, ...ownershipFor(member) } as NewRowIn<"achievements">)];
    if (isMentor(member)) tables.achievements.update(existing.id, content as Partial<Achievement>);
    return [existing];
  });
}

export function importCatalog(
  tables: CatalogImportTables,
  file: CatalogFile,
  rows: ImportRows,
  member: Member,
  { scope, mode }: ImportChoice,
): ImportedCounts {
  if (mode === "replaceStore" && isMentor(member)) clearStore(tables, rows, file);
  const resolver = new CategoryResolver(rows.categories, file.categories, isMentor(member) ? tables.categories : undefined);
  const ownership = ownershipFor(member);
  const achievements = importAchievements(tables, itemsInScope(file.achievements ?? [], scope), rows, member, resolver);
  const gateAchievements = [...rows.achievements.filter(isPublic), ...achievements.filter(isPublic)];
  const deeds = itemsInScope(file.deeds, scope).filter(hasDeedShape);
  const rewards = itemsInScope(file.rewards, scope).flatMap((item) => {
    const categoryId = resolver.idOf("spend", item.categoryPath) ?? resolver.firstIdOf("spend");
    return categoryId === undefined ? [] : [{ item, categoryId }];
  });
  deeds.forEach((item, index) => {
    tables.deeds.insert({
      ...deedContentOf(item.content),
      categoryId: resolver.idOf("earn", item.categoryPath),
      ...deedOwnershipFor(member),
      order: nextOrder(rows.deeds) + index,
      archived: false,
      createdAt: now(),
    } as NewRowIn<"deeds">);
  });
  rewards.forEach(({ item, categoryId }, index) => {
    const gateAchievementId = gateAchievements.find((achievement) => achievement.name === item.gateAchievementName)?.id;
    tables.rewards.insert({
      ...withoutFields("goal", "limit")(item.content),
      categoryId,
      gateAchievementId,
      gateLevel: gateAchievementId === undefined ? undefined : item.content.gateLevel,
      ...ownership,
      order: nextOrder(rows.rewards) + index,
    } as NewRowIn<"rewards">);
  });
  return { deeds: deeds.length, rewards: rewards.length, achievements: achievements.length };
}
