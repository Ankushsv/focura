import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { type, title, granularity = "flow" } = await req.json();

    if (!title || typeof title !== "string") {
      return NextResponse.json(
        { error: "A valid task title is required." },
        { status: 400 }
      );
    }

    const apiKey = process.env.CEREBRAS_API_KEY || process.env.OPENAI_API_KEY;

    // If an API key is available, attempt remote LLM decomposition
    if (apiKey) {
      try {
        if (type === "breakdown") {
          let stepCount = 5;
          let guidance = "Keep each subtask action-oriented, simple, and low-friction (especially the first few).";
          if (granularity === "nano") {
            stepCount = 3;
            guidance = "Break down into 3 ridiculously small, 2-minute physical micro-actions that require near-zero willpower to start.";
          } else if (granularity === "deep") {
            stepCount = 7;
            guidance = "Break down into 7 progressive milestone steps spanning setup, draft, deep execution, testing, and completion.";
          }

          const systemPrompt = `You are Focura's AI Executive Dysfunction Specialist for ADHD brains.
Your goal is to break down this task into exactly ${stepCount} progressive, bite-sized steps.
${guidance}
Assign an XP value (between 10 and 30) to each subtask representing dopamine rewards.

You must respond with a JSON array of objects, where each object has:
- "text": A concise, clear, and encouraging subtask title.
- "xp": An integer between 10 and 30.

Response Format:
[
  { "text": "Step description", "xp": 15 },
  ...
]
Output ONLY raw JSON. No chat wrapper, markdown quotes, or notes.`;

          const response = await fetch("https://api.cerebras.ai/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              model: process.env.CEREBRAS_MODEL || "qwen-3.8-27b",
              messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: `Break down the task: "${title}"` },
              ],
              temperature: 0.4,
              max_tokens: 1500,
            }),
          });

          if (response.ok) {
            const data = await response.json();
            const content = (data.choices?.[0]?.message?.content || "").trim();
            const cleanedJson = content
              .replace(/^```json\s*/i, "")
              .replace(/^```\s*/, "")
              .replace(/```\s*$/, "")
              .trim();

            const subtasks = JSON.parse(cleanedJson);
            if (Array.isArray(subtasks) && subtasks.length > 0) {
              return NextResponse.json({ subtasks });
            }
          }
        } else if (type === "rescue") {
          const systemPrompt = `You are Focura's ADHD Anti-Paralysis Rescue Coach.
The user is completely frozen and overwhelmed by a task.
Generate exactly ONE actionable 90-second micro-step to shatter initiation freeze.
The step must be mechanical and ridiculously easy (e.g., "Just open the document and type your name").
Limit response to one punchy sentence (max 20 words). Output ONLY the sentence.`;

          const response = await fetch("https://api.cerebras.ai/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              model: process.env.CEREBRAS_MODEL || "qwen-3.8-27b",
              messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: `I'm frozen on: "${title}"` },
              ],
              temperature: 0.7,
              max_tokens: 500,
            }),
          });

          if (response.ok) {
            const data = await response.json();
            const step = (data.choices?.[0]?.message?.content || "").trim();
            if (step) {
              return NextResponse.json({ step });
            }
          }
        }
      } catch (llmErr) {
        console.warn("LLM API call failed, delegating to client heuristic engine:", llmErr);
      }
    }

    // Signals client to use local smart heuristics
    return NextResponse.json({ fallback: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
