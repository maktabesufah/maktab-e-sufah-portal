import { NextResponse } from "next/server";
import { z } from "zod";
import { adminAuth, db } from "@/lib/firebase/admin";

const common = { idToken: z.string(), name: z.string().trim().min(2).max(80) };
const body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("student"), cnic: z.string().regex(/^\d{13}$/), dob: z.iso.date(), branchId: z.string().regex(/^\w+$/), whatsapp: z.string().regex(/^(\+?92|0)3\d{9}$/), email: z.email(), ...common }),
  z.object({ kind: z.literal("teacher"), ...common }),
]);
const fail = (error: string) => NextResponse.json({ error }, { status: 400 });

export async function GET() {
  const snap = await db().collection("branches").get();
  return NextResponse.json(snap.docs.map((d) => ({ id: d.id, name: d.data().name, gender: d.data().gender })));
}

export async function POST(req: Request) {
  const input = body.safeParse(await req.json().catch(() => null));
  if (!input.success) return fail("Check the details. Use a number like 03001234567.");
  const { idToken, ...data } = input.data;
  const user = await adminAuth().verifyIdToken(idToken, true).catch(() => null);
  if (!user || user.firebase.sign_in_provider !== "google.com" || !user.email_verified || user.role) return fail("Sign in with Google again.");
  if ((await db().collection("requests").count().get()).data().count >= 500) return fail("Registration is busy. Contact the office.");
  if (data.kind === "student") {
    if (!(await db().doc(`branches/${data.branchId}`).get()).exists) return fail("Choose a branch.");
    const [student, waiting] = await Promise.all([db().doc(`students/${data.cnic}`).get(), db().collection("requests").where("cnic", "==", data.cnic).get()]);
    if (student.exists || waiting.docs.some((d) => d.id !== user.uid)) return fail("This CNIC is already registered. Contact the office.");
  }
  await db().doc(`requests/${user.uid}`).set(data.kind === "student" ? data : { ...data, email: user.email });
  return NextResponse.json({});
}
