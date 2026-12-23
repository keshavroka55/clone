import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { billApi } from "../api/billApi";
import { featchAllCustomers } from "../services/customerService";
import { usePrefs } from "../prefs";

export default function AdminDashboard() {
  const { t } = usePrefs();
  const [bills, setBills] = useState<any[]>([]);
  const [people, setPeople] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    (async () => {
      try {
        const all: any[] = [];
        for (let page = 1, pages = 1; page <= pages; page++) {
          const d: any = (await billApi.getAll({ page, limit: 100 })).data;
          const r = d.data ?? d;
          all.push(...(r.bills ?? []));
          pages = r.pages ?? 1;
        }
        const c: any = await featchAllCustomers();
        setBills(all); setPeople(Array.isArray(c) ? c : c.data ?? []); setStatus("ok");
      } catch { setStatus("error"); }
    })();
  }, []);

  const rs = (n: number) => "रु " + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  const paid = (list: any[]) => list.reduce((a, b) => a + Number(b.paidAmount || 0), 0);
  const today = new Date().toDateString();
  const due = (c: any) => Number(c.khata?.balance || 0);
  const matches = people.filter((c) => (q ? `${c.name} ${c.phone}`.toLowerCase().includes(q.toLowerCase()) : due(c) > 0))
    .sort((a, b) => due(b) - due(a)).slice(0, 8);

  if (status !== "ok") return <p className="p-6">{t(status === "error" ? "Could not load. Refresh to try again." : "Loading")}</p>;

  const stats = [
    ["Total received", paid(bills)],
    ["Customers owe", people.reduce((a, c) => a + Math.max(0, due(c)), 0)],
  ] as const;

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-6 text-text-primary">
      <Link to="/admin/bills/create" className="block text-center rounded-xl bg-accent hover:bg-accent-hover text-white text-lg font-semibold py-4">+ {t("New bill")}</Link>
      <dl className="divide-y divide-border border-y border-border">
        {stats.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-4">
            <dt className="text-text-secondary">{t(k)}</dt><dd className="text-xl font-bold">{rs(v)}</dd>
          </div>
        ))}
      </dl>
      <section>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Find khata by name or phone")} className="w-full rounded-xl border border-border bg-secondary p-3" />
        <ul className="divide-y divide-border">
          {matches.map((c) => (
            <li key={c.id}><Link to="/admin/customers" className="flex justify-between py-3"><span>{c.name} <small className="text-text-secondary">{c.phone}</small></span><b>{rs(due(c))}</b></Link></li>
          ))}
        </ul>
        {!matches.length && <p className="py-3 text-text-secondary">{t("No dues found")}</p>}
      </section>
    </div>
  );
}
