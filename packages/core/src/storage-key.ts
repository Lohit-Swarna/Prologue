/** Every github.io project of one owner shares an origin, so names carry product and environment. */
export function storageKey(product: string, environment: string, name: string): string {
  for (const part of [product, environment, name]) {
    if (!/^[a-z0-9-]+$/.test(part)) throw new Error(`Invalid storage key part: "${part}"`)
  }
  return `${product}:${environment}:${name}`
}
