import type { Category } from "../data/data";
import { categoriesOfSideInTreeOrder, nextOrder } from "../derived/derived";
import { isSharedOrOwnedBy, newCategoryIcon, type Side } from "../rules/rules";
import type { WriterOf } from "./writers";

interface CategoryLook {
  icon: string;
  color?: string;
}

export type CategoryLookOf = (side: Side, path: readonly string[]) => CategoryLook | undefined;

const fallbackCategoryLook: CategoryLook = { icon: newCategoryIcon };

export class CategoryResolver {
  private readonly categories: Category[];

  constructor(
    categories: readonly Category[],
    private readonly ownerId: string | undefined,
    private readonly writer: Pick<WriterOf<"categories">, "insert"> | undefined,
    private readonly lookOf: CategoryLookOf = () => undefined,
  ) {
    this.categories = categories.filter((category) => isSharedOrOwnedBy(category.ownerId, ownerId));
  }

  idOf(side: Side, path: readonly string[], rootId?: string): string | undefined {
    let parentId = rootId;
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
    const { icon, color } = this.lookOf(side, path) ?? fallbackCategoryLook;
    const category = this.writer.insert({
      name: path[path.length - 1],
      parentId,
      side,
      icon,
      color,
      order: nextOrder(this.categories),
      ownerId: this.ownerId,
    });
    this.categories.push(category);
    return category.id;
  }
}
