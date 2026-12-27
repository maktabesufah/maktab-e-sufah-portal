import { getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, inMemoryPersistence, setPersistence, signInWithPopup } from "firebase/auth";

// Web config is public by design. Access is controlled by Auth and security rules.
const app = getApps()[0] ?? initializeApp({
  apiKey: "AIzaSyCHO6rvDSM1MoPlV7E7B3YguXt-Xd1HGZs",
  authDomain: "maktabesufahportal.firebaseapp.com",
  projectId: "maktabesufahportal",
  storageBucket: "maktabesufahportal.firebasestorage.app",
  messagingSenderId: "992499501106",
  appId: "1:992499501106:web:a8746ae9804a11f39e542b",
});

export async function googleSignIn() {
  const auth = getAuth(app);
  await setPersistence(auth, inMemoryPersistence);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const { user } = await signInWithPopup(auth, provider);
  return { idToken: await user.getIdToken(), email: user.email ?? "", name: user.displayName ?? "" };
}
