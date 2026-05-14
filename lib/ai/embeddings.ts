import { gateway } from "ai";

// Embedding model used both for ingesting the perfume catalog and for
// embedding live search queries. Must stay in sync with the vector(1536)
// column in the Perfume table — changing the model means re-ingesting.
export const EMBEDDING_MODEL = "openai/text-embedding-3-small";
export const EMBEDDING_DIMENSIONS = 1536;

export function getEmbeddingModel() {
  return gateway.textEmbeddingModel(EMBEDDING_MODEL);
}
