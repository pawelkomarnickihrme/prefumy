import { tool } from "ai";
import { z } from "zod";
import { searchPerfumes as runPerfumeSearch } from "@/lib/db/perfume-queries";

function trimDescription(description: string | null): string | null {
  if (!description) {
    return null;
  }
  return description.split(". Disclaimer:")[0].slice(0, 400);
}

export const searchPerfumes = tool({
  description:
    "Search the perfume catalog for fragrances matching the user's request. " +
    "Call this whenever the user asks for perfume recommendations, a scent " +
    "similar to one they like, or fragrances with particular notes, brand, " +
    "or for a particular gender. ALSO call this when the user attaches a " +
    "photo of a perfume bottle — pass the brand and name you read from the " +
    "bottle as the `query` (e.g. 'Dior Sauvage Eau de Parfum') and the brand " +
    "in the `brand` filter; the top result will be the matching perfume. " +
    "Returns a ranked list of matching perfumes with their notes and ratings. " +
    "Only recommend perfumes returned by this tool.",
  inputSchema: z.object({
    query: z
      .string()
      .describe(
        "Rich natural-language description of the desired scent, mood, " +
          "season or occasion — e.g. 'warm woody vanilla fragrance for cold " +
          "winter evenings' or 'fresh citrus office scent'."
      ),
    brand: z
      .string()
      .optional()
      .describe("Optional brand filter, e.g. 'Chanel', 'Dior'."),
    gender: z
      .enum(["women", "men", "unisex"])
      .optional()
      .describe("Optional gender filter."),
    notes: z
      .array(z.string())
      .optional()
      .describe(
        "Optional specific fragrance notes that should be present, e.g. " +
          "['Vanilla', 'Oud', 'Bergamot']."
      ),
    excludeNames: z
      .array(z.string())
      .optional()
      .describe(
        "Name fragments of perfumes to EXCLUDE from results. Use this " +
          "whenever the user asks for fragrances similar to a specific " +
          "perfume — pass the reference perfume's core name (without " +
          "'Eau de Toilette' / 'Eau de Parfum' / 'Parfum' qualifiers) so " +
          "that all variants of the same fragrance line are filtered out. " +
          "E.g. for 'something like Bleu de Chanel' pass ['Bleu de Chanel']."
      ),
    limit: z
      .number()
      .min(1)
      .max(5)
      .optional()
      .describe("How many results to return (default 5, max 5)."),
    mode: z
      .enum(["browse", "identify"])
      .optional()
      .describe(
        "Set to 'identify' when identifying ONE specific perfume from a " +
          "user-attached photo of a bottle. The UI will hide the result " +
          "list and rely on the follow-up `getPerfumeDetails` call to " +
          "render a single detailed perfume view. In this mode also pass " +
          "`limit: 1`. Defaults to 'browse' for recommendations."
      ),
  }),
  execute: async (input) => {
    try {
      const { mode: _mode, ...searchParams } = input;
      const results = await runPerfumeSearch(searchParams);

      if (results.length === 0) {
        return {
          results: [],
          message:
            "No perfumes in the catalog matched those criteria. Try relaxing the filters.",
        };
      }

      return {
        results: results.map((p) => ({
          slug: p.slug,
          name: p.name,
          brand: p.brand,
          description: trimDescription(p.description),
          imageUrl: p.imageUrl,
          gender: p.gender,
          rating: p.rating,
          ratingCount: p.ratingCount,
          topNotes: p.topNotes,
          heartNotes: p.heartNotes,
          baseNotes: p.baseNotes,
          similarity: Math.round(p.similarity * 100) / 100,
        })),
      };
    } catch (error) {
      return {
        error:
          error instanceof Error
            ? error.message
            : "Perfume search failed unexpectedly.",
      };
    }
  },
});
