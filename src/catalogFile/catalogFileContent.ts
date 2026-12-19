import { dayKeyOf, parseJsonOrNull } from "@levkobe/c7one-dev";
import { contentOf, type ItemRow } from "../commands/commands";
import type { Achievement, Category, Deed, Member, Reward } from "../data/data";
import { categoryChain, isMentor, isPublic } from "../derived/derived";
import type { AchievementRule, Side } from "../rules/rules";

export const exportScopes = ["visible", "mine", "backup"] as const;
export type ExportScope = (typeof exportScopes)[number];

export const importScopes = ["all", "exportersOwn"] as const;
export type ImportScope = (typeof importScopes)[number];

export const importModes = ["add", "replaceStore"] as const;
export type ImportMode = (typeof importModes)[number];

const fileApp = "reward-system";
const fileVersion = 1;

export interface FileCategory {
  path: string[];
  side: Side;
  icon: string;
  color?: string;
}

export interface FileItem {
  content: Record<string, unknown>;
  categoryPath: string[];
  gateAchievementName?: string;
  isExportersOwn: boolean;
}

export interface CatalogFile {
  app: typeof fileApp;
  kind: "catalog";
  version: number;
  categories: FileCategory[];
  deeds: FileItem[];
  rewards: FileItem[];
  achievements?: FileItem[];
}

interface GroupBackup {
  app: typeof fileApp;
  kind: "backup";
  version: number;
  rowsByTable: Record<string, readonly unknown[]>;
}

export interface CatalogRows {
  categories: readonly Category[];
  achievements: readonly Achievement[];
  deeds: readonly Deed[];
  rewards: readonly Reward[];
}

function isExportersOwn(item: Deed | Reward | Achievement, member: Member): boolean {
  return item.ownerId === member.id || (isMentor(member) && isPublic(item));
}

function pathByCategoryId(categories: readonly Category[]): Map<string, string[]> {
  const nameById = new Map(categories.map((category) => [category.id, category.name]));
  return new Map(
    categories.map((category) => [
      category.id,
      categoryChain(category.id, categories)
        .reverse()
        .map((id) => nameById.get(id) ?? ""),
    ]),
  );
}

function withoutCatalogLinks({ categoryId: _categoryId, gateAchievementId: _gateAchievementId, order: _order, ...content }: Record<string, unknown>) {
  return content;
}

class CatalogFileBuilder {
  private readonly pathOfCategoryId: Map<string, string[]>;
  private readonly achievementNameById: Map<string, string>;

  constructor(
    private readonly rows: CatalogRows,
    private readonly member: Member,
  ) {
    this.pathOfCategoryId = pathByCategoryId(rows.categories);
    this.achievementNameById = new Map(rows.achievements.map((achievement) => [achievement.id, achievement.name]));
  }

  fileOf(isOnlyOwn: boolean): CatalogFile {
    const isIncluded = (item: Deed | Reward | Achievement) => !isOnlyOwn || isExportersOwn(item, this.member);
    return {
      app: fileApp,
      kind: "catalog",
      version: fileVersion,
      categories: this.rows.categories.map((category) => this.fileCategoryOf(category)),
      deeds: this.rows.deeds.filter(isIncluded).map((deed) => this.fileItemOf(deed)),
      rewards: this.rows.rewards.filter(isIncluded).map((reward) => this.fileItemOf(reward)),
      achievements: this.rows.achievements.filter(isIncluded).map((achievement) => this.fileAchievementOf(achievement)),
    };
  }

  private fileAchievementOf(achievement: Achievement): FileItem {
    const { rule, ...content } = withoutCatalogLinks(contentOf(achievement as ItemRow));
    const { categoryId, ...ruleWithoutCategory } = rule as AchievementRule & { categoryId?: string };
    return {
      content: { ...content, rule: ruleWithoutCategory },
      categoryPath: this.pathOf(categoryId),
      isExportersOwn: isExportersOwn(achievement, this.member),
    };
  }

  private pathOf(categoryId: string | undefined): string[] {
    return (categoryId && this.pathOfCategoryId.get(categoryId)) || [];
  }

  private fileItemOf(item: Deed | Reward): FileItem {
    const gateAchievementId = "gateAchievementId" in item ? item.gateAchievementId : undefined;
    return {
      content: withoutCatalogLinks(contentOf(item as ItemRow)),
      categoryPath: this.pathOf(item.categoryId),
      gateAchievementName: gateAchievementId && this.achievementNameById.get(gateAchievementId),
      isExportersOwn: isExportersOwn(item, this.member),
    };
  }

  private fileCategoryOf(category: Category): FileCategory {
    return { path: this.pathOf(category.id), side: category.side, icon: category.icon, color: category.color };
  }
}

export function catalogFileOf(rows: CatalogRows, member: Member, isOnlyOwn: boolean): CatalogFile {
  return new CatalogFileBuilder(rows, member).fileOf(isOnlyOwn);
}

export function groupBackupOf(rowsByTable: Record<string, readonly unknown[]>): GroupBackup {
  return { app: fileApp, kind: "backup", version: fileVersion, rowsByTable };
}

function isCatalogFile(content: unknown): content is CatalogFile {
  const file = content as Partial<CatalogFile> | null;
  return (
    file?.app === fileApp &&
    file.kind === "catalog" &&
    file.version === fileVersion &&
    Array.isArray(file.categories) &&
    Array.isArray(file.deeds) &&
    Array.isArray(file.rewards)
  );
}

export function parseCatalogFile(text: string): CatalogFile | undefined {
  const content = parseJsonOrNull(text);
  return isCatalogFile(content) ? content : undefined;
}

export function fileNameOf(groupName: string, scope: ExportScope): string {
  return `${groupName || fileApp}-${scope}-${dayKeyOf(new Date())}.json`;
}
