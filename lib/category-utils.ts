import type { ServiceCategory } from "@/lib/types";

export function topLevelCategories(categories: ServiceCategory[]) {
  return categories.filter((category) => !category.parent_id);
}

const EXCLUDED_CATEGORY_SLUGS = new Set(["gas", "gas-work", "gas-services"]);

export function isExcludedCategory(category: { slug: string; name: string }) {
  const slug = category.slug.trim().toLowerCase();
  const name = category.name.trim().toLowerCase();
  return EXCLUDED_CATEGORY_SLUGS.has(slug) || name === "gas" || name.includes("gas work");
}
