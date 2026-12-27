import { db } from "@/lib/firebase/admin";
import { me } from "@/lib/data";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await me().catch(() => null);
  const ref = db().doc(`files/${(await params).id}`);
  const f = u && (await ref.get()).data();
  const allowed = u && f?.done && (f.owner === u.uid || (f.attached
    && (!u.branch || !f.branch || f.branch === u.branch)
    && (u.role !== "student" || !f.course || f.course === u.data.course)));
  if (!allowed) return new Response("Not found", { status: 404 });
  let i = 0;
  const stream = new ReadableStream({
    async pull(c) {
      if (i >= f.chunks) return c.close();
      c.enqueue(new Uint8Array((await ref.collection("parts").doc(String(i++)).get()).data()!.data));
    },
  });
  return new Response(stream, { headers: { "Content-Type": f.type, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=300" } });
}
