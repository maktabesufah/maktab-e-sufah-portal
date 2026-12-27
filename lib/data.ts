import "server-only";
import nodemailer from "nodemailer";
import { db, sessionUser } from "@/lib/firebase/admin";
import type { Role } from "@/lib/nav";

export type Row = Record<string, any> & { id: string }; // Firestore documents are untyped
const DEFAULT_COURSES = ["Qaida (Hisa-e-Awal)", "Qaida (Hisa-e-Dom)", "Quran", "Dawat", "Fiqa", "Quran (Tarjuma)"];
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());

export async function all(name: string, field?: string, value?: string): Promise<Row[]> {
  const ref = db().collection(name);
  const snap = await (field ? ref.where(field, "==", value) : ref).get();
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
}
export const courses = async () => [...DEFAULT_COURSES, ...(await all("courses")).map((c) => c.title as string).filter((t) => t && !DEFAULT_COURSES.includes(t))];

// Who is asking, and which branch they are limited to. Always read on the server.
export async function me() {
  const user = await sessionUser();
  if (!user) throw new Error("Not signed in");
  const role = user.role as Role;
  const cnic = (user.cnic as string) ?? "";
  const doc = role === "teacher" ? `teachers/${user.uid}` : role === "student" ? `students/${cnic}` : null;
  const data: Record<string, any> = doc ? (await db().doc(doc).get()).data() ?? {} : {};
  return { uid: user.uid, email: user.email, role, cnic, data, branch: doc ? (data.branchId as string) ?? "none" : null };
}

// Links an uploaded file to what it belongs to. Only the uploader can attach it, once.
export async function attach(id: string, uid: string, branch: string | null, course = "") {
  const ref = db().doc(`files/${id || "none"}`), f = (await ref.get()).data();
  if (!f || f.owner !== uid || !f.done || f.attached) return null;
  await ref.update({ attached: true, branch, course });
  return { id, type: f.type as string };
}
export const month = (m?: string) => (/^\d{4}-\d{2}$/.test(m ?? "") ? m! : today().slice(0, 7));
export const monthName = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
export const days = (m: string) => Array.from({ length: new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate() }, (_, i) => `${m}-${String(i + 1).padStart(2, "0")}`);

// GR numbers count separately for boys and girls: 0001, 0002, …
export async function assignGr(cnic: string) {
  await db().runTransaction(async (t) => {
    const ref = db().doc(`students/${cnic}`), s = (await t.get(ref)).data();
    if (!s || s.gr) return;
    const gender = (await t.get(db().doc(`branches/${s.branchId}`))).data()?.gender;
    if (!gender) return;
    const counter = db().doc(`counters/gr_${gender}`), next = ((await t.get(counter)).data()?.n ?? 0) + 1;
    t.set(counter, { n: next });
    t.update(ref, { gr: String(next).padStart(4, "0") });
  });
}

// Gmail to parents. Does nothing until GMAIL_USER and GMAIL_APP_PASSWORD are set.
export async function notify(students: Row[], subject: string, text: string) {
  const { GMAIL_USER: user, GMAIL_APP_PASSWORD: pass } = process.env;
  const bcc = students.map((s) => s.email).filter(Boolean);
  if (!user || !pass || !bcc.length) return "Saved. Email not sent.";
  try {
    await nodemailer.createTransport({ service: "gmail", auth: { user, pass } }).sendMail({ from: user, bcc, subject, text });
    return "Saved and emailed to parents.";
  } catch { return "Saved, but the email failed."; }
}
