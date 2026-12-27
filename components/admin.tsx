import type { Row } from "@/lib/data";
export const input = "w-full rounded-lg border border-line bg-white px-3 py-2";
export const button = "rounded-lg bg-primary px-4 py-2 text-white";

export const Field = ({ label, name, type = "text", required = true }: { label: string; name: string; type?: string; required?: boolean }) =>
  <label className="block text-sm">{label}<input name={name} type={type} required={required} className={input} /></label>;

export const Select = ({ label, name, rows, value = "", required = false }: { label: string; name: string; rows: Row[]; value?: string; required?: boolean }) => (
  <label className="block text-sm">{label}
    <select name={name} defaultValue={value} required={required} className={input}>
      <option value="">{required ? "Choose…" : "All / none"}</option>
      {rows.map((r) => <option key={r.id} value={r.id}>{r.label ?? r.name ?? r.title}</option>)}
    </select>
  </label>
);

// Phones show each row as a card. "wide" tables (the month grid) scroll sideways with the name fixed.
export const Table = ({ head, rows, wide = false }: { head: string[]; rows: React.ReactNode[][]; wide?: boolean }) => (
  <div className="max-w-full overflow-x-auto rounded-xl border border-line bg-white p-4">
    <table className={`w-full text-left ${wide ? "text-sm" : ""}`}>
      <thead className={`text-muted ${wide ? "" : "max-sm:sr-only"}`}><tr>{head.map((h, i) => <th key={i} className="py-2 pr-3">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i} className={`border-t border-line ${wide ? "" : "max-sm:block max-sm:py-2"}`}>
        {r.map((c, j) => <td key={j} className={wide ? `py-2 pr-3 ${j === 0 ? "sticky left-0 bg-white whitespace-nowrap" : ""}` : "py-2 pr-3 max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:justify-between max-sm:gap-2 max-sm:pr-0"}>
          {!wide && <span className="text-sm text-muted sm:hidden">{head[j]}</span>}{c}
        </td>)}
      </tr>)}</tbody>
    </table>
    {!rows.length && <p className="py-3 text-muted">No records yet.</p>}
  </div>
);
