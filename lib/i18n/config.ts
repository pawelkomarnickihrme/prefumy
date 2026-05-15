export const LOCALES = ["pl", "en", "de"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "pl";

export function isLocale(value: string | undefined | null): value is Locale {
  return (
    typeof value === "string" && (LOCALES as readonly string[]).includes(value)
  );
}

const COUNTRY_TO_LOCALE: Record<string, Locale> = {
  PL: "pl",
  DE: "de",
  AT: "de",
  CH: "de",
};

export function pickLocale({
  acceptLanguage,
  country,
}: {
  acceptLanguage?: string | null;
  country?: string | null;
}): Locale {
  if (acceptLanguage) {
    const ranked = acceptLanguage
      .split(",")
      .map((part) => {
        const [tag, qPart] = part.trim().split(";");
        const q = qPart?.startsWith("q=") ? Number(qPart.slice(2)) : 1;
        const base = tag.toLowerCase().split("-")[0];
        return { base, q: Number.isFinite(q) ? q : 1 };
      })
      .sort((a, b) => b.q - a.q);
    for (const { base } of ranked) {
      if (isLocale(base)) {
        return base;
      }
    }
  }
  if (country) {
    const mapped = COUNTRY_TO_LOCALE[country.toUpperCase()];
    if (mapped) {
      return mapped;
    }
  }
  return DEFAULT_LOCALE;
}
