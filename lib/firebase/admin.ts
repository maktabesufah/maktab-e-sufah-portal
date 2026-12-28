import "server-only";
import { existsSync } from "node:fs";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

// Local: serviceAccount.json in the project folder. Hosting (Vercel): environment variables.
const credential = () => {
  if (existsSync("serviceAccount.json")) return cert("serviceAccount.json");
  // Easiest on Vercel: the whole key file pasted into one variable.
  if (process.env.FIREBASE_SERVICE_ACCOUNT) return cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT));
  return cert({
    projectId: "maktabesufahportal",
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL?.trim(),
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.trim().replace(/^"|",?$/g, "").replace(/\\n/g, "\n"),
  });
};
const app = () => getApps()[0] ?? initializeApp({ credential: credential() });
export const adminAuth = () => getAuth(app());
export const db = () => getFirestore(app());

export async function sessionUser() {
  const cookie = (await cookies()).get("__session")?.value;
  // checkRevoked = true also rejects disabled (suspended) accounts.
  return cookie ? adminAuth().verifySessionCookie(cookie, true).catch(() => null) : null;
}

export async function requireRole(role: string) {
  const user = await sessionUser();
  if (!user) redirect("/login");
  if (user.role !== role) redirect(`/${user.role}/dashboard`);
  return user;
}
