/** Expand measurement abbreviations in advice and other text shown to families. */
export function spellOutUnits(text: string): string {
  return text
    .replace(/(\d)\s*(?:[µμu]g|mcg)\s*\/\s*m[³3]/gi, "$1 micrograms per cubic metre")
    .replace(/(\d)\s*mg\s*\/\s*m[³3]/gi, "$1 milligrams per cubic metre")
    .replace(/(\d)\s*m[³3]\s*\/\s*h(?:r)?\b/gi, "$1 cubic metres per hour")
    .replace(/(\d)\s*(?:[µμu]g|mcg)\b/gi, "$1 micrograms")
    .replace(/(\d)\s*m³/g, "$1 cubic metres")
    .replace(/(\d)\s*km\s*\/\s*h(?:r)?\b/gi, "$1 kilometres per hour")
    .replace(/(\d)\s*°\s*C\b/g, "$1 degrees Celsius")
    .replace(/(\d)\s*kg\b/g, "$1 kilograms")
    .replace(/(\d)\s*g\b/g, "$1 grams");
}
