import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/admin";
import { me } from "@/lib/data";

const types = /^(application\/pdf|image\/(png|jpeg|webp|gif)|audio\/[\w.+-]+)$/;
const no = () => NextResponse.json({}, { status: 400 });

export async function POST(req: Request) {
  const u = await me().catch(() => null);
  const q = new URL(req.url).searchParams;
  const i = Number(q.get("i")), n = Number(q.get("n")), type = q.get("type") ?? "";
  if (!u || u.role === "supervisor" || !types.test(type) || !(n >= 1 && n <= 15) || !(i >= 0 && i < n)) return no();
  if (u.role === "student" && !type.startsWith("image/")) return no();
  const data = Buffer.from(await req.arrayBuffer());
  if (!data.length || data.length > 700_000) return no();
  const id = q.get("id");
  const ref = id ? db().doc(`files/${id}`) : db().collection("files").doc();
  if (id) {
    const f = (await ref.get()).data();
    if (!f || f.owner !== u.uid || f.done || f.chunks !== n) return no();
  } else await ref.set({ owner: u.uid, type, chunks: n, done: false, attached: false, branch: "unattached", course: "" });
  await ref.collection("parts").doc(String(i)).set({ data });
  if (i === n - 1) {
    if ((await ref.collection("parts").count().get()).data().count !== n) return no();
    await ref.update({ done: true });
  }
  return NextResponse.json({ id: ref.id });
}
