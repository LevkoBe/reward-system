import type { Category } from "../data/data";
import { categoryChain } from "../derived/derived";
import { goldenAngleColor } from "./goldenAngleColor";
import { shadedBackground } from "./shadedBackground";

function automaticColorByTopCategory(categories: readonly Category[]): Map<string, string> {
  const topLevelCategories = categories
    .filter((category) => category.parentId === undefined)
    .sort((a, b) => a.order - b.order);
  return new Map(
    topLevelCategories.map((category, position) => [category.id, goldenAngleColor(position)]),
  );
}

export class CategoryColors {
  private readonly colorById: ReadonlyMap<string, string>;

  constructor(categories: readonly Category[]) {
    const ownColorById = new Map(
      categories.flatMap((category) => (category.color ? [[category.id, category.color]] : [])),
    );
    const automaticColorById = automaticColorByTopCategory(categories);
    this.colorById = new Map(
      categories.flatMap((category) => {
        const chain = categoryChain(category.id, categories);
        const ownColorId = chain.find((id) => ownColorById.has(id));
        const color = ownColorId
          ? ownColorById.get(ownColorId)
          : automaticColorById.get(chain[chain.length - 1]);
        return color ? [[category.id, color]] : [];
      }),
    );
  }

  colorOf(categoryId: string): string | undefined {
    return this.colorById.get(categoryId);
  }

  shadeOf(categoryId: string | undefined, value: number): string | undefined {
    const color = categoryId === undefined ? undefined : this.colorOf(categoryId);
    return color === undefined ? undefined : shadedBackground(color, value);
  }
}
