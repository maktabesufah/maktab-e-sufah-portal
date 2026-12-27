import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const [role, email] = process.argv.slice(2);
if (!["admin", "supervisor"].includes(role) || !email?.includes("@")) {
  console.error("Usage: npm run add -- admin|supervisor you@gmail.com"); process.exit(1);
}
initializeApp({ credential: cert("serviceAccount.json") });
const address = email.toLowerCase();
const user = await getAuth().getUserByEmail(address).catch(() => getAuth().createUser({ email: address, emailVerified: true }));
await getAuth().setCustomUserClaims(user.uid, { role });
console.log(`${role} ready: ${address}. Sign in with "Continue with Google".`);
