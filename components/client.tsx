"use client";
import { useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const PART = 700_000, MAX = 10_000_000;

// Sends a file in small pieces, so large files fit Firestore and hosting request limits.
export function Upload({ accept, label, record }: { accept: string; label: string; record?: boolean }) {
  const [id, setId] = useState(""), [status, setStatus] = useState(""), [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);

  async function send(file: Blob) {
    setId("");
    if (file.size > MAX) return setStatus("The file is over 10 MB.");
    const n = Math.ceil(file.size / PART);
    let current = "";
    for (let i = 0; i < n; i++) {
      setStatus(`Uploading ${i + 1}/${n}…`);
      const res = await fetch(`/api/upload?id=${current}&i=${i}&n=${n}&type=${encodeURIComponent(file.type.split(";")[0])}`, { method: "POST", body: file.slice(i * PART, (i + 1) * PART) });
      if (!res.ok) return setStatus("Upload failed. Try again.");
      current = (await res.json()).id;
    }
    setId(current); setStatus("Ready. Now press save or post.");
  }

  async function toggle() {
    if (recording) { recorder.current?.stop(); return setRecording(false); }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream), parts: Blob[] = [];
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => { stream.getTracks().forEach((t) => t.stop()); send(new Blob(parts, { type: r.mimeType })); };
      r.start(); recorder.current = r; setRecording(true); setStatus("Recording…");
    } catch { setStatus("Allow microphone access to record."); }
  }

  return (
    <div className="space-y-1 text-sm">
      <label className="block">{label}<input type="file" accept={accept} onChange={(e) => e.target.files?.[0] && send(e.target.files[0])} className="w-full rounded-lg border border-line p-2" /></label>
      {record && <button type="button" onClick={toggle} className="rounded-lg border border-primary px-3 py-1">{recording ? "Stop recording" : "Record voice"}</button>}
      <p role="status">{status}</p>
      <input type="hidden" name="fileId" value={id} />
    </div>
  );
}

export const Delete = ({ action, kind, id, page }: { action: (f: FormData) => Promise<void>; kind: string; id: string; page: string }) => (
  <form action={action} onSubmit={(e) => { if (!confirm("Delete this permanently?")) e.preventDefault(); }}>
    <input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={id} /><input type="hidden" name="page" value={page} />
    <button className="text-error underline">Delete</button>
  </form>
);

export function MonthSelect({ value }: { value: string }) {
  const router = useRouter(), path = usePathname(), params = useSearchParams();
  const now = new Date();
  const months = Array.from({ length: 13 }, (_, i) => new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1 - i, 1)));
  return (
    <select aria-label="Month" value={value} className="rounded-lg border border-line bg-white px-3 py-2"
      onChange={(e) => { const q = new URLSearchParams(params); q.set("month", e.target.value); q.delete("msg"); if (path.endsWith("attendance")) q.set("mode", "monthly"); router.push(`${path}?${q}`); }}>
      {months.map((d) => <option key={d.toISOString()} value={d.toISOString().slice(0, 7)}>{d.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}</option>)}
    </select>
  );
}

export const Line = ({ points, label }: { points: number[]; label: string }) => (
  <figure className="rounded-xl border border-line bg-white p-4">
    <figcaption className="mb-2 text-sm">{label}{points.length ? `: latest ${points[points.length - 1]}%` : ": no records yet"}</figcaption>
    <svg viewBox="-2 -4 104 48" role="img" aria-label={label} className="h-44 w-full text-primary" preserveAspectRatio="none">
      {[0, 20, 40].map((y) => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="#e3e7e2" strokeWidth="0.3" />)}
      <polyline fill="none" stroke="currentColor" strokeWidth="1" points={points.map((p, i) => `${points.length > 1 ? (i * 100) / (points.length - 1) : 50},${40 - p * 0.4}`).join(" ")} />
      {points.length === 1 && <circle cx="50" cy={40 - points[0] * 0.4} r="1" fill="currentColor" />}
    </svg>
  </figure>
);
