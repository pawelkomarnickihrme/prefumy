import { generateDummyPassword } from "./db/utils";

export const isProductionEnvironment = process.env.NODE_ENV === "production";
export const isDevelopmentEnvironment = process.env.NODE_ENV === "development";
export const isTestEnvironment = Boolean(
  process.env.PLAYWRIGHT_TEST_BASE_URL ||
    process.env.PLAYWRIGHT ||
    process.env.CI_PLAYWRIGHT
);

export const guestRegex = /^guest-\d+$/;

export const DUMMY_PASSWORD = generateDummyPassword();

export const suggestions = [
  "Recommend a warm, woody fragrance for cold winter evenings",
  "I love Bleu de Chanel — suggest something similar",
  "A fresh, citrusy scent for the office that isn't overpowering",
  "Sweet vanilla perfumes for women under a niche brand",
];
