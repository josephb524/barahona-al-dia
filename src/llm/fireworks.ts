// Fireworks client: plain fetch, non-streamed, JSON mode, zod-validated.
// Same model and `thinking` setup as Jose's production apps (Interlinear Bible and
// Hearken workers): DeepSeek V4.1 Flash reasons at high effort by default; the
// Anthropic-style `thinking` block is the switch that turns it off. It is
// DeepSeek-specific, and Fireworks rejects `thinking` together with `reasoning_effort`,
// so never send both. Re-check it if FIREWORKS_MODEL is ever changed.
import type { z } from "zod";

export const FIREWORKS_URL = "https://api.fireworks.ai/inference/v1/chat/completions";
export const DEFAULT_MODEL = "accounts/fireworks/models/deepseek-v4p1-flash";

// Approximate USD per million tokens (DeepSeek V4 Flash on Fireworks, from the
// radar's model table). Used only for the per-run log and the daily safety cap.
const PRICE_IN_PER_M = 0.14;
const PRICE_OUT_PER_M = 0.28;

export type Usage = { promptTokens: number; completionTokens: number; costUsd: number };

export class LlmError extends Error {
  constructor(
    message: string,
    readonly kind: "no_key" | "http" | "timeout" | "empty" | "truncated" | "bad_json" | "schema",
  ) {
    super(message);
    this.name = "LlmError";
  }
}

export type LlmClient = {
  model: string;
  chatJson<T>(req: ChatJsonRequest<T>): Promise<{ data: T; usage: Usage }>;
};

export type ChatJsonRequest<T> = {
  system: string;
  user: string;
  schema: z.ZodType<T>;
  maxTokens: number;
  temperature?: number;
  /** Aborts the call when the whole run is out of time. */
  deadline?: AbortSignal;
  /** Per-call timeout in ms (default 60 s). */
  timeoutMs?: number;
};

export function estimateCostUsd(promptTokens: number, completionTokens: number): number {
  return (promptTokens * PRICE_IN_PER_M + completionTokens * PRICE_OUT_PER_M) / 1_000_000;
}

/** Strips a ```json fence if the model wrapped its answer in one. */
export function stripFences(raw: string): string {
  return raw.replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();
}

type FetchLike = typeof fetch;

export function createClient(
  apiKey: string | undefined,
  opts: { model?: string; fetchImpl?: FetchLike } = {},
): LlmClient {
  const model = opts.model?.trim() || DEFAULT_MODEL;
  const fetchImpl = opts.fetchImpl ?? fetch;

  async function once<T>(req: ChatJsonRequest<T>): Promise<{ data: T; usage: Usage }> {
    if (!apiKey?.trim()) throw new LlmError("FIREWORKS_API_KEY is missing", "no_key");
    const timeout = AbortSignal.timeout(req.timeoutMs ?? 60_000);
    const signal = req.deadline ? AbortSignal.any([req.deadline, timeout]) : timeout;

    let res: Response;
    try {
      res = await fetchImpl(FIREWORKS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: req.system },
            { role: "user", content: req.user },
          ],
          response_format: { type: "json_object" },
          max_tokens: req.maxTokens,
          temperature: req.temperature ?? 0.2,
          stream: false,
          thinking: { type: "disabled" },
        }),
        signal,
      });
    } catch (err) {
      const name = (err as { name?: string })?.name;
      if (name === "TimeoutError" || name === "AbortError") {
        throw new LlmError("Fireworks call timed out or the run deadline passed", "timeout");
      }
      throw new LlmError(`Fireworks request failed: ${(err as Error)?.message ?? err}`, "http");
    }

    if (!res.ok) {
      const body = (await res.text().catch(() => "")).slice(0, 300);
      throw Object.assign(new LlmError(`Fireworks HTTP ${res.status}: ${body}`, "http"), {
        status: res.status,
      });
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string | null }; finish_reason?: string }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const choice = json.choices?.[0];
    const content = choice?.message?.content ?? "";
    const promptTokens = json.usage?.prompt_tokens ?? 0;
    const completionTokens = json.usage?.completion_tokens ?? 0;
    const usage: Usage = {
      promptTokens,
      completionTokens,
      costUsd: estimateCostUsd(promptTokens, completionTokens),
    };

    if (!content.trim()) {
      throw Object.assign(new LlmError("Fireworks returned an empty answer", "empty"), { usage });
    }
    if (choice?.finish_reason === "length") {
      throw Object.assign(
        new LlmError(`Answer cut off at max_tokens (${req.maxTokens})`, "truncated"),
        { usage },
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(stripFences(content));
    } catch {
      throw Object.assign(new LlmError("Answer was not valid JSON", "bad_json"), { usage });
    }
    const checked = req.schema.safeParse(parsed);
    if (!checked.success) {
      throw Object.assign(
        new LlmError(`Answer did not match the schema: ${checked.error.message.slice(0, 300)}`, "schema"),
        { usage },
      );
    }
    return { data: checked.data, usage };
  }

  return {
    model,
    async chatJson<T>(req: ChatJsonRequest<T>) {
      try {
        return await once(req);
      } catch (err) {
        // One retry for transient failures only: network errors, 429 and 5xx, and
        // a malformed answer. Never retry once the run deadline has passed.
        const e = err as LlmError & { status?: number };
        const transient =
          (e.kind === "http" && (e.status === undefined || e.status === 429 || e.status >= 500)) ||
          e.kind === "bad_json" ||
          e.kind === "empty";
        if (!transient || req.deadline?.aborted) throw err;
        await new Promise((r) => setTimeout(r, 1500));
        return await once(req);
      }
    },
  };
}
