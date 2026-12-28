import { NextResponse } from "next/server";
import { adminAuth, db } from "@/lib/firebase/admin";

const maxAge = 60 * 60 * 24 * 5;
const options = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };

export async function POST(req: Request) {
  try {
    const { idToken } = await req.json();
    const user = await adminAuth().verifyIdToken(idToken, true);
    if (user.firebase.sign_in_provider !== "google.com" || !user.email_verified || Date.now() / 1000 - user.auth_time > 300) throw new Error();
    // No role yet: either waiting for approval or not registered.
    if (!["admin", "supervisor", "teacher", "student"].includes(user.role)) {
      return NextResponse.json({ pending: (await db().doc(`requests/${user.uid}`).get()).exists });
    }
    const res = NextResponse.json({ role: user.role });
    res.cookies.set("__session", await adminAuth().createSessionCookie(idToken, { expiresIn: maxAge * 1000 }), { ...options, maxAge });
    return res;
  } catch (e) {
    console.error("Sign-in failed", e); // full detail appears in the server logs only
    const code = (e as { code?: string }).code;
    return NextResponse.json({ error: code ?? "server-key-missing-or-invalid" }, { status: 401 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({});
  res.cookies.set("__session", "", { ...options, maxAge: 0 });
  return res;
}
