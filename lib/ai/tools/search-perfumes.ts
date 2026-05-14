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
    "or for a particular gender. Returns a ranked list of matching perfumes " +
    "with their notes and ratings. Only recommend perfumes returned by this tool.",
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
    limit: z
      .number()
      .min(1)
      .max(5)
      .optional()
      .describe("How many results to return (default 5, max 5)."),
  }),
  execute: async (input) => {
    try {
      const results = await runPerfumeSearch(input);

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
