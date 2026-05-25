/** Palette for stablecoin dashboard charts (solid + alpha hex). */
export const STABLECOIN_CHART_SOLID = [
    "#34D399",
    "#38BDF8",
    "#FB923C",
    "#A78BFA",
] as const;

export const STABLECOIN_CHART_ALPHA = [
    "#627EEAD9",
    "#FF6B6BD9",
    "#F3BA2FD9",
    "#E84142D9",
    "#8247E5D9",
    "#38BDF8D9",
    "#93C5FDD9",
    "#FCD34DD9",
] as const;

/** Full ordered palette: solids first, then semi-transparent swatches. */
export const STABLECOIN_CHART_COLORS = [
    ...STABLECOIN_CHART_SOLID,
    ...STABLECOIN_CHART_ALPHA,
] as const;

export function stablecoinBarColor(index: number): string {
    return STABLECOIN_CHART_COLORS[index % STABLECOIN_CHART_COLORS.length]!;
}
