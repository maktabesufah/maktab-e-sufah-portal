import { LayoutDashboard, Users, GraduationCap, BookOpen, Building2, Calendar, CalendarCheck, ClipboardCheck, Wallet, Megaphone, User, type LucideIcon } from "lucide-react";

export type Role = "admin" | "supervisor" | "teacher" | "student";
type Item = [slug: string, label: string, icon: LucideIcon];
const all: Record<string, Item> = {
  dashboard: ["dashboard", "Dashboard", LayoutDashboard], approvals: ["approvals", "Approvals", ClipboardCheck], branches: ["branches", "Branches", Building2],
  students: ["students", "Students", Users], teachers: ["teachers", "Teachers", GraduationCap], courses: ["courses", "Courses and SLOs", BookOpen],
  attendance: ["attendance", "Attendance", CalendarCheck], schedule: ["schedule", "Schedule", Calendar], notices: ["notices", "Notices", Megaphone],
  fees: ["fees", "Fees", Wallet], profile: ["profile", "Profile", User],
};
const pick = (s: string) => s.split(" ").map((k) => all[k]);
export const nav: Record<Role, Item[]> = {
  admin: pick("dashboard approvals branches students teachers courses attendance schedule notices fees profile"),
  supervisor: pick("dashboard branches students teachers courses attendance schedule notices fees profile"),
  teacher: pick("dashboard approvals students courses attendance schedule notices profile"),
  student: pick("dashboard courses attendance schedule notices fees profile"),
};
