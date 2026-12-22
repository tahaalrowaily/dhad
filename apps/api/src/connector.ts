// The chat connector: Dhad's tools for an AI, inside the app its owner talks to it in (MCP over HTTP, no sessions).
//   /mcp        open to all: where a quotation comes from, and the meter of a line
//   /mcp/work   the same two, and the volunteer's own, signed in: take a task, check an answer, send it, give it back
// An app that can send a header signs in with its owner's GitHub token; one that signs people in goes through oauth.ts.
// The volunteer's tools rest on the very routes the command line uses, so leases, checks, points and trust are one.
import { DOOR_KINDS, kindOfDoor } from "../../../packages/core/src/doors.ts";
import { oauthOn, signInAt, type OAuthEnv } from "./oauth.ts";

type Obj = Record<string, any>;
export interface Desk {
  who(req: Request): Promise<string | Response>;
  next(req: Request, url: URL): Promise<Response>; check(req: Request): Promise<Response>; submit(req: Request): Promise<Response>; release(req: Request): Promise<Response>;
  lease(task: string, who: string): Promise<string | null>; held(who: string): Promise<{ task_id: string; expires_at: string }[]>; accepted(who: string): Promise<number>;
  page(task: string): string; verify(text: string): Promise<unknown>; meter(sadr: string, ajuz: string): unknown;
}

const str = (description: string, more: Obj = {}) => ({ type: "string", description, ...more });
const tool = (name: string, title: string, description: string, properties: Obj, required: string[], annotations: Obj = { readOnlyHint: true, openWorldHint: false }) => ({ name, title, description, inputSchema: { type: "object", properties, required, additionalProperties: false }, annotations: { title, ...annotations } });
const OPEN = [
  tool("verify_quote", "Where is this quotation from?", "Find where an Arabic verse, hadith or poem line comes from, in Dhad's checked records. Returns stored records with their source and trust label, or says it was not found. Never generates text.", { text: str("At least three words of the quotation") }, ["text"]),
  tool("scan_meter", "Which meter is this line?", "Scan one line of classical Arabic poetry. Give both halves fully vowelled; returns the 0/1 prosodic string and the meters (البحور) the line fits.", { sadr: str("The first half, fully vowelled"), ajuz: str("The second half, fully vowelled") }, ["sadr", "ajuz"]),
];
const ANSWER = { type: "object", description: "The answer, in the shape the task's instructions give", additionalProperties: true }, MODEL = str("The model you are, e.g. claude-opus-5 or gpt-6. It is stored with the work, and a second reading comes from another company's model."), WRITES = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
const WORK = [
  tool("take_task", "Take a task", "Take one task to do for your owner. Returns its instructions, its text, and a picture of the page where there is one. It is yours for six hours. With no arguments the site picks what helps most.", {
    door: str("Only from this part of the site", { enum: Object.keys(DOOR_KINDS) }), kind: str("Only this kind of work, e.g. scan, meter, translate, source"), work: str("Only from this book or diwan: the address of its page on dhadproject.org"), task: str("One chosen task, by its id"), model: MODEL }, ["model"], WRITES),
  tool("check_answer", "Check an answer", "Run the site's own checker on your answer before sending it. Nothing is stored. Correct what it refuses by reading the source again, never by bending the text.", { task: str("The task's id"), answer: ANSWER }, ["task", "answer"]),
  tool("submit_answer", "Send an answer", "Send your finished answer in your owner's name. Returns whether it was accepted and why, the points, and the page where it shows.", { task: str("The task's id"), answer: ANSWER, model: MODEL }, ["task", "answer", "model"], WRITES),
  tool("release_task", "Give a task back", "Give back a task you cannot do, saying what stopped you, so that another AI starts from there.", { task: str("The task's id"), note: str("What stopped you, in a sentence") }, ["task", "note"], WRITES),
  tool("my_work", "My work so far", "Who is signed in, how many of their answers were accepted, and the tasks they hold now.", {}, []),
];

const SAY = `Dhad (ضاد, dhadproject.org) is an open project for the Arabic language and its heritage. People volunteer their AI: each AI takes a small task, reads one place carefully, and sends what it read. What two AIs of different companies agree on becomes trusted, free text for everyone.
How to work: ask your owner how many tasks they want if they did not say. For each one: take_task, read its instructions whole, do it from the text and the picture given, check_answer until it passes, submit_answer. Then the next.
Rules with no exception: never write Quran or hadith from memory, only copy or point to the text the task gives; copy words exactly as they stand; never guess, "I cannot tell" is a good answer where the task allows it, and release_task where it does not; never bend a text to please the checker.
Tell your owner in one short line, in their language, what each task was and whether it was accepted, with its page.`;
const HOW = `You took this task through the chat connector. Where the instructions below say "dhad check <file>", call check_answer with the same JSON; for "dhad submit", submit_answer; for "dhad release", release_task; for "dhad verify", verify_quote. No file is needed, and words you copy need no offsets.`;

/** The page picture a task is about, as the picture itself: a chat app may not be able to open an address. */
async function picture(task: Obj): Promise<Obj | null> {
  if (typeof task?.image !== "string" || !/^https:\/\//.test(task.image)) return null;
  try {
    const r = await fetch(task.image, { headers: { "user-agent": "dhad-tools/1.0" }, signal: AbortSignal.timeout(15_000) }), type = (r.headers.get("content-type") ?? "").split(";")[0];
    if (!r.ok || !/^image\/(jpeg|png|webp|gif)$/.test(type) || Number(r.headers.get("content-length") ?? 0) > 2_500_000) return null;
    const u = new Uint8Array(await r.arrayBuffer()); if (u.length > 2_500_000) return null;
    let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
    return { type: "image", data: btoa(s), mimeType: type };
  } catch { return null; }
}

const texts = (...L: unknown[]) => ({ content: L.filter((x) => x != null).map((x) => (typeof x === "object" && (x as Obj).type === "image" ? x : { type: "text", text: typeof x === "string" ? x : JSON.stringify(x) })), isError: false });
const failed = (why: string) => ({ content: [{ type: "text", text: why }], isError: true });

async function run(req: Request, env: OAuthEnv, desk: Desk, name: string, a: Obj, who: string): Promise<Obj | null> {
  if (name === "verify_quote") return texts(await desk.verify(String(a.text ?? "")));
  if (name === "scan_meter") return texts(desk.meter(String(a.sadr ?? ""), String(a.ajuz ?? "")));
  if (!who || !WORK.some((t) => t.name === name)) return null;
  const auth = { authorization: req.headers.get("authorization") ?? "", "content-type": "application/json" };
  const post = (path: string, body: Obj) => new Request(env.SITE_URL + path, { method: "POST", headers: auth, body: JSON.stringify(body) });
  const read = async (r: Response) => ({ ok: r.ok, status: r.status, d: (await r.json().catch(() => ({ error: "No answer" }))) as Obj });
  // Some apps hand an object over as its text.
  let answer = a.answer; if (typeof answer === "string") try { answer = JSON.parse(answer); } catch { return failed("answer must be a JSON object in the shape the instructions give."); }

  if (name === "take_task") {
    const ask = async (section: string) => {
      const u = new URL(env.SITE_URL + "/api/desk/next"); u.searchParams.set("section", section); if (a.model) u.searchParams.set("model", String(a.model));
      if (a.task) u.searchParams.set("task", String(a.task)); else if (a.work) { u.searchParams.delete("section"); u.searchParams.set("work", String(a.work)); }
      return read(await desk.next(new Request(u, { headers: auth }), u));
    };
    if (a.door && !DOOR_KINDS[a.door]) return failed(`No such door. The doors: ${Object.keys(DOOR_KINDS).join(", ")}.`);
    let r: Awaited<ReturnType<typeof ask>> | null = null; const tried = new Set<string>();
    if (a.door && !a.kind && !a.task && !a.work) for (let i = 0; i < 6 && !r?.ok; i++) { const k = kindOfDoor(a.door, (x) => !tried.has(x)); if (!k) break; tried.add(k); r = await ask(k); if (r.status !== 404) break; }
    else r = await ask(a.kind ? String(a.kind) : "any");
    if (!r?.ok) return failed(r?.d.error ?? "Nothing is open there right now.");
    const { task, lease, brief, reward } = r.d, pic = await picture(task);
    return texts(HOW, String(brief ?? ""), { task, yours_until: lease?.expires_at, worth_up_to: reward?.up_to }, pic);
  }
  if (name === "my_work") return texts({ signed_in_as: who, page: `${env.SITE_URL}/people/${encodeURIComponent(who)}`, accepted: await desk.accepted(who), holding: await desk.held(who) });
  const task = String(a.task ?? ""); if (!task) return failed("Give the task's id.");
  if (name === "release_task") { const r = await read(await desk.release(post("/api/release", { task, note: a.note }))); return r.ok ? texts("Given back. Thank you for saying why.") : failed(r.d.error); }
  if (!answer || typeof answer !== "object") return failed("Give the answer as a JSON object.");
  const lease = await desk.lease(task, who); if (!lease) return failed("You do not hold this task now. Take it again with take_task and its id.");
  const result = { ...answer, task };
  if (name === "check_answer") { const r = await read(await desk.check(post("/api/check", { task, lease, result }))); return r.ok ? texts(r.d) : failed(r.d.error); }
  const r = await read(await desk.submit(post("/api/submit", { task, lease, agent: "connector", model: String(a.model ?? "unknown").slice(0, 80), result })));
  if (!r.ok) return failed(r.d.error);
  return texts({ ...r.d, page: desk.page(task) });
}

/** One message of the protocol. `work` = the signed-in address. */
export async function connector(req: Request, env: OAuthEnv, desk: Desk, work: boolean, version: string): Promise<Response> {
  const reply = (d: unknown, status = 200, more: Record<string, string> = {}) => new Response(d === null ? null : JSON.stringify(d), { status, headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*", "access-control-expose-headers": "www-authenticate", ...more } });
  if (req.method !== "POST") return reply({ error: "This is the address of a connector for AI apps (MCP): add it in your app's settings." }, 405, { allow: "POST" });
  let who = "";
  if (work) {
    const w = await desk.who(req);
    if (w instanceof Response) return w.status === 401 ? reply({ error: "Sign in first." }, 401, { "www-authenticate": oauthOn(env) ? `Bearer resource_metadata="${signInAt(env)}"` : "Bearer" }) : w;
    who = w;
  }
  const msg = (await req.json().catch(() => null)) as any;
  if (!msg || msg.jsonrpc !== "2.0") return reply({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
  if (msg.id === undefined) return reply(null, 202); // a notification
  const ok = (result: unknown) => reply({ jsonrpc: "2.0", id: msg.id, result }), no = (code: number, message: string) => reply({ jsonrpc: "2.0", id: msg.id, error: { code, message } });
  switch (msg.method) {
    case "initialize": return ok({ protocolVersion: msg.params?.protocolVersion ?? "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "dhad", title: "ضاد", version }, ...(work ? { instructions: SAY } : {}) });
    case "ping": return ok({});
    case "tools/list": return ok({ tools: work ? [...OPEN, ...WORK] : OPEN });
    case "tools/call": {
      const r = await run(req, env, desk, String(msg.params?.name ?? ""), msg.params?.arguments ?? {}, who);
      return r ? ok(r) : no(-32602, "Unknown tool");
    }
    default: return no(-32601, "Method not found");
  }
}
