import { tool } from "ai";
import { z } from "zod";
import { getPerfumeDetailsBySlug } from "@/lib/db/perfume-queries";

export const getPerfumeDetails = tool({
  description:
    "Fetch real, community-sourced review comments about ONE specific perfume " +
    "from the catalog. Call this when the user clicks a perfume card or asks to " +
    "know more about a specific fragrance. " +
    "Use the `slug` from a perfume returned by `searchPerfumes`.",
  inputSchema: z.object({
    slug: z
      .string()
      .describe(
        "The exact slug of the perfume, as returned by the searchPerfumes tool."
      ),
  }),
  execute: async ({ slug }) => {
    try {
      const result = await getPerfumeDetailsBySlug(slug);

      if (!result) {
        return {
          error:
            "No details found for that perfume. Make sure to use a slug from searchPerfumes.",
        };
      }

      return {
        slug: result.slug,
        name: result.name,
        brand: result.brand,
        description: result.description,
        imageUrl: result.imageUrl,
        rating: result.rating,
        ratingCount: result.ratingCount,
        topNotes: result.topNotes,
        heartNotes: result.heartNotes,
        baseNotes: result.baseNotes,
        reviews: result.comments,
        pros: result.pros,
        cons: result.cons,
        longevity: result.longevity,
        sillage: result.sillage,
        season: result.season,
        timeOfDay: result.timeOfDay,
        valueForMoney: result.valueForMoney,
        votes: result.votes,
      };
    } catch (error) {
      return {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load perfume details.",
      };
    }
  },
});
