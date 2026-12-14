import { now, type WriterOf } from "../commands/writers";
import { withoutFields, type Category, type Member, type NewRowIn } from "../data/data";
import { categoriesOfSideInTreeOrder, deedOwnershipFor, isMentor, isPublic, nextOrder, ownershipFor } from "../derived/derived";
import { deedCoins, deedLists, newDeedDefaults, repeats, type Side } from "../rules/rules";
import type { CatalogFile, CatalogRows, FileCategory, FileItem, ImportScope } from "./catalogFileContent";

export interface CatalogImportTables {
  categories: Pick<WriterOf<"categories">, "insert">;
  deeds: Pick<WriterOf<"deeds">, "insert">;
  rewards: Pick<WriterOf<"rewards">, "insert">;
}

export interface ImportedCounts {
  deeds: number;
  rewards: number;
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
  return isOneOf(deedCoins, content.coin) && isOneOf(repeats, content.repeat) && isOneOf(deedLists, content.list);
}

function estimateOf({ estimate }: Record<string, unknown>) {
  return typeof estimate === "number" ? { estimate } : {};
}

function deedContentOf(content: Record<string, unknown>) {
  const { name, examples, coin, repeat, list, dueOn } = content;
  return { name, examples, coin, repeat, list, dueOn, ...newDeedDefaults, ...estimateOf(content) };
}

export function importCatalog(
  tables: CatalogImportTables,
  file: CatalogFile,
  rows: CatalogRows,
  member: Member,
  scope: ImportScope,
): ImportedCounts {
  const resolver = new CategoryResolver(rows.categories, file.categories, isMentor(member) ? tables.categories : undefined);
  const ownership = ownershipFor(member);
  const publicAchievements = rows.achievements.filter(isPublic);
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
    const gateAchievementId = publicAchievements.find((achievement) => achievement.name === item.gateAchievementName)?.id;
    tables.rewards.insert({
      ...withoutFields("goal", "limit")(item.content),
      categoryId,
      gateAchievementId,
      gateLevel: gateAchievementId === undefined ? undefined : item.content.gateLevel,
      ...ownership,
      order: nextOrder(rows.rewards) + index,
    } as NewRowIn<"rewards">);
  });
  return { deeds: deeds.length, rewards: rewards.length };
}
