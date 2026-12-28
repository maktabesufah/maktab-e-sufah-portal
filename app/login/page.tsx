"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { googleSignIn } from "@/lib/firebase/client";

const field = "mt-1 w-full rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-white [color-scheme:dark] [&>option]:text-black";
const post = (url: string, body: object) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export default function Login() {
  const [account, setAccount] = useState<{ idToken: string; email: string; name: string } | null>(null);
  const [kind, setKind] = useState("student");
  const [gender, setGender] = useState("");
  const [branches, setBranches] = useState<{ id: string; name: string; gender: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { fetch("/api/register").then((r) => r.json()).then(setBranches).catch(() => {}); }, []);

  async function login() {
    setBusy(true); setMessage("");
    try {
      const google = await googleSignIn();
      const res = await post("/api/session", { idToken: google.idToken });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw { code: data.error ?? `server-error-${res.status}` };
      if (data.role) return location.assign(`/${data.role}/dashboard`);
      if (data.pending) setMessage("Your account is waiting for approval.");
      else setAccount(google);
    } catch (e) { setMessage(`Sign-in failed (${(e as { code?: string }).code ?? "unknown"}).`); }
    finally { setBusy(false); }
  }

  async function register(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (data.cnic) data.cnic = data.cnic.replace(/[\s-]/g, "");
    setBusy(true); setMessage("");
    try {
      const res = await post("/api/register", { ...data, kind, idToken: account!.idToken });
      if (!res.ok) return setMessage((await res.json().catch(() => ({}))).error ?? "Something went wrong. Try again.");
      setAccount(null); setMessage("Request sent. Sign in again after the institute approves it.");
    } catch { setMessage("Something went wrong. Try again."); }
    finally { setBusy(false); }
  }

  return (
    <main className="relative grid flex-1 place-items-center overflow-hidden bg-linear-to-br from-[#0d2e1f] via-primary to-secondary p-4 text-white">
      <div aria-hidden className="absolute -top-24 -right-16 size-96 rounded-full bg-accent/50 blur-3xl" />
      <div aria-hidden className="absolute -bottom-32 -left-20 size-112 rounded-full bg-[#f2a33c]/30 blur-3xl" />
      <div className="relative w-full max-w-md space-y-4 rounded-3xl border border-white/25 bg-white/10 p-6 shadow-2xl backdrop-blur-2xl">
        <div className="text-center">
          <Image src="/logo.png" alt="" width={104} height={104} priority className="mx-auto rounded-full ring-4 ring-white/25" />
          <h1 className="mt-3 text-2xl font-bold">Maktab-e-Sufah</h1>
          <p className="text-white/80">{account ? "Complete your registration" : "Sign in to your portal"}</p>
        </div>
        {!account ? (
          <button type="button" onClick={login} disabled={busy} className="flex w-full items-center justify-center gap-3 rounded-xl bg-white py-3 font-semibold text-ink disabled:opacity-60">
            <span aria-hidden className="text-xl font-bold text-info">G</span>{busy ? "Please wait…" : "Continue with Google"}
          </button>
        ) : (
          <form onSubmit={register} className="space-y-3">
            <p className="text-sm text-white/80">Signed in as {account.email}</p>
            <label className="block">I am a<select value={kind} onChange={(e) => setKind(e.target.value)} className={field}><option value="student">Student</option><option value="teacher">Teacher</option></select></label>
            <label className="block">Full name *<input name="name" defaultValue={account.name} required className={field} /></label>
            {kind === "student" && <>
              <label className="block">Gender *<select value={gender} onChange={(e) => setGender(e.target.value)} required className={field}><option value="">Choose…</option><option value="boys">Boy</option><option value="girls">Girl</option></select></label>
              <label className="block">Branch *<select name="branchId" required className={field}><option value="">Choose…</option>{branches.filter((b) => b.gender === gender).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
              <label className="block">CNIC / B-Form *<input name="cnic" inputMode="numeric" required className={field} /></label>
              <label className="block">Date of birth *<input name="dob" type="date" required className={field} /></label>
              <label className="block">Parent’s WhatsApp number *<input name="whatsapp" type="tel" placeholder="03XXXXXXXXX" required className={field} /></label>
              <label className="block">Parent’s Gmail *<input name="email" type="email" required className={field} /></label>
            </>}
            <button disabled={busy} className="w-full rounded-xl bg-accent py-3 font-bold text-primary disabled:opacity-60">{busy ? "Please wait…" : "Send request"}</button>
            <button type="button" onClick={() => { setAccount(null); setMessage(""); }} className="w-full underline">Use another account</button>
          </form>
        )}
        <p role="status" className="text-center text-sm">{message}</p>
      </div>
    </main>
  );
}
