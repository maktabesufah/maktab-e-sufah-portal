"use server";
import { redirect } from "next/navigation";
import { adminAuth, db } from "@/lib/firebase/admin";
import { all, courses, me, notify, attach, assignGr, today } from "@/lib/data";
import type { Role } from "@/lib/nav";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim().slice(0, 1000);
async function only(...roles: Role[]) { const u = await me(); if (!roles.includes(u.role)) throw new Error("Not allowed"); return u; }
const done = (role: Role, page: string, msg: string): never => redirect(`/${role}/${page}?msg=${encodeURIComponent(msg)}`);

export async function decide(f: FormData) {
  const u = await only("admin", "teacher");
  const uid = text(f, "uid"), ref = db().doc(`requests/${uid}`), r = (await ref.get()).data();
  if (!r || (u.branch && r.branchId !== u.branch)) done(u.role, "approvals", "That request is no longer available.");
  const req = r!;
  if (text(f, "choice") === "approve") {
    if (req.kind === "teacher") {
      const branchId = text(f, "branchId");
      if (u.role !== "admin" || !branchId) done(u.role, "approvals", "The admin must choose a branch for the teacher.");
      await db().doc(`teachers/${uid}`).set({ name: req.name, email: req.email, branchId });
    } else {
      await db().doc(`students/${req.cnic}`).set({ name: req.name, dob: req.dob, branchId: req.branchId, whatsapp: req.whatsapp ?? "", email: req.email ?? "", status: "active", uid }, { merge: true });
      await assignGr(req.cnic);
    }
    await adminAuth().setCustomUserClaims(uid, req.kind === "teacher" ? { role: "teacher" } : { role: "student", cnic: req.cnic });
  } else {
    await adminAuth().deleteUser(uid).catch((e) => { if (e.code !== "auth/user-not-found") throw e; });
  }
  await ref.delete();
  done(u.role, "approvals", "Done.");
}

export async function saveBranch(f: FormData) {
  await only("admin");
  const branch = { name: text(f, "name"), location: text(f, "location"), gender: text(f, "gender") };
  if (!branch.name || !branch.location || !["boys", "girls"].includes(branch.gender)) done("admin", "branches", "Fill all three fields.");
  const old = (await all("branches", "name", branch.name))[0];
  await (old ? db().doc(`branches/${old.id}`) : db().collection("branches").doc()).set(branch);
  done("admin", "branches", "Branch saved. Make sure it has at least one teacher.");
}

export async function updateStudent(f: FormData) {
  const u = await only("admin", "teacher");
  const ref = db().doc(`students/${text(f, "id")}`), s = (await ref.get()).data();
  if (!s || (u.branch && s.branchId !== u.branch)) throw new Error("Not allowed");
  const course = text(f, "course");
  if (course && !(await courses()).includes(course)) throw new Error("Unknown course");
  await ref.update({ course });
  await assignGr(ref.id);
  done(u.role, "students", "Student updated.");
}

export async function addCourse(f: FormData) {
  await only("admin");
  const title = text(f, "title").replace(/\//g, "-");
  if (title && !(await courses()).includes(title)) await db().collection("courses").add({ title });
  done("admin", "courses", "Course added to every branch.");
}

export async function uploadBook(f: FormData) {
  const u = await only("admin", "teacher");
  const course = text(f, "course"), kind = text(f, "kind") === "ebook" ? "ebook" : "slo";
  if (!(await courses()).includes(course)) done(u.role, "courses", "Choose a course.");
  const file = await attach(text(f, "fileId"), u.uid, null, course);
  if (file?.type !== "application/pdf") done(u.role, "courses", "Choose a PDF and wait for it to upload.");
  await db().doc(`slos/${encodeURIComponent(course)}`).set({ [kind]: file!.id }, { merge: true });
  done(u.role, "courses", "Uploaded.");
}

export async function addSchedule(f: FormData) {
  await only("admin");
  const branchId = text(f, "branchId"), details = text(f, "details"), date = text(f, "date"), start = text(f, "start"), end = text(f, "end");
  if (!branchId || !details || !date.startsWith(today().slice(0, 7)) || !start || end <= start) done("admin", "schedule", "Choose a date in this month and an end time after the start.");
  await db().collection("schedules").add({ branchId, details, date, start, end });
  done("admin", "schedule", await notify(await all("students", "branchId", branchId), "Maktab-e-Sufah schedule", `${date}, ${start} to ${end}: ${details}`));
}

export async function addNotice(f: FormData) {
  const u = await only("admin", "teacher");
  const branchId = u.branch ?? text(f, "branchId"), body = text(f, "body"), id = text(f, "fileId");
  if (!branchId || branchId === "none" || (!body && !id)) done(u.role, "notices", "Add text, an image or a voice note.");
  const file = id ? await attach(id, u.uid, branchId) : null;
  await db().collection("notices").add({ branchId, body, fileId: file?.id ?? "", type: file?.type ?? "", at: Date.now() });
  done(u.role, "notices", await notify(await all("students", "branchId", branchId), "Maktab-e-Sufah notice", body || "A new notice is in the portal."));
}

// Only teachers change attendance and fees. Admin and supervisor view them.
export async function saveAttendance(f: FormData) {
  const u = await only("teacher");
  const branch = u.branch!, date = text(f, "date");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today()) throw new Error("Invalid date");
  const batch = db().batch();
  for (const s of await all("students", "branchId", branch)) {
    const status = text(f, `s_${s.id}`);
    if (!["pending", "present", "absent", "leave"].includes(status)) continue;
    const ref = db().doc(`attendance/${branch}_${date}_${s.id}`), old = (await ref.get()).data();
    if ((old?.status ?? "pending") === status) continue;
    if (status === "pending") batch.delete(ref);
    else batch.set(ref, { cnic: s.id, branchId: branch, date, status, markedBy: u.uid });
    batch.set(db().collection("auditLogs").doc(), { actor: u.uid, record: ref.path, from: old?.status ?? "pending", to: status, at: Date.now() });
  }
  await batch.commit();
  redirect(`/teacher/attendance?mode=daily&date=${date}&msg=Saved.`);
}

export async function saveFees(f: FormData) {
  const u = await only("teacher");
  const m = text(f, "month");
  if (!/^\d{4}-\d{2}$/.test(m)) throw new Error("Invalid month");
  const changed = [];
  for (const s of await all("students", "branchId", u.branch!)) {
    const amount = Number(text(f, `a_${s.id}`)) || 0, status = text(f, `s_${s.id}`) === "paid" ? "paid" : "pending";
    const ref = db().doc(`fees/${s.id}_${m}`), old = (await ref.get()).data();
    if (old ? old.amount === amount && old.status === status : !amount && status === "pending") continue;
    await ref.set({ cnic: s.id, branchId: u.branch, month: m, amount, status });
    await db().collection("auditLogs").add({ actor: u.uid, record: ref.path, from: old ?? null, to: { amount, status }, at: Date.now() });
    changed.push(s);
  }
  const result = changed.length ? await notify(changed, "Maktab-e-Sufah fee", `The fee record for ${m} was updated. Please check the portal.`) : "No changes.";
  redirect(`/teacher/fees?month=${m}&msg=${encodeURIComponent(result)}`);
}

export async function savePhoto(f: FormData) {
  const u = await me();
  if (u.role === "supervisor") throw new Error("View only");
  const file = await attach(text(f, "fileId"), u.uid, u.branch);
  if (file?.type.startsWith("image/")) await db().doc(`profiles/${u.uid}`).set({ photo: file.id });
  done(u.role, "profile", file ? "Photo saved." : "Choose an image and wait for it to upload.");
}

export async function remove(f: FormData) {
  await only("admin");
  const kind = text(f, "kind"), id = text(f, "id"), page = text(f, "page");
  if (!["branches", "students", "teachers", "courses", "notices", "schedules", "slos", "requests"].includes(kind) || !id || id.includes("/")) throw new Error("Not allowed");
  if (kind === "branches" && ((await all("students", "branchId", id)).length || (await all("teachers", "branchId", id)).length)) done("admin", page, "Delete or move this branch’s students and teachers first.");
  if (kind === "students" || kind === "teachers") {
    const uid = kind === "students" ? (await db().doc(`students/${id}`).get()).data()?.uid : id;
    if (uid) await adminAuth().deleteUser(uid).catch((e) => { if (e.code !== "auth/user-not-found") throw e; });
    if (kind === "students") for (const c of ["attendance", "fees"]) for (const r of await all(c, "cnic", id)) await db().doc(`${c}/${r.id}`).delete();
  }
  await db().doc(`${kind}/${id}`).delete();
  done("admin", page, "Deleted.");
}
