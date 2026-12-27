import { all, me, month, days } from "@/lib/data";

const cell = (v: unknown) => `"${String(v ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;

const csv = (rows: unknown[][], name: string) => new Response("\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}.csv"`, "Cache-Control": "no-store" } });

export async function GET(req: Request) {
  const u = await me().catch(() => null), q = new URL(req.url).searchParams;
  const type = q.get("type"), m = month(q.get("month") ?? "");
  if (!u || u.role === "student" || (!type && u.role === "teacher")) return new Response("Not allowed", { status: 403 });
  const branchId = u.branch ?? q.get("branch");
  if (type) {
    const [list, att, fees] = await Promise.all([all("students"), all("attendance"), all("fees", "month", m)]);
    const rows = list.filter((s) => s.branchId === branchId).map((s) => {
      const head = [s.gr, s.name];
      if (type === "fees") { const f = fees.find((x) => x.cnic === s.id); return [...head, f?.amount, f?.status ?? "pending"]; }
      return [...head, ...days(m).map((d) => att.find((a) => a.cnic === s.id && a.date === d)?.status ?? "pending")];
    });
    return csv([["GR", "Name", ...(type === "fees" ? ["Amount", "Status"] : days(m))], ...rows], `${type}-${m}`);
  }
  const [students, teachers, branches, att, fees] = await Promise.all([all("students"), all("teachers"), all("branches"), all("attendance"), all("fees", "month", m)]);
  const branch = (id: string) => branches.find((b) => b.id === id)?.name;
  const count = (id: string, s: string) => att.filter((a) => a.cnic === id && a.status === s && a.date.startsWith(m)).length;
  const rows = [["Type", "Name", "CNIC (last 4) or email", "Branch", "Course", "Present", "Absent", "Leave", "Fee", "Fee status"],
    ...students.map((s) => { const f = fees.find((x) => x.cnic === s.id); return ["Student", s.name, s.id.slice(-4), branch(s.branchId), s.course, count(s.id, "present"), count(s.id, "absent"), count(s.id, "leave"), f?.amount, f?.status]; }),
    ...teachers.map((t) => ["Teacher", t.name, t.email, branch(t.branchId)])];
  return csv(rows, `maktab-${m}`);
}
