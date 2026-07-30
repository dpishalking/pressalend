const cyrillicMap: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i",
  й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t",
  у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y",
  ь: "", э: "e", ю: "yu", я: "ya",
};

export function transliterate(value: string): string {
  return value
    .toLowerCase()
    .split("")
    .map((character) => cyrillicMap[character] ?? character)
    .join("")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function slugify(value: string): string {
  return transliterate(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export function generateSlug(name: string, birthDate: string): string {
  const date = new Date(`${birthDate}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return slugify(name);
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${slugify(name) || "story"}-${day}-${month}-${date.getUTCFullYear()}`;
}

/** Opaque URL slug that does not encode personal data. */
export function createOpaqueStorySlug(size = 14): string {
  const alphabet = "0123456789abcdefghijklmnopqrstuvwxyz";
  const bytes = crypto.getRandomValues(new Uint8Array(size));
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

export function withUniqueSuffix(baseSlug: string, suffix: number): string {
  return suffix > 1 ? `${baseSlug}-${suffix}` : baseSlug;
}

export async function ensureUniqueSlug(
  baseSlug: string,
  exists: (slug: string) => Promise<boolean>,
): Promise<string> {
  let suffix = 1;
  let candidate = baseSlug;
  while (await exists(candidate)) {
    suffix += 1;
    candidate = withUniqueSuffix(baseSlug, suffix);
  }
  return candidate;
}
