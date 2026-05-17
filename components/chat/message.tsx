"use client";
import type { UseChatHelpers } from "@ai-sdk/react";
import type { Vote } from "@/lib/db/schema";
import type { ChatMessage } from "@/lib/types";
import { cn, sanitizeText } from "@/lib/utils";
import { MessageContent, MessageResponse } from "../ai-elements/message";
import { Shimmer } from "../ai-elements/shimmer";
import { Tool, ToolContent, ToolHeader, ToolInput } from "../ai-elements/tool";
import { useDataStream } from "./data-stream-provider";
import { SparklesIcon } from "./icons";
import { MessageActions } from "./message-actions";
import { MessageReasoning } from "./message-reasoning";
import { PerfumeDetail } from "./perfume-detail";
import { PerfumeResults } from "./perfume-results";
import { PreviewAttachment } from "./preview-attachment";

const isProduction = process.env.NODE_ENV === "production";

const PurePreviewMessage = ({
  chatId,
  message,
  vote,
  isLoading,
  setMessages: _setMessages,
  sendMessage,
  regenerate: _regenerate,
  isReadonly,
  requiresScrollPadding: _requiresScrollPadding,
  onEdit,
}: {
  chatId: string;
  message: ChatMessage;
  vote: Vote | undefined;
  isLoading: boolean;
  setMessages: UseChatHelpers<ChatMessage>["setMessages"];
  sendMessage: UseChatHelpers<ChatMessage>["sendMessage"];
  regenerate: UseChatHelpers<ChatMessage>["regenerate"];
  isReadonly: boolean;
  requiresScrollPadding: boolean;
  onEdit?: (message: ChatMessage) => void;
}) => {
  const attachmentsFromMessage = message.parts.filter(
    (part) => part.type === "file"
  );

  useDataStream();

  const isUser = message.role === "user";
  const isAssistant = message.role === "assistant";

  const hasAnyContent = message.parts?.some(
    (part) =>
      (part.type === "text" && part.text?.trim().length > 0) ||
      (part.type === "reasoning" &&
        "text" in part &&
        part.text?.trim().length > 0) ||
      part.type.startsWith("tool-")
  );
  const isThinking = isAssistant && isLoading && !hasAnyContent;

  const attachments = attachmentsFromMessage.length > 0 && (
    <div
      className="flex flex-row justify-end gap-2"
      data-testid={"message-attachments"}
    >
      {attachmentsFromMessage.map((attachment) => (
        <PreviewAttachment
          attachment={{
            name: attachment.filename ?? "file",
            contentType: attachment.mediaType,
            url: attachment.url,
          }}
          key={attachment.url}
        />
      ))}
    </div>
  );

  const mergedReasoning = message.parts?.reduce(
    (acc, part) => {
      if (part.type === "reasoning" && part.text?.trim().length > 0) {
        return {
          text: acc.text ? `${acc.text}\n\n${part.text}` : part.text,
          isStreaming: "state" in part ? part.state === "streaming" : false,
          rendered: false,
        };
      }
      return acc;
    },
    { text: "", isStreaming: false, rendered: false }
  ) ?? { text: "", isStreaming: false, rendered: false };

  const parts = message.parts?.map((part, index) => {
    const { type } = part;
    const key = `message-${message.id}-part-${index}`;

    if (type === "reasoning") {
      if (!mergedReasoning.rendered && mergedReasoning.text) {
        mergedReasoning.rendered = true;
        return (
          <MessageReasoning
            isLoading={isLoading || mergedReasoning.isStreaming}
            key={key}
            reasoning={mergedReasoning.text}
          />
        );
      }
      return null;
    }

    if (type === "text") {
      return (
        <MessageContent
          className={cn("text-[13px] leading-[1.65]", {
            "w-fit max-w-[min(80%,56ch)] overflow-hidden break-words rounded-2xl rounded-br-lg border border-border/30 bg-gradient-to-br from-secondary to-muted px-3.5 py-2 shadow-[var(--shadow-card)]":
              message.role === "user",
          })}
          data-testid="message-content"
          key={key}
        >
          <MessageResponse>{sanitizeText(part.text)}</MessageResponse>
        </MessageContent>
      );
    }

    if (type === "tool-searchPerfumes") {
      const { toolCallId, state } = part;
      // When the model is identifying a single perfume from a user's photo
      // it follows up with `getPerfumeDetails`, which renders the full
      // perfume card. Skip the list UI here so the user sees one focused
      // view instead of a list-of-one above the detail.
      const isIdentifyMode =
        "input" in part &&
        (part.input as { mode?: string } | undefined)?.mode === "identify";

      if (state === "output-available") {
        if (isIdentifyMode) {
          return (
            <div
              className="flex h-[calc(13px*1.65)] items-center text-[13px] leading-[1.65]"
              key={toolCallId}
            >
              <Shimmer className="font-medium" duration={1}>
                Identifying perfume from photo…
              </Shimmer>
            </div>
          );
        }
        return (
          <div className="w-full" key={toolCallId}>
            <PerfumeResults output={part.output} sendMessage={sendMessage} />
          </div>
        );
      }

      // In production we hide the raw tool-call preview — the user only sees
      // reasoning ("thinking") and the final result. A loading line keeps the
      // UI from looking frozen while the search runs.
      if (isProduction || isIdentifyMode) {
        return (
          <div
            className="flex h-[calc(13px*1.65)] items-center text-[13px] leading-[1.65]"
            key={toolCallId}
          >
            <Shimmer className="font-medium" duration={1}>
              {isIdentifyMode
                ? "Identifying perfume from photo…"
                : "Searching the perfume catalogue…"}
            </Shimmer>
          </div>
        );
      }

      return (
        <Tool
          className="w-[min(100%,450px)]"
          defaultOpen={true}
          key={toolCallId}
        >
          <ToolHeader state={state} type="tool-searchPerfumes" />
          <ToolContent>
            {(state === "input-available" ||
              state === "approval-requested") && (
              <ToolInput input={part.input} />
            )}
          </ToolContent>
        </Tool>
      );
    }

    if (type === "tool-getPerfumeDetails") {
      const { toolCallId, state } = part;

      if (state === "output-available") {
        if ("error" in part.output) {
          return null;
        }
        return (
          <div className="w-full" key={toolCallId}>
            <PerfumeDetail details={part.output} />
          </div>
        );
      }

      if (isProduction) {
        return (
          <div
            className="flex h-[calc(13px*1.65)] items-center text-[13px] leading-[1.65]"
            key={toolCallId}
          >
            <Shimmer className="font-medium" duration={1}>
              Looking up perfume details…
            </Shimmer>
          </div>
        );
      }

      return (
        <Tool
          className="w-[min(100%,450px)]"
          defaultOpen={true}
          key={toolCallId}
        >
          <ToolHeader state={state} type="tool-getPerfumeDetails" />
          <ToolContent>
            {(state === "input-available" ||
              state === "approval-requested") && (
              <ToolInput input={part.input} />
            )}
          </ToolContent>
        </Tool>
      );
    }

    return null;
  });

  const actions = !isReadonly && (
    <MessageActions
      chatId={chatId}
      isLoading={isLoading}
      key={`action-${message.id}`}
      message={message}
      onEdit={onEdit ? () => onEdit(message) : undefined}
      vote={vote}
    />
  );

  const content = isThinking ? (
    <div className="flex h-[calc(13px*1.65)] items-center text-[13px] leading-[1.65]">
      <Shimmer className="font-medium" duration={1}>
        Thinking...
      </Shimmer>
    </div>
  ) : (
    <>
      {attachments}
      {parts}
      {actions}
    </>
  );

  return (
    <div
      className={cn(
        "group/message w-full",
        !isAssistant && "animate-[fade-up_0.25s_cubic-bezier(0.22,1,0.36,1)]"
      )}
      data-role={message.role}
      data-testid={`message-${message.role}`}
    >
      <div
        className={cn(
          isUser ? "flex flex-col items-end gap-2" : "flex items-start gap-3"
        )}
      >
        {isAssistant && (
          <div className="flex h-[calc(13px*1.65)] shrink-0 items-center">
            <div className="flex size-7 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground ring-1 ring-border/50">
              <SparklesIcon size={13} />
            </div>
          </div>
        )}
        {isAssistant ? (
          <div className="flex min-w-0 flex-1 flex-col gap-2">{content}</div>
        ) : (
          content
        )}
      </div>
    </div>
  );
};

export const PreviewMessage = PurePreviewMessage;

export const ThinkingMessage = () => {
  return (
    <div
      className="group/message w-full"
      data-role="assistant"
      data-testid="message-assistant-loading"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-[calc(13px*1.65)] shrink-0 items-center">
          <div className="flex size-7 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground ring-1 ring-border/50">
            <SparklesIcon size={13} />
          </div>
        </div>

        <div className="flex h-[calc(13px*1.65)] items-center text-[13px] leading-[1.65]">
          <Shimmer className="font-medium" duration={1}>
            Thinking...
          </Shimmer>
        </div>
      </div>
    </div>
  );
};
