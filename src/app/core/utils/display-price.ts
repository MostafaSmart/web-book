export function hasDisplayPrice(price: number | null | undefined): boolean {
  return Number(price ?? 0) > 0;
}
