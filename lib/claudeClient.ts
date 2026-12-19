// Thin wrapper around the Claude API (Messages API), used to replicate the
// transcript/notes-reading judgment that's otherwise done manually in a
// Claude Code session. Requires ANTHROPIC_API_KEY — throws
// ClaudeNotConfiguredError if missing, rather than silently skipping or
// falling back to a weaker keyword heuristic.

export class ClaudeNotConfiguredError extends Error {
  constructor() {
    super("Claude API is not connected yet — set ANTHROPIC_API_KEY in Vercel's environment variables.");
    this.name = "ClaudeNotConfiguredError";
  }
}

function getKey(): string {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new ClaudeNotConfiguredError();
  return key;
}

/**
 * Sends a single-turn prompt to Claude and returns the raw text response.
 * Used for structured analysis tasks (see analyzeLead.ts /
 * checkVendorEligibility.ts) where the prompt asks for a strict JSON
 * reply — callers are responsible for parsing/validating that JSON.
 */
export async function askClaude(prompt: string): Promise<string> {
  const apiKey = getKey();

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-5-5",
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Claude API error ${res.status}: ${body.slice(0, 300)}`);
  }

  const data = await res.json();
  const text = data?.content?.find((b: { type: string }) => b.type === "text")?.text;
  if (typeof text !== "string") {
    throw new Error("Claude API returned no text content.");
  }
  return text;
}

/** Extracts the first {...} JSON object from a Claude text response. */
export function extractJson<T>(text: string): T {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error(`No JSON object found in Claude response: ${text.slice(0, 200)}`);
  return JSON.parse(match[0]) as T;
}
