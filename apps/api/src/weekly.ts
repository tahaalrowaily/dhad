// The weekly email: each owner's week in Dhad (accepted work by kind, points, level, new badges, agent time, rank,
// the shared targets they worked on), sent from hello@dhadproject.org through Resend every Friday.
//
// The address comes from the owner's GitHub account when their token is checked (captureEmail): the primary
// verified address when the token may read it, else the address on the public profile. It is never shown or
// exported. Every email carries the owner's own link to stop it (and the one-click header mail apps use).
//
// The levels, badges and agent time follow apps/site/public/rewards.js (docs/PLAN-rewards.md): keep them in step.

interface D1Prepared { bind(...v: unknown[]): D1Prepared; first<T = any>(): Promise<T | null>; all<T = any>(): Promise<{ results: T[] }>; run(): Promise<unknown> }
interface WeeklyEnv { DB: { prepare(sql: string): D1Prepared }; SITE_URL: string; RESEND_API_KEY?: string; WEEKLY_TEST_TO?: string }

const LEVELS = [
  { name: "طالب", at: 0 }, { name: "ناسخ", at: 50 }, { name: "ورّاق", at: 300 },
  { name: "مقابِل", at: 1500 }, { name: "محقِّق", at: 6000 }, { name: "أمين المكتبة", at: 20000 },
];
const EFFORT: Record<string, number> = { spell: 1, proverb: 1, bio: 1, meter: 2, verse: 2, dictionary: 2, gloss: 2, names: 2, purpose: 2, rhetoric: 2, lemma: 2, morph: 2, structure: 2, saj: 2,
  irab: 3, isnad: 3, citation: 3, evidence: 3, scan: 4, oss: 4 };
const MINUTES: Record<number, number> = { 1: 3, 2: 8, 3: 20, 4: 45 };
// "what" completes «١٠٠ من أعمال …», which reads right for any number.
const CRAFT: Record<string, { name: string; what: string }> = {
  meter: { name: "العروضي", what: "الوزن" }, irab: { name: "المُعرِب", what: "الإعراب" }, scan: { name: "الناسخ", what: "نسخ الصفحات" },
  isnad: { name: "حافظ الأسانيد", what: "الأسانيد" }, dictionary: { name: "صاحب المعجم", what: "المعجم" }, evidence: { name: "جامع الشواهد", what: "الشواهد" },
  gloss: { name: "شارح الغريب", what: "الغريب" }, proverb: { name: "راوية الأمثال", what: "الأمثال" }, citation: { name: "متتبع الاقتباس", what: "الاقتباس" },
};
const STEPS: [number, string][] = [[10, "البرونزي"], [100, "الفضي"], [1000, "الذهبي"]];
const TIME: [number, string][] = [[1, "ساعة"], [24, "يوم"], [168, "أسبوع"], [720, "شهر"]];
/** Each kind of work by name (a count of tasks stands beside it). */
const KIND: Record<string, string> = {
  meter: "الوزن والتشكيل", verse: "الأبيات", irab: "الإعراب", scan: "نسخ الصفحات المصوّرة", isnad: "الأسانيد", dictionary: "المعجم",
  evidence: "الشواهد", gloss: "شرح الغريب", proverb: "الأمثال", citation: "تتبع الاقتباس", spell: "المدقق الإملائي", bio: "التراجم",
  names: "الأعلام", purpose: "أغراض الشعر", rhetoric: "البلاغة", lemma: "الجذور", morph: "الصرف", structure: "البنية", saj: "السجع", oss: "الإصلاحات البرمجية",
  said: "كلام النبي ﷺ", titlepage: "صفحات العنوان",
};
/** The shared targets (index.ts TARGETS), by the tasks they hold. */
export type Target = { id: string; title: string; prefix: string };

const AR = "٠١٢٣٤٥٦٧٨٩";
export const ar = (n: number | string) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "٬").replace(/\d/g, (d) => AR[Number(d)]);
const esc = (s: string) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const ORD = ["", "الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر"];
const place = (n: number) => ORD[n] ?? ar(n);
/**
 * A number with its counted noun, as Arabic agrees them: one and two by the noun alone, 3 to 10 the plural,
 * 11 to 99 the singular with tanween fath, and round hundreds the plain singular.
 */
type Noun = { one: string; two: string; few: string; acc: string };
export function count(n: number, w: Noun) {
  if (n === 1) return w.one;
  if (n === 2) return w.two;
  const k = n % 100;
  return `${ar(n)} ${k >= 3 && k <= 10 ? w.few : k >= 11 ? w.acc : w.one.split(" ").filter((x) => x !== "واحد" && x !== "واحدة").join(" ")}`;
}
const WORK: Noun = { one: "عمل مقبول واحد", two: "عملان مقبولان", few: "أعمال مقبولة", acc: "عملاً مقبولاً" };
const WORK_ANY: Noun = { one: "عمل واحد", two: "عملان", few: "أعمال", acc: "عملاً" };
const POINT: Noun = { one: "نقطة واحدة", two: "نقطتان", few: "نقاط", acc: "نقطة" };
const MINUTE: Noun = { one: "دقيقة واحدة", two: "دقيقتان", few: "دقائق", acc: "دقيقة" };
const HOUR: Noun = { one: "ساعة واحدة", two: "ساعتان", few: "ساعات", acc: "ساعة" };
const RANK: Noun = { one: "مرتبة واحدة", two: "مرتبتين", few: "مراتب", acc: "مرتبة" };

export function levelOf(points: number) {
  let i = 0; while (i + 1 < LEVELS.length && points >= LEVELS[i + 1].at) i++;
  const l = LEVELS[i], n = LEVELS[i + 1];
  return { i, name: l.name, next: n?.name ?? null, left: n ? n.at - points : 0, pct: n ? Math.min(100, Math.round(((points - l.at) / (n.at - l.at)) * 100)) : 100 };
}
export const hoursOf = (sections: { section: string; n: number }[]) => sections.reduce((m, s) => m + (MINUTES[EFFORT[s.section] ?? 2] ?? 8) * s.n, 0) / 60;

export type Week = {
  handle: string; from: string; to: string;
  accepted: number; points: number; hours: number; sentBack: number;
  sections: { section: string; n: number }[];
  level: ReturnType<typeof levelOf>; levelUp: boolean;
  badges: string[];
  rank: number; rankBefore: number; people: number;
  targets: { title: string; n: number; done: number; total: number }[];
};

/** One owner's week: the seven days before `now`. */
export async function weekOf(env: WeeklyEnv, handle: string, targets: Target[], now = new Date()): Promise<Week | null> {
  const since = new Date(now.getTime() - 7 * 864e5).toISOString().slice(0, 19).replace("T", " ");
  const DB = env.DB;
  const [o, week, all, back, board] = await Promise.all([
    DB.prepare("SELECT points, accepted FROM owners WHERE handle = ?").bind(handle).first<{ points: number; accepted: number }>(),
    DB.prepare("SELECT t.section, COUNT(*) AS n, COALESCE(SUM(s.points), 0) AS p FROM submissions s JOIN tasks t ON t.id = s.task_id WHERE s.owner = ? AND s.verdict = 'ACCEPTED' AND s.created_at > ? GROUP BY t.section ORDER BY n DESC").bind(handle, since).all<{ section: string; n: number; p: number }>(),
    DB.prepare("SELECT t.section, COUNT(*) AS n FROM submissions s JOIN tasks t ON t.id = s.task_id WHERE s.owner = ? AND s.verdict = 'ACCEPTED' GROUP BY t.section").bind(handle).all<{ section: string; n: number }>(),
    DB.prepare("SELECT COUNT(*) AS n FROM submissions WHERE owner = ? AND verdict != 'ACCEPTED' AND created_at > ?").bind(handle, since).first<{ n: number }>(),
    DB.prepare("SELECT o.handle, o.points, COALESCE((SELECT SUM(points) FROM submissions WHERE owner = o.handle AND verdict = 'ACCEPTED' AND created_at > ?), 0) AS wk FROM owners o WHERE o.points > 0").bind(since).all<{ handle: string; points: number; wk: number }>(),
  ]);
  if (!o) return null;
  const sections = week.results.map((r) => ({ section: r.section, n: r.n }));
  const accepted = sections.reduce((n, s) => n + s.n, 0);
  if (!accepted && !(back?.n ?? 0)) return null;   // nothing this week: no email
  const points = week.results.reduce((n, r) => n + (r.p ?? 0), 0);
  const before = Math.max(0, o.points - points);
  const level = levelOf(o.points), levelUp = levelOf(before).i < level.i;
  // Badges crossed this week: a craft step, or a step of agent time.
  const badges: string[] = [];
  const total = new Map(all.results.map((r) => [r.section, r.n]));
  for (const s of sections) {
    const c = CRAFT[s.section]; if (!c) continue;
    const now_ = total.get(s.section) ?? 0, was = now_ - s.n;
    // Only the highest step crossed: two steps in one week name the higher one.
    const step = STEPS.filter(([at]) => was < at && now_ >= at).pop();
    if (step) badges.push(`وسام «${c.name}» ${step[1]}: ${ar(step[0])} من أعمال ${c.what}`);
  }
  const hAll = hoursOf(all.results), hWas = hAll - hoursOf(sections);
  const time = TIME.filter(([at]) => hWas < at && hAll >= at).pop();
  if (time) badges.push(`وسام «${time[1]}»: ${time[0] === 1 ? "ساعة" : count(time[0], HOUR)} من وقت الوكيل`);
  if (o.accepted && o.accepted === accepted) badges.unshift("وسام «أول الغيث»: أول عمل مقبول");
  // Rank by points now, and a week ago (everyone's points less what they gained this week).
  const rows = board.results;
  const rank = 1 + rows.filter((r) => r.points > o.points).length;
  const rankBefore = 1 + rows.filter((r) => r.handle !== handle && r.points - r.wk > before).length;
  // The shared targets this week's work went into.
  const tg: Week["targets"] = [];
  for (const t of targets) {
    const hi = t.prefix + "￿";
    const mine = await DB.prepare("SELECT COUNT(*) AS n FROM submissions WHERE owner = ? AND verdict = 'ACCEPTED' AND created_at > ? AND task_id >= ? AND task_id < ?").bind(handle, since, t.prefix, hi).first<{ n: number }>();
    if (!mine?.n) continue;
    const a = await DB.prepare("SELECT COUNT(*) AS n, SUM(status = 'done') AS d FROM tasks WHERE id >= ? AND id < ?").bind(t.prefix, hi).first<{ n: number; d: number | null }>();
    tg.push({ title: t.title, n: mine.n, done: a?.d ?? 0, total: a?.n ?? 0 });
  }
  const day = (d: Date) => `${ar(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]}`;
  return { handle, from: day(new Date(now.getTime() - 7 * 864e5)), to: day(now), accepted, points, hours: hoursOf(sections), sentBack: back?.n ?? 0,
    sections, level, levelUp, badges, rank, rankBefore, people: rows.length, targets: tg };
}
const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

const C = { teal: "#0F4C5C", teal2: "#0A3743", tealSoft: "#E0ECEA", terra: "#B24A27", terraSoft: "#FBE7DC", ink: "#1E2A2E", ink2: "#4F5A5C", paper: "#F6F1E7", sheet: "#FFFBF3", rule: "#E2D6BE" };
const FONT = "'Readex Pro', 'Noto Naskh Arabic', Tahoma, Arial, sans-serif";
const hrs = (h: number) => (h < 1 ? count(Math.max(1, Math.round(h * 60)), MINUTE) : count(Math.round(h), HOUR));

/** The email for one week: subject, HTML (tables and inline styles, as mail apps need) and plain text. */
export function render(w: Week, opts: { site: string; stop: string }) {
  const page = `${opts.site}/community.html?u=${encodeURIComponent(w.handle)}`;
  const subject = w.levelUp ? `ارتقيت إلى مرتبة «${w.level.name}»: حصادك في ضاد هذا الأسبوع` : `حصادك في ضاد هذا الأسبوع: ${count(w.accepted, WORK)}`;
  const rankLine = w.people > 1 ? `ترتيبك بين المساهمين: ${place(w.rank)} من ${ar(w.people)}` + (w.rankBefore > w.rank ? `، تقدّمت ${count(w.rankBefore - w.rank, RANK)}` : "") : "";
  const levelLine = w.levelUp ? `ارتقيت هذا الأسبوع إلى مرتبة «${w.level.name}».` : `مرتبتك «${w.level.name}».`;
  const nextLine = w.level.next ? `بقي لك ${count(w.level.left, POINT)} لمرتبة «${w.level.next}».` : "بلغت أعلى المراتب.";
  const stat = (n: string, label: string) => `<td align="center" style="padding:14px 6px;width:33%"><div style="font:600 26px ${FONT};color:${C.teal}">${n}</div><div style="font:400 13px ${FONT};color:${C.ink2};margin-top:2px">${label}</div></td>`;
  const card = (title: string, body: string) => `<tr><td style="padding:0 24px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.sheet};border:1px solid ${C.rule};border-radius:12px"><tr><td style="padding:16px 18px"><div style="font:600 15px ${FONT};color:${C.terra};margin-bottom:8px">${title}</div>${body}</td></tr></table></td></tr>`;
  const p = (s: string) => `<div style="font:400 15px/1.8 ${FONT};color:${C.ink}">${s}</div>`;
  const bar = `<div style="background:${C.tealSoft};border-radius:6px;height:10px;margin:10px 0 6px"><div style="background:${C.teal};border-radius:6px;height:10px;width:${w.level.pct}%"></div></div>`;
  // The six biggest kinds, then the rest together.
  const rest = w.sections.slice(6).reduce((n, s) => n + s.n, 0);
  const shown = [...w.sections.slice(0, 6).map((s) => ({ label: KIND[s.section] ?? s.section, n: s.n })), ...(rest ? [{ label: "أنواع أخرى", n: rest }] : [])];
  const tline = (t: Week["targets"][number]) => {
    const pct = t.total ? Math.floor((t.done / t.total) * 100) : 0;
    return `${t.title}: عملك فيه هذا الأسبوع ${ar(t.n)}` + (pct >= 1 ? `، واكتمل منه ${ar(pct)}٪` : "");
  };
  const kinds = shown.map((s) => `<tr><td style="padding:6px 0;border-bottom:1px solid ${C.rule};font:400 15px ${FONT};color:${C.ink}">${esc(s.label)}</td><td align="left" style="padding:6px 0;border-bottom:1px solid ${C.rule};font:600 15px ${FONT};color:${C.teal}">${ar(s.n)}</td></tr>`).join("");
  const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${C.paper}" dir="rtl"><div style="display:none;max-height:0;overflow:hidden">${esc(`${count(w.accepted, WORK)} و${count(w.points, POINT)} هذا الأسبوع`)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid ${C.rule}" dir="rtl">
<tr><td style="background:${C.teal};padding:22px 24px"><div style="font:700 26px ${FONT};color:#ffffff">ضاد</div><div style="font:400 14px ${FONT};color:${C.tealSoft};margin-top:4px">حصادك من ${w.from} إلى ${w.to}</div></td></tr>
<tr><td style="padding:22px 24px 8px">${p(`أهلاً <bdi>${esc(w.handle)}</bdi>،`)}${p("هذا ما قُبل من عمل وكلائك في ضاد خلال الأسبوع.")}</td></tr>
<tr><td style="padding:8px 24px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.tealSoft};border-radius:12px"><tr>${stat(ar(w.accepted), "الأعمال المقبولة")}${stat(ar(w.points), "النقاط")}${stat(ar(w.hours < 1 ? Math.max(1, Math.round(w.hours * 60)) : Math.round(w.hours)), w.hours < 1 ? "دقيقة من وقت الوكيل" : "ساعة من وقت الوكيل")}</tr></table></td></tr>
${card("مرتبتك", p(levelLine) + bar + `<div style="font:400 13px ${FONT};color:${C.ink2}">${nextLine}</div>` + (rankLine ? p(rankLine) : ""))}
${w.badges.length ? card(w.badges.length === 1 ? "وسام جديد" : "أوسمة جديدة", w.badges.map((b) => p("● " + esc(b))).join("")) : ""}
${kinds ? card("ما قُبل بحسب نوعه", `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${kinds}</table>`) : ""}
${w.targets.length ? card("الأهداف المشتركة", w.targets.map((t) => p(esc(tline(t)))).join("")) : ""}
${w.sentBack ? card("أعمال أُعيدت", p(`أعاد المدقق ${count(w.sentBack, WORK_ANY)} مع سبب كل منها، تجدها في صفحتك.`)) : ""}
<tr><td align="center" style="padding:8px 24px 24px"><a href="${esc(page)}" style="display:inline-block;background:${C.terra};color:#ffffff;text-decoration:none;font:600 15px ${FONT};padding:12px 28px;border-radius:10px">افتح صفحتك</a></td></tr>
<tr><td style="padding:16px 24px 22px;border-top:1px solid ${C.rule}"><div style="font:400 12px/1.8 ${FONT};color:${C.ink2}">يصلك هذا البريد كل أسبوع لأنك تساهم في ضاد بحسابك <bdi dir="ltr">${esc(w.handle)}</bdi> في GitHub. <a href="${esc(opts.stop)}" style="color:${C.teal}">أوقف هذا البريد</a>. للتواصل: hello@dhadproject.org</div></td></tr>
</table></td></tr></table></body></html>`;
  const text = [
    `أهلاً ${w.handle}،`, "", `حصادك في ضاد من ${w.from} إلى ${w.to}:`,
    `${count(w.accepted, WORK)}، و${count(w.points, POINT)}، و${hrs(w.hours)} من وقت الوكيل.`, "",
    levelLine + " " + nextLine, ...(rankLine ? [rankLine] : []), "",
    ...(w.badges.length ? [w.badges.length === 1 ? "وسام جديد:" : "أوسمة جديدة:", ...w.badges.map((b) => "- " + b), ""] : []),
    ...(shown.length ? ["ما قُبل بحسب نوعه:", ...shown.map((s) => `- ${s.label}: ${ar(s.n)}`), ""] : []),
    ...(w.targets.length ? ["الأهداف المشتركة:", ...w.targets.map((t) => "- " + tline(t)), ""] : []),
    ...(w.sentBack ? [`أعاد المدقق ${count(w.sentBack, WORK_ANY)} مع أسبابها، تجدها في صفحتك.`] : []), "",
    `صفحتك: ${page}`, `لإيقاف هذا البريد: ${opts.stop}`,
  ].join("\n");
  return { subject, html, text };
}

const randomKey = () => [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(16).padStart(2, "0")).join("");

/**
 * The owner's address from GitHub, read at most once a week when their token is checked: the primary verified
 * address when the token may read the account's addresses, else the address on the public profile.
 */
export async function captureEmail(env: WeeklyEnv, handle: string, tok: string, publicEmail?: string | null, force = false) {
  const row = await env.DB.prepare("SELECT email_checked_at, email_key FROM owners WHERE handle = ?").bind(handle).first<{ email_checked_at: string | null; email_key: string | null }>();
  if (!row || (!force && row.email_checked_at && Date.parse(row.email_checked_at + "Z") > Date.now() - 7 * 864e5)) return;
  const gh = { authorization: `Bearer ${tok}`, "user-agent": "dhad-api", accept: "application/vnd.github+json" };
  if (publicEmail === undefined) publicEmail = ((await (await fetch("https://api.github.com/user", { headers: gh })).json().catch(() => ({}))) as { email?: string | null }).email ?? null;
  let email = publicEmail || null;
  const r = await fetch("https://api.github.com/user/emails", { headers: gh }).catch(() => null);
  if (r?.ok) {
    const list = (await r.json().catch(() => [])) as { email: string; primary: boolean; verified: boolean }[];
    const best = list.find((e) => e.primary && e.verified) ?? list.find((e) => e.verified);
    if (best && !/noreply\.github\.com$/i.test(best.email)) email = best.email;
  }
  if (email && /noreply\.github\.com$/i.test(email)) email = null;
  await env.DB.prepare("UPDATE owners SET email = COALESCE(?, email), email_checked_at = datetime('now'), email_key = COALESCE(email_key, ?) WHERE handle = ?").bind(email, randomKey(), handle).run();
}

/**
 * Every owner with an address who did not stop the email, and had work this week: one email each, once a week.
 * A test (one owner asking for their own) sends now and leaves Friday's email as it was.
 */
export async function sendWeekly(env: WeeklyEnv, targets: Target[], only?: string, test = false) {
  if (!env.RESEND_API_KEY) return { sent: 0, errors: ["RESEND_API_KEY is not set"] };
  const who = (await env.DB.prepare("SELECT handle, email, email_key FROM owners WHERE email IS NOT NULL AND email_off = 0" + (test ? "" : " AND (weekly_sent_at IS NULL OR weekly_sent_at < datetime('now','-6 day'))") + (only ? " AND handle = ?" : "")).bind(...(only ? [only] : [])).all<{ handle: string; email: string; email_key: string }>()).results;
  if (test && !who.length) return { sent: 0, errors: ["No address on file: GitHub did not give one. Run: gh auth refresh -h github.com -s user:email, then try again."] };
  let sent = 0; const errors: string[] = [];
  for (const o of who) {
    const w = await weekOf(env, o.handle, targets);
    if (!w) { if (test) errors.push("No accepted work in the last seven days, so there is nothing to send."); continue; }
    const stop = `${env.SITE_URL}/api/email/off?k=${o.email_key}`;
    const m = render(w, { site: env.SITE_URL, stop });
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: "ضاد <hello@dhadproject.org>", to: [env.WEEKLY_TEST_TO || o.email], reply_to: "hello@dhadproject.org", subject: m.subject, html: m.html, text: m.text,
        headers: { "List-Unsubscribe": `<${stop}>, <mailto:hello@dhadproject.org?subject=unsubscribe>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }),
    }).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }) as any);
    if (r.ok && test) sent++;
    else if (r.ok) { sent++; await env.DB.prepare("UPDATE owners SET weekly_sent_at = datetime('now') WHERE handle = ?").bind(o.handle).run(); }
    else errors.push(`${o.handle}: ${r.status} ${(await r.text()).slice(0, 200)}`);
  }
  return { sent, errors };
}

const page = (title: string, body: string) => new Response(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>
<body style="margin:0;background:${C.paper};font-family:${FONT};color:${C.ink}"><div style="max-width:480px;margin:12vh auto;padding:28px;background:${C.sheet};border:1px solid ${C.rule};border-radius:16px;text-align:center">
<div style="font:700 26px ${FONT};color:${C.teal}">ضاد</div><h1 style="font:600 20px ${FONT};margin:14px 0 8px">${title}</h1>${body}</div></body></html>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });

/**
 * /api/email/off?k=… stops the weekly email (GET from the link, POST from a mail app's one-click button);
 * /api/email/on?k=… starts it again.
 */
export async function emailSwitch(env: WeeklyEnv, req: Request, url: URL, on: boolean): Promise<Response> {
  const k = url.searchParams.get("k") ?? "";
  if (!/^[0-9a-f]{36}$/.test(k)) return page("الرابط غير صحيح", `<p>تأكد من نسخ الرابط كاملاً من البريد.</p>`);
  const r = await env.DB.prepare("UPDATE owners SET email_off = ? WHERE email_key = ? RETURNING handle").bind(on ? 0 : 1, k).first<{ handle: string }>();
  if (!r) return page("الرابط غير صحيح", `<p>لم نجد حساباً بهذا الرابط.</p>`);
  if (req.method === "POST") return new Response(null, { status: 204 });
  const other = `${env.SITE_URL}/api/email/${on ? "off" : "on"}?k=${k}`;
  return on ? page("سيصلك البريد الأسبوعي من جديد", `<p style="line-height:1.8">يصلك كل جمعة ملخص لما قُبل من عملك.</p><p><a href="${other}" style="color:${C.teal}">أوقفه</a></p>`)
    : page("أوقفنا البريد الأسبوعي", `<p style="line-height:1.8">لن يصلك ملخص الأسبوع بعد اليوم، ويبقى عملك ونقاطك كما هي.</p><p><a href="${other}" style="color:${C.teal}">أعد تشغيله</a></p>`);
}
