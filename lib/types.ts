import type { InferUITool, UIMessage } from "ai";
import { z } from "zod";
import type { getPerfumeDetails } from "./ai/tools/get-perfume-details";
import type { searchPerfumes } from "./ai/tools/search-perfumes";

export const messageMetadataSchema = z.object({
  createdAt: z.string(),
});

export type MessageMetadata = z.infer<typeof messageMetadataSchema>;

type searchPerfumesTool = InferUITool<typeof searchPerfumes>;
type getPerfumeDetailsTool = InferUITool<typeof getPerfumeDetails>;

export type ChatTools = {
  searchPerfumes: searchPerfumesTool;
  getPerfumeDetails: getPerfumeDetailsTool;
};

export type CustomUIDataTypes = {
  appendMessage: string;
  id: string;
  title: string;
  clear: null;
  finish: null;
  "chat-title": string;
};

export type ChatMessage = UIMessage<
  MessageMetadata,
  CustomUIDataTypes,
  ChatTools
>;

export type Attachment = {
  name: string;
  url: string;
  contentType: string;
};
