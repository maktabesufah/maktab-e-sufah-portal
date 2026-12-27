/* eslint-disable @next/next/no-img-element */
import { notFound } from "next/navigation";
import { Field, Select, Table, button, input } from "@/components/admin";
import { db, requireRole } from "@/lib/firebase/admin";
import { all, courses, me, today, month, monthName, days, type Row } from "@/lib/data";
import { Donut } from "@/components/ui";
import { Upload, Delete, MonthSelect, Line } from "@/components/client";
import { nav, type Role } from "@/lib/nav";
import * as act from "../actions";

const box = "grid items-end gap-3 rounded-xl border border-line bg-white p-4 md:grid-cols-3";
const opts = (list: string[]) => list.map((x) => ({ id: x, name: x }));
const Wa = ({ s, text }: { s: Row; text: string }) => s.whatsapp
  ? <a className="underline" target="_blank" rel="noreferrer" href={`https://wa.me/${s.whatsapp.replace(/^\+/, "").replace(/^0/, "92")}?text=${encodeURIComponent(text)}`}>WhatsApp {s.name}</a> : null;

export default async function Page({ params, searchParams }: { params: Promise<{ role: string; section: string }>; searchParams: Promise<Record<string, string>> }) {
  const { role: r, section } = await params;
  const role = r as Role;
  const item = nav[role]?.find((i) => i[0] === section);
  if (!item) notFound();
  await requireRole(role);
  const [u, query, allBranches, list] = await Promise.all([me(), searchParams, all("branches"), courses()]);
  const branches = u.branch ? allBranches.filter((b) => b.id === u.branch) : allBranches;
  const bName = (id: string) => allBranches.find((b) => b.id === id)?.name ?? "—";
  const branchOptions = branches.map((b) => ({ ...b, name: `${b.name} (${b.gender ?? "set gender"})` }));
  const scoped = (name: string) => (u.branch ? all(name, "branchId", u.branch) : all(name));
  const students = role === "student" ? [] : await scoped("students");
  const admin = role === "admin", staff = admin || role === "teacher";
  const { q = "", branch = "", course = "", date = today(), msg, mode = "daily" } = query;
  const m = month(query.month), chosen = u.branch ?? (branch || branches[0]?.id || "none");
  const del = (kind: string, id: string) => admin && <Delete action={act.remove} kind={kind} id={id} page={section} />;
  const branchPick = !u.branch && <Select label="Branch" name="branch" rows={branchOptions} value={chosen} />;
  const download = (type: string) => <a href={`/api/export?type=${type}&month=${m}&branch=${chosen}`} download className={button}>Download spreadsheet</a>;
  const percent = (list: Row[]) => { const p = list.filter((a) => a.status === "present").length, t = p + list.filter((a) => a.status === "absent").length; return t ? Math.round((p / t) * 100) : 0; };
  let view: React.ReactNode = null;

  if (section === "dashboard") {
    const att = (await (role === "student" ? all("attendance", "cnic", u.cnic) : scoped("attendance"))).filter((a) => a.date.startsWith(m));
    const fees = (await (role === "student" ? all("fees", "cnic", u.cnic) : scoped("fees"))).filter((f) => f.month === m);
    if (role === "student") view = <Table head={["GR number", "Branch", "Course", "Present", "Absent", "Leave", "Fee"]} rows={[[u.data.gr ?? "—", bName(u.branch!), u.data.course || "Not assigned", ...["present", "absent", "leave"].map((v) => att.filter((a) => a.status === v).length), fees[0]?.status ?? "pending"]]} />;
    else {
      const teachers = await scoped("teachers");
      view = <>
        {!u.branch && <a href={`/api/export?month=${m}`} download className={button}>Download {monthName(m)} spreadsheet</a>}
        <Table head={["Branch", "Students", "Teachers", "Attendance", "Fees paid"]} rows={branches.map((b) => [b.name, students.filter((s) => s.branchId === b.id).length,
          teachers.filter((t) => t.branchId === b.id).length || <b key={b.id} className="text-error">No teacher</b>, `${percent(att.filter((a) => a.branchId === b.id))}%`, fees.filter((f) => f.branchId === b.id && f.status === "paid").length])} />
      </>;
    }
  } else if (section === "approvals") {
    const reqs = await scoped("requests");
    view = <Table head={["Name", "Type", "CNIC or email", "Branch", "Action"]} rows={reqs.map((x) => [x.name, x.kind ?? "student", x.cnic ?? x.email, x.kind === "teacher" ? "Choose below" : bName(x.branchId),
      <form key={x.id} action={act.decide} className="flex flex-wrap items-end gap-2"><input type="hidden" name="uid" value={x.id} />{x.kind === "teacher" && <Select label="" name="branchId" rows={branchOptions} />}<button name="choice" value="approve" className={button}>Approve</button><button name="choice" value="reject" className="text-error underline">Reject</button></form>])} />;
  } else if (section === "branches") {
    view = <>
      {admin && <form action={act.saveBranch} className={box}><Field label="Name" name="name" /><Field label="Location" name="location" /><Select label="Gender" name="gender" rows={[{ id: "boys", name: "Boys" }, { id: "girls", name: "Girls" }]} required /><button className={button}>Save branch</button></form>}
      <Table head={["Name", "Location", "Gender", ""]} rows={branches.map((b) => [b.name, b.location, b.gender, del("branches", b.id)])} />
    </>;
  } else if (section === "students") {
    const shown = students.filter((s) => (!branch || s.branchId === branch) && (!course || s.course === course) && `${s.name} ${s.gr ?? ""} ${s.id}`.toLowerCase().includes(q.toLowerCase()));
    view = <>
      <form className={box}><label className="text-sm">Search<input name="q" defaultValue={q} className={input} /></label>
        <Select label="Branch" name="branch" rows={branchOptions} value={branch} /><Select label="Course" name="course" rows={opts(list)} value={course} /><button className={button}>Filter</button></form>
      <Table head={["GR", "Name", "Branch", "Course", "Parent", ""]} rows={shown.map((s) => [s.gr ?? "—", s.name, bName(s.branchId),
        staff ? <form key={s.id} action={act.updateStudent} className="flex flex-wrap items-end gap-2"><input type="hidden" name="id" value={s.id} /><Select label="" name="course" rows={opts(list)} value={s.course} /><button className={button}>Save</button></form> : s.course || "—",
        <Wa key="w" s={s} text="Assalam-o-Alaikum, this is Maktab-e-Sufah." />, del("students", s.id)])} />
    </>;
  } else if (section === "teachers") {
    const teachers = await all("teachers");
    view = <Table head={["Name", "Email", "Branch", ""]} rows={teachers.map((t) => [t.name, t.email, bName(t.branchId), del("teachers", t.id)])} />;
  } else if (section === "courses") {
    const books = await all("slos"), added = await all("courses");
    const link = (id: string) => id ? <a className="underline" target="_blank" href={`/api/file/${id}`}>Open PDF</a> : "Not uploaded";
    view = <>
      {admin && <form action={act.addCourse} className={box}><Field label="New course" name="title" /><button className={button}>Add to all branches</button></form>}
      {staff && <form action={act.uploadBook} className={box}><Select label="Course" name="course" rows={opts(list)} required /><Select label="Type" name="kind" rows={[{ id: "slo", name: "SLOs" }, { id: "ebook", name: "E-book" }]} required /><Upload accept="application/pdf" label="PDF (up to 10 MB)" /><button className={button}>Save</button></form>}
      <Table head={["Course", "SLOs", "E-book", ""]} rows={(role === "student" ? list.filter((c) => c === u.data.course) : list).map((c) => {
        const b = books.find((x) => x.id === encodeURIComponent(c)), extra = added.find((x) => x.title === c);
        return [c, link(b?.slo), link(b?.ebook), <span key={c} className="flex gap-3">{extra && del("courses", extra.id)}{b && admin && <>Files: {del("slos", b.id)}</>}</span>];
      })} />
    </>;
  } else if (section === "attendance" && role === "student") {
    const att = (await all("attendance", "cnic", u.cnic)).filter((a) => a.date.startsWith(m)).sort((a, b) => a.date.localeCompare(b.date));
    view = <>
      <Line label="Attendance percentage through the month" points={att.map((_, i) => percent(att.slice(0, i + 1)))} />
      <Table head={["Date", "Status"]} rows={days(m).map((d) => [d, att.find((a) => a.date === d)?.status ?? "pending"])} />
      <p className="rounded-xl border border-line bg-white p-4 font-semibold">Total days: {att.length} · Total present: {att.filter((a) => a.status === "present").length} · Total absent: {att.filter((a) => a.status === "absent").length} · Total leave: {att.filter((a) => a.status === "leave").length}</p>
    </>;
  } else if (section === "attendance") {
    const att = await all("attendance", "branchId", chosen), mine = students.filter((s) => s.branchId === chosen);
    const inMonth = att.filter((a) => a.date.startsWith(m));
    const status = (id: string, d: string) => att.find((a) => a.cnic === id && a.date === d)?.status ?? "pending";
    view = <>
      <form className={box}>{branchPick}<Select label="View" name="mode" rows={[{ id: "daily", name: "Daily" }, { id: "monthly", name: "Monthly" }]} value={mode} />
        {mode === "daily" && <label className="text-sm">Date<input type="date" name="date" defaultValue={date} max={today()} className={input} /></label>}<input type="hidden" name="month" value={m} /><button className={button}>Show</button></form>
      {download("attendance")}
      {mode === "monthly" ? <>
        <Line label="Daily attendance percentage" points={days(m).filter((d) => inMonth.some((a) => a.date === d)).map((d) => percent(inMonth.filter((a) => a.date === d)))} />
        <p className="text-sm text-muted">P present, A absent, L leave, – pending</p>
        {(() => {
          const ids = new Set(mine.map((s) => s.id)), rows = inMonth.filter((a) => ids.has(a.cnic));
          const classDays = new Set(rows.map((a) => a.date)).size;
          const count = (v: string) => rows.filter((a) => a.status === v).length;
          return <Donut total={classDays} label="Total days" parts={[["Present", count("present")], ["Absent", count("absent")], ["Leave", count("leave")], ["Pending", Math.max(classDays * mine.length - rows.length, 0)]]} />;
        })()}
        <Table wide head={["Name", ...days(m).map((d) => d.slice(8)), "Total days", "Total present", "Total absent", "Total leave"]} rows={mine.map((s) => [s.name,
          ...days(m).map((d) => ({ present: "P", absent: "A", leave: "L", pending: "–" } as Record<string, string>)[status(s.id, d)]),
          new Set(inMonth.filter((a) => mine.some((x) => x.id === a.cnic)).map((a) => a.date)).size,
          ...["present", "absent", "leave"].map((v) => days(m).filter((d) => status(s.id, d) === v).length)])} />
      </> : <form key={date} action={act.saveAttendance} className="space-y-3">
        <input type="hidden" name="date" value={date} />
        <Table head={["GR", "Name", "Attendance"]} rows={mine.map((s) => [s.gr, s.name, role === "teacher" ? <span key={s.id} className="flex flex-wrap gap-3 capitalize">{["pending", "present", "absent", "leave"].map((v) => <label key={v}><input type="radio" name={`s_${s.id}`} value={v} defaultChecked={status(s.id, date) === v} /> {v}</label>)}</span> : status(s.id, date)])} />
        {role === "teacher" && <button className={button}>Submit attendance</button>}
      </form>}
    </>;
  } else if (section === "schedule") {
    const rows = (await scoped("schedules")).filter((x) => x.date?.startsWith(today().slice(0, 7))).sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`));
    const span = days(today().slice(0, 7));
    view = <>
      {admin && <form action={act.addSchedule} className={box}><Select label="Branch" name="branchId" rows={branchOptions} required />
        <label className="text-sm">Date<input type="date" name="date" min={span[0]} max={span[span.length - 1]} required className={input} /></label><Field label="Start time" name="start" type="time" /><Field label="End time" name="end" type="time" /><Field label="Details" name="details" /><button className={button}>Add</button></form>}
      <Table head={["Date", "Time", "Branch", "Details", "Parents", ""]} rows={rows.map((x) => [x.date, `${x.start} – ${x.end}`, bName(x.branchId), x.details,
        admin ? <details key={x.id}><summary>WhatsApp</summary>{students.filter((s) => s.branchId === x.branchId).map((s) => <p key={s.id}><Wa s={s} text={`${x.date} ${x.start}: ${x.details}`} /></p>)}</details> : "—", del("schedules", x.id)])} />
    </>;
  } else if (section === "notices") {
    const notices = (await scoped("notices")).sort((a, b) => b.at - a.at);
    view = <>
      {staff && <form action={act.addNotice} className={box}>{!u.branch && <Select label="Branch" name="branchId" rows={branchOptions} required />}<label className="text-sm">Text<textarea name="body" className={input} /></label><Upload accept="image/*,audio/*" label="Image or voice (up to 10 MB)" record /><button className={button}>Post notice</button></form>}
      {notices.map((n, i) => <article key={n.id} className="space-y-2 rounded-xl border border-line bg-white p-4">
        <p className="text-sm text-muted">{bName(n.branchId)} · {new Date(n.at).toLocaleDateString("en-GB", { timeZone: "Asia/Karachi" })}</p><p className="whitespace-pre-wrap">{n.body}</p>
        {n.type.startsWith("image/") && <img src={`/api/file/${n.fileId}`} alt="Notice attachment" className="max-w-full rounded-lg" />}
        {n.type.startsWith("audio/") && <audio controls src={`/api/file/${n.fileId}`} />}
        {del("notices", n.id)}
        {staff && i === 0 && <div className="flex flex-wrap gap-3">{students.filter((s) => s.branchId === n.branchId).map((s) => <Wa key={s.id} s={s} text={n.body || "A new notice is in the portal."} />)}</div>}
      </article>)}
    </>;
  } else if (section === "fees") {
    if (role === "student") {
      const own = (await all("fees", "cnic", u.cnic)).find((f) => f.month === m);
      view = <Table head={["Month", "Amount", "Status"]} rows={[[monthName(m), own?.amount ?? "—", own?.status ?? "pending"]]} />;
    } else {
      const fees = (await all("fees", "branchId", chosen)).filter((f) => f.month === m), mine = students.filter((s) => s.branchId === chosen);
      view = <>
        {!u.branch && <form className={box}>{branchPick}<input type="hidden" name="month" value={m} /><button className={button}>Show</button></form>}
        {download("fees")}
        <form key={m} action={act.saveFees} className="space-y-3"><input type="hidden" name="month" value={m} />
          <Table head={["GR", "Name", "Amount (Rs)", "Status", "Parent"]} rows={mine.map((s) => {
            const f = fees.find((x) => x.cnic === s.id), now = f?.status ?? "pending";
            return [s.gr, s.name, role === "teacher" ? <input key="a" type="number" min={0} name={`a_${s.id}`} aria-label={`Amount for ${s.name}`} defaultValue={f?.amount} className="w-28 rounded-lg border border-line p-2" /> : f?.amount ?? "—",
              role === "teacher" ? <select key="s" name={`s_${s.id}`} aria-label={`Status for ${s.name}`} defaultValue={now} className="rounded-lg border border-line p-2"><option>pending</option><option>paid</option></select> : now,
              <Wa key="w" s={s} text={`${s.name}: fee for ${monthName(m)} is ${now}.`} />];
          })} />
          {role === "teacher" && <button className={button}>Save fees</button>}
        </form>
      </>;
    }
  } else {
    const photo = (await db().doc(`profiles/${u.uid}`).get()).data()?.photo;
    view = <div className={box}>
      {photo ? <img src={`/api/file/${photo}`} alt="Profile picture" className="size-32 rounded-full object-cover" /> : <span className="grid size-32 place-items-center rounded-full bg-accent-soft text-4xl">{(u.data.name ?? u.email ?? "?")[0]}</span>}
      <div><p className="text-xl font-bold">{u.data.name ?? u.email}</p><p className="capitalize text-muted">{role}{u.branch && ` · ${bName(u.branch)}`}</p>{role === "student" && <p>CNIC *********{u.cnic.slice(-4)}</p>}</div>
      {role !== "supervisor" && <form action={act.savePhoto} className="space-y-2"><Upload accept="image/png,image/jpeg,image/webp" label="Profile picture" /><button className={button}>Save photo</button></form>}
    </div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-primary">{section === "dashboard" ? monthName(m) : item[1]}</h1>
        {["dashboard", "attendance", "fees"].includes(section) && <MonthSelect value={m} />}
      </div>
      {msg && <p role="status" className="rounded-lg bg-accent-soft p-3">{msg}</p>}
      {view}
    </div>
  );
}
