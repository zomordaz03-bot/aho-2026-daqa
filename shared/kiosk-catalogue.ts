/** Exact reserved identity; never changes unrelated grocery storefronts. */
export function isAhoKiosk(store: { name: string }): boolean {
  const name = store.name.trim().replace(/\s+/g, " ").toLowerCase();
  return name === "aho كشك" || name === "aho kiosk";
}

export function kioskGroups<T extends { category: string }>(products: readonly T[]) {
  const groups = new Map<string, T[]>();
  for (const product of products) {
    const items = groups.get(product.category) ?? [];
    items.push(product);
    groups.set(product.category, items);
  }
  return Array.from(groups, ([name, items]) => ({ name, items }));
}