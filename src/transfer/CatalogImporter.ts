import { settleDeedPayment, unpublish, type ItemRow } from "../commands/commands";
import { CategoryResolver, type CategoryLookOf } from "../commands/CategoryResolver";
import { now, type WriterOf } from "../commands/writers";
import type { Achievement, Category, Deed, Member, NewRowIn, Reward } from "../data/data";
import { hasValidSchedule } from "../data/scheduleField";
import { deedOwnershipFor, isManagedBy, isMentor, isPublic, nextOrder, ownershipFor } from "../derived/derived";
import { coinKinds, deedCoins, isAchievementRule, isOneOf, newDeedDefaults, repeats } from "../rules/rules";
import type { FileCategory, FileItem } from "./catalogNodes";

type ItemWriterOf<Table extends "deeds" | "rewards" | "achievements"> = Pick<WriterOf<Table>, "insert" | "update">;

export interface CatalogImportTables {
  categories: Pick<WriterOf<"categories">, "insert">;
  deeds: ItemWriterOf<"deeds">;
  rewards: ItemWriterOf<"rewards">;
  achievements: ItemWriterOf<"achievements">;
}

export interface CatalogRows {
  categories: readonly Category[];
  deeds: readonly Deed[];
  rewards: readonly Reward[];
  achievements: readonly Achievement[];
}

export interface CatalogImportOptions {
  tables: CatalogImportTables;
  rows: CatalogRows;
  member: Member;
  onMentorUpdate: (table: "deeds" | "rewards", updatedItem: Deed | Reward) => void;
}

type ItemContent = Record<string, unknown>;

function hasName({ content }: FileItem): boolean {
  return typeof content.name === "string" && content.name !== "";
}

function isImportableDeed(item: FileItem): boolean {
  const { content } = item;
  return hasName(item) && isOneOf(deedCoins, content.coin) && isOneOf(repeats, content.repeat) && hasValidSchedule(content as Partial<Deed>);
}

function isImportableReward(item: FileItem): boolean {
  return hasName(item) && typeof item.content.cost === "number" && isOneOf(coinKinds, item.content.coin);
}

function isImportableAchievement(item: FileItem): boolean {
  return hasName(item) && typeof item.content.bonusRate === "number" && isAchievementRule(item.content.rule);
}

function deedContentOf({ name, examples, steps, tags, coin, repeat, schedule, dueOn, estimate }: ItemContent): ItemContent {
  return { name, examples, steps, tags, coin, repeat, schedule, dueOn, estimate: typeof estimate === "number" ? estimate : undefined };
}

function withoutUnsetCoin({ coin, ...content }: ItemContent): ItemContent {
  return coin === "none" ? content : { ...content, coin };
}

function rewardContentOf({ name, examples, tags, cost, coin, priceCap }: ItemContent): ItemContent {
  return { name, examples, tags, cost, coin, priceCap };
}

function achievementContentOf({ name, icon, rule, bonusRate }: ItemContent): ItemContent {
  return { name, icon, rule, bonusRate };
}

function isChangedBy(item: object, content: ItemContent): boolean {
  return Object.entries(content).some(([fieldName, value]) => JSON.stringify((item as ItemContent)[fieldName]) !== JSON.stringify(value));
}

function lookOfCategoriesIn(fileCategories: readonly FileCategory[]): CategoryLookOf {
  return (_side, path) => {
    const fileCategory = fileCategories.find((candidate) => JSON.stringify(candidate.path) === JSON.stringify(path));
    return fileCategory?.icon === undefined ? undefined : { icon: fileCategory.icon, color: fileCategory.color };
  };
}

export class CatalogImporter {
  private readonly tables: CatalogImportTables;
  private readonly member: Member;
  private readonly deeds: Deed[];
  private readonly rewards: Reward[];
  private readonly achievements: Achievement[];

  constructor(private readonly options: CatalogImportOptions) {
    this.tables = options.tables;
    this.member = options.member;
    this.deeds = options.rows.deeds.filter((deed) => !deed.archived);
    this.rewards = options.rows.rewards.filter((reward) => !reward.archived);
    this.achievements = [...options.rows.achievements];
  }

  importDeeds(fileCategories: readonly FileCategory[]): void {
    const resolver = this.resolverFor(fileCategories);
    for (const { path, items } of fileCategories) {
      const importableItems = items.filter(isImportableDeed);
      if (importableItems.length === 0) continue;
      const categoryId = resolver.idOf("earn", path);
      for (const { content } of importableItems) this.importDeed({ ...deedContentOf(content), categoryId });
    }
  }

  importRewards(fileCategories: readonly FileCategory[]): void {
    const resolver = this.resolverFor(fileCategories);
    for (const { path, items } of fileCategories) {
      const importableItems = items.filter(isImportableReward);
      if (importableItems.length === 0) continue;
      const categoryId = resolver.idOf("spend", path) ?? resolver.firstIdOf("spend");
      for (const item of importableItems)
        this.importReward({ ...rewardContentOf(item.content), ...this.gateOf(item), categoryId });
    }
  }

  importAchievements(items: readonly FileItem[]): void {
    for (const item of items.filter(isImportableAchievement)) this.importAchievement(achievementContentOf(item.content));
  }

  private importDeed(content: ItemContent): void {
    const existing = this.sameNamed(this.deeds, content);
    if (!existing) {
      this.deeds.push(
        this.tables.deeds.insert({
          ...newDeedDefaults,
          ...content,
          ...deedOwnershipFor(this.member),
          order: nextOrder(this.deeds),
          archived: false,
          createdAt: now(),
        } as NewRowIn<"deeds">),
      );
      return;
    }
    const changes = withoutUnsetCoin(content);
    if (!this.isUpdating(existing, changes)) return;
    this.tables.deeds.update(existing.id, changes);
    const updatedDeed = { ...existing, ...changes };
    if (isMentor(this.member)) this.options.onMentorUpdate("deeds", updatedDeed);
    else settleDeedPayment(this.tables.deeds, updatedDeed, existing);
  }

  private importReward(content: ItemContent): void {
    const existing = this.sameNamed(this.rewards, content);
    if (!existing) {
      this.rewards.push(
        this.tables.rewards.insert({
          ...content,
          ...ownershipFor(this.member),
          order: nextOrder(this.rewards),
          archived: false,
        } as NewRowIn<"rewards">),
      );
      return;
    }
    if (!this.isUpdating(existing, content)) return;
    this.tables.rewards.update(existing.id, content);
    if (isMentor(this.member)) this.options.onMentorUpdate("rewards", { ...existing, ...content });
    else unpublish(this.tables.rewards, existing as ItemRow);
  }

  private importAchievement(content: ItemContent): void {
    const existing = this.sameNamed(this.achievements, content);
    if (!existing) {
      this.achievements.push(
        this.tables.achievements.insert({ ...content, ...ownershipFor(this.member) } as NewRowIn<"achievements">),
      );
      return;
    }
    if (!this.isUpdating(existing, content)) return;
    this.tables.achievements.update(existing.id, content);
    unpublish(this.tables.achievements, existing as ItemRow);
  }

  private resolverFor(fileCategories: readonly FileCategory[]): CategoryResolver {
    return new CategoryResolver(
      this.options.rows.categories,
      isMentor(this.member) ? this.tables.categories : undefined,
      lookOfCategoriesIn(fileCategories),
    );
  }

  private gateOf({ content, gateAchievementName }: FileItem): ItemContent {
    if (gateAchievementName === undefined) return { gateAchievementId: undefined, gateLevel: undefined };
    const gateAchievementId = this.achievements.find((achievement) => isPublic(achievement) && achievement.name === gateAchievementName)?.id;
    return gateAchievementId === undefined ? {} : { gateAchievementId, gateLevel: content.gateLevel };
  }

  private sameNamed<Item extends Deed | Reward | Achievement>(items: readonly Item[], { name, categoryId }: ItemContent): Item | undefined {
    const matches = items.filter((item) => item.name === name && (item as ItemContent).categoryId === categoryId);
    return matches.find((item) => isManagedBy(item, this.member)) ?? matches.find(isPublic);
  }

  private isUpdating(existing: Deed | Reward | Achievement, content: ItemContent): boolean {
    return isManagedBy(existing, this.member) && isChangedBy(existing, content);
  }
}
