// Map ISO 3166-1 alpha-2 country codes to the dominant local language code.
// Used to infer the language Prefumy should answer in from the request's
// geolocation country. The mapping is intentionally not exhaustive — countries
// without an entry fall back to English.
const COUNTRY_TO_LANGUAGE: Record<string, SupportedLanguage> = {
  PL: "pl",
  DE: "de",
  AT: "de",
  CH: "de",
  FR: "fr",
  BE: "fr",
  LU: "fr",
  MC: "fr",
  IT: "it",
  ES: "es",
  AR: "es",
  MX: "es",
  CO: "es",
  CL: "es",
  PE: "es",
  VE: "es",
  PT: "pt",
  BR: "pt",
  NL: "nl",
  CZ: "cs",
  SK: "sk",
  RO: "ro",
  HU: "hu",
  SE: "sv",
  NO: "nb",
  DK: "da",
  FI: "fi",
  RU: "ru",
  UA: "uk",
  TR: "tr",
  GR: "el",
  JP: "ja",
  KR: "ko",
  CN: "zh",
  TW: "zh",
  HK: "zh",
  SA: "ar",
  AE: "ar",
  EG: "ar",
};

export type SupportedLanguage =
  | "en"
  | "pl"
  | "de"
  | "fr"
  | "it"
  | "es"
  | "pt"
  | "nl"
  | "cs"
  | "sk"
  | "ro"
  | "hu"
  | "sv"
  | "nb"
  | "da"
  | "fi"
  | "ru"
  | "uk"
  | "tr"
  | "el"
  | "ja"
  | "ko"
  | "zh"
  | "ar";

const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  en: "English",
  pl: "Polish",
  de: "German",
  fr: "French",
  it: "Italian",
  es: "Spanish",
  pt: "Portuguese",
  nl: "Dutch",
  cs: "Czech",
  sk: "Slovak",
  ro: "Romanian",
  hu: "Hungarian",
  sv: "Swedish",
  nb: "Norwegian",
  da: "Danish",
  fi: "Finnish",
  ru: "Russian",
  uk: "Ukrainian",
  tr: "Turkish",
  el: "Greek",
  ja: "Japanese",
  ko: "Korean",
  zh: "Chinese",
  ar: "Arabic",
};

export function languageFromCountry(
  country: string | undefined | null
): SupportedLanguage {
  if (!country) {
    return "en";
  }
  return COUNTRY_TO_LANGUAGE[country.toUpperCase()] ?? "en";
}

export function languageName(lang: SupportedLanguage): string {
  return LANGUAGE_NAMES[lang];
}
