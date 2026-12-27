import type { LucideIcon } from "lucide-react";

export const Card = ({ children, className = "" }: { children: React.ReactNode; className?: string }) =>
  <div className={`rounded-xl border border-line bg-white p-5 shadow-sm ${className}`}>{children}</div>;

export const StatCard = ({ label, value, icon: Icon }: { label: string; value: string; icon: LucideIcon }) => (
  <Card className="flex items-center justify-between">
    <div><p className="text-2xl font-semibold">{value}</p><p className="text-muted">{label}</p></div>
    <span className="rounded-full bg-accent-soft p-3 text-primary"><Icon size={22} /></span>
  </Card>
);

const tones = { success: "text-success bg-green-50", warning: "text-warning bg-amber-50", error: "text-error bg-red-50", info: "text-info bg-blue-50" };
export const Badge = ({ tone, children }: { tone: keyof typeof tones; children: React.ReactNode }) =>
  <span className={`rounded-md px-2 py-1 text-xs font-semibold ${tones[tone]}`}>{children}</span>;

export const ProgressBar = ({ value, label }: { value: number; label: string }) =>
  <progress aria-label={label} max={100} value={value} className="h-2 w-full accent-secondary" />;

export function Donut({ total, label, parts }: { total: number; label: string; parts: [name: string, value: number][] }) {
  const sum = parts.reduce((n, p) => n + p[1], 0);
  const fills = ["#194d33", "#dbbd7a", "url(#slant)", "url(#stripes)"];
  let start = 0;
  return (
    <figure className="flex flex-wrap items-center justify-center gap-6 rounded-xl border border-line bg-white p-4">
      <svg viewBox="0 0 100 100" className="size-56" role="img" aria-label={`${total} ${label}. ${parts.map(([n, v]) => `${n}: ${v}`).join(", ")}`}>
        <defs>
          <pattern id="slant" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="1.5" height="3" fill="#b91c1c" /></pattern>
          <pattern id="stripes" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="1.2" height="3" fill="#7b857f" /></pattern>
        </defs>
        {parts.map(([name, value], i) => {
          if (!value) return null;
          const size = (value / sum) * 100, offset = start;
          start += size;
          return <circle key={name} cx="50" cy="50" r="38" fill="none" stroke={fills[i]} strokeWidth="18" pathLength={100}
            strokeDasharray={`${Math.max(size - 1, 0.5)} 100`} strokeDashoffset={-offset} transform="rotate(-180 50 50)" />;
        })}
        <text x="50" y="49" textAnchor="middle" fontSize="14" fontWeight="700" fill="#17211c">{total}</text>
        <text x="50" y="60" textAnchor="middle" fontSize="6" fill="#5f6b64">{label}</text>
      </svg>
      <ul className="space-y-2">
        {parts.map(([name, value], i) => (
          <li key={name} className="flex items-center gap-2">
            <svg width="14" height="14" aria-hidden><rect width="14" height="14" fill={fills[i]} /></svg>
            {name}: <b>{value}</b> ({sum ? Math.round((value / sum) * 100) : 0}%)
          </li>
        ))}
      </ul>
    </figure>
  );
}
