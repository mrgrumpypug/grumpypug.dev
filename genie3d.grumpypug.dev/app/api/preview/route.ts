import { env } from "cloudflare:workers";
import { questions } from "../../fields";

const reply = (status: number, message: string) =>
  Response.json({ message }, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && new URL(request.url).origin !== origin) return reply(403, "Please use the form on this page.");
  const type = request.headers.get("content-type")?.split(";")[0];
  if (type !== "application/json" && type !== "application/x-www-form-urlencoded") return reply(415, "Unsupported form encoding.");
  if (Number(request.headers.get("content-length")) > 16384) return reply(413, "Request too long.");
  const text = await request.text();
  if (text.length > 16384) return reply(413, "Request too long.");
  let data;
  try { data = type === "application/json" ? JSON.parse(text) : Object.fromEntries(new URLSearchParams(text)); } catch { return reply(400, "Could not read the form."); }
  if (!data || typeof data !== "object" || Array.isArray(data)) return reply(400, "Invalid form.");
  const field = (key: string) => typeof data[key] === "string" ? data[key].trim() : "";
  const name = field("name"), email = field("email").toLowerCase(), notes = field("notes");
  if (!name || name.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || notes.length > 1500 || !questions.every(q => q.options.some(option => option === field(q.key)))) {
    return reply(422, "Check your name, email and dropdown selections.");
  }
  try {
    const { DB } = env as unknown as { DB: D1Database };
    await DB.prepare(`INSERT INTO preview_requests (name,email,role,source,use_case,collaboration,notes)
      VALUES (?,?,?,?,?,?,?) ON CONFLICT(email) DO NOTHING`)
      .bind(name, email, field("role"), field("source"), field("useCase"), field("collaboration"), notes).run();
    return reply(200, "Request received.");
  } catch {
    return reply(503, "Your request couldn’t be saved. Please try again.");
  }
}
