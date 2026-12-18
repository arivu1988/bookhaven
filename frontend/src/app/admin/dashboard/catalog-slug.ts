export function catalogSlug(value: string): string {
  // Keep vowel signs and pulli attached to their base letters.
  return value.toLowerCase().normalize('NFC')
    .match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu)?.join('-') ?? '';
}
