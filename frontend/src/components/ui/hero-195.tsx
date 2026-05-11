import { useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowRight,
  BadgeAlert,
  Camera,
  CheckCircle2,
  Clock3,
  FileText,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  Upload,
  Wallet,
} from "lucide-react";

import { BorderBeam } from "@/components/ui/border-beam";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

type BillItem = {
  id: string | number;
  hospital_name?: string;
  doctor_name?: string;
  total_amount?: number | string;
  created_at?: string;
  date?: string;
};

type FraudFlag = {
  rule?: string;
  message?: string;
  details?: string;
};

type ParsedItem = {
  description?: string;
  quantity?: number | string;
  computed_total?: number;
};

type CategoryDatum = {
  n: string;
  v: number;
  pct: number;
  c: string;
};

type DoctorDatum = {
  doctor: string;
  avg_cost: number;
};

type TimelineItem = {
  date: string;
  event: string;
  detail: string;
};

interface Hero195Props {
  userName: string;
  userEmail: string;
  bills: BillItem[];
  selectedBillId: string;
  onSelectBill: (billId: string) => void;
  selectedBill: BillItem | null;
  fraudFlags: FraudFlag[] | null;
  parsed: {
    hospital?: string;
    doctor?: string;
    total_amount?: number;
    items?: ParsedItem[];
  } | null;
  parsedTotal: number;
  topParsedItems: ParsedItem[];
  totalSpend: number;
  topDoctor: { doctor?: string; avg_cost?: number } | null;
  topDisease: { name?: string; total?: number } | null;
  categoryData: CategoryDatum[];
  doctorsForChart: DoctorDatum[];
  timelineItems: TimelineItem[];
  loadingBills: boolean;
  loadingAnalysis: boolean;
  loadingAnalytics: boolean;
  busy: boolean;
  onUpload: (file: File) => void;
  onRefreshBills: () => void;
  onRefreshAnalytics: () => void;
  onDownloadDispute: () => void;
  onLogout: () => void;
}

const heroImage =
  "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=80";

function fmtInr(n: number | string | null | undefined) {
  if (n == null || Number.isNaN(Number(n))) return "-";
  return `Rs ${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Number(n))}`;
}

function formatDate(value?: string) {
  if (!value) return "No date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No date";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function statusTone(flagCount: number) {
  if (flagCount >= 3) return "text-rose-600 bg-rose-500/10 border-rose-500/30";
  if (flagCount >= 1) return "text-amber-600 bg-amber-500/10 border-amber-500/30";
  return "text-emerald-600 bg-emerald-500/10 border-emerald-500/30";
}

export function Hero195({
  userName,
  userEmail,
  bills,
  selectedBillId,
  onSelectBill,
  selectedBill,
  fraudFlags,
  parsed,
  parsedTotal,
  topParsedItems,
  totalSpend,
  topDoctor,
  topDisease,
  categoryData,
  doctorsForChart,
  timelineItems,
  loadingBills,
  loadingAnalysis,
  loadingAnalytics,
  busy,
  onUpload,
  onRefreshBills,
  onRefreshAnalytics,
  onDownloadDispute,
  onLogout,
}: Hero195Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("upload");

  const flagCount = fraudFlags?.length ?? 0;
  const previewFlags = (fraudFlags ?? []).slice(0, 3);
  const previewItems = topParsedItems.slice(0, 5);

  const filteredBills = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return bills;
    return bills.filter((bill) =>
      [bill.hospital_name, bill.doctor_name, bill.id]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [bills, search]);

  const metrics = [
    { label: "Tracked Spend", value: fmtInr(totalSpend), icon: Wallet },
    { label: "Bills Audited", value: String(bills.length), icon: FileText },
    { label: "Selected Flags", value: String(flagCount), icon: BadgeAlert },
    { label: "Top Doctor Avg", value: topDoctor?.avg_cost ? fmtInr(topDoctor.avg_cost) : "-", icon: Stethoscope },
  ];

  const overviewCards = [
    {
      title: "Provider Pressure Point",
      body: topDoctor?.doctor
        ? `${topDoctor.doctor} has the highest average submitted amount in your current dataset.`
        : "Upload more bills to reveal provider-level outliers.",
      accent: "from-sky-400/30 via-cyan-300/10 to-transparent",
      icon: Activity,
    },
    {
      title: "Likely Savings Theme",
      body: topDisease?.name
        ? `${topDisease.name} currently drives the largest bucket at ${fmtInr(topDisease.total ?? 0)}.`
        : "Category clustering will appear once expense patterns are available.",
      accent: "from-emerald-400/30 via-lime-300/10 to-transparent",
      icon: ShieldCheck,
    },
    {
      title: "Action Queue",
      body:
        flagCount > 0
          ? `${flagCount} issue(s) need review before you send the dispute kit.`
          : "No active issues on the selected bill. Refresh analytics or inspect another bill.",
      accent: "from-amber-400/30 via-orange-300/10 to-transparent",
      icon: Clock3,
    },
  ];

  const stepTabs = [
    { value: "upload", number: "1", title: "Upload Your Bill", description: "Snap a photo or upload a file. Your data is analyzed and immediately discarded." },
    { value: "review", number: "2", title: "Review findings", description: "Our AI explains every potential issue in clear language so you can validate the strongest cases first." },
    { value: "dispute", number: "3", title: "Pick Your Disputes", description: "Select the charges you want to challenge and export a dispute-ready packet from the same screen." },
  ];

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#dbeafe_0%,#f8fafc_35%,#eef2ff_100%)] text-slate-950">
      <div className="relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-80 bg-[linear-gradient(135deg,rgba(14,165,233,0.18),rgba(59,130,246,0.08),transparent)]" />
        <div className="absolute right-0 top-10 h-64 w-64 rounded-full bg-sky-300/20 blur-3xl" />
        <div className="absolute left-0 top-24 h-64 w-64 rounded-full bg-emerald-300/20 blur-3xl" />

        <div className="relative mx-auto flex max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8">
          <header className="flex flex-col gap-4 rounded-[32px] border border-white/60 bg-white/75 p-4 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur xl:flex-row xl:items-center xl:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.32em] text-sky-700">Audit Dashboard</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Welcome back, {userName}</h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">Review uploaded bills, isolate suspicious charges, and ship a dispute letter from one surface.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap xl:justify-end">
              <Button className="gap-2 rounded-full bg-slate-950 px-6 text-white hover:bg-slate-800" onClick={() => inputRef.current?.click()} disabled={busy}><Upload className="h-4 w-4" />Upload Bill</Button>
              <Button variant="outline" className="gap-2 rounded-full border-slate-300 bg-white/80" onClick={onDownloadDispute} disabled={!selectedBill || busy}><FileText className="h-4 w-4" />Download Dispute</Button>
              <Button variant="ghost" className="gap-2 rounded-full text-slate-700" onClick={onLogout}><LogOut className="h-4 w-4" />Logout</Button>
            </div>
          </header>

          <section className="grid gap-6 xl:grid-cols-[1.25fr_0.95fr]">
            <Card className="relative overflow-hidden rounded-[32px] border-white/60 bg-white/80 shadow-[0_32px_120px_rgba(14,165,233,0.12)] backdrop-blur">
              <BorderBeam colorFrom="#0ea5e9" colorTo="#22c55e" size={260} duration={18} />
              <CardContent className="grid gap-6 p-6 lg:grid-cols-[1.1fr_0.9fr] lg:p-8">
                <div className="space-y-6">
                  <div className="inline-flex rounded-full border border-sky-200 bg-sky-50 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-sky-700">Medical Spend Intelligence</div>
                  <div className="space-y-4">
                    <h2 className="max-w-2xl text-4xl font-semibold tracking-tight text-slate-950 md:text-5xl">Turn every bill into an audit-ready evidence trail.</h2>
                    <p className="max-w-xl text-base leading-7 text-slate-600">This dashboard prioritizes the selected bill, live risk signals, provider trends, and faster handoff into disputes.</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {metrics.map((metric) => {
                      const Icon = metric.icon;
                      return (
                        <div key={metric.label} className="rounded-3xl border border-slate-200/80 bg-slate-50/80 p-4">
                          <div className="flex items-center justify-between"><span className="text-xs uppercase tracking-[0.28em] text-slate-500">{metric.label}</span><Icon className="h-4 w-4 text-slate-500" /></div>
                          <div className="mt-3 text-2xl font-semibold text-slate-950">{metric.value}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="relative overflow-hidden rounded-[28px] bg-slate-950 p-5 text-white">
                  <img src={heroImage} alt="Healthcare audit dashboard" className="absolute inset-0 h-full w-full object-cover opacity-25" />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,23,42,0.08),rgba(15,23,42,0.82))]" />
                  <div className="relative flex h-full min-h-[320px] flex-col justify-between">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs uppercase tracking-[0.28em] text-sky-200">Selected Bill</p>
                        <h3 className="mt-3 text-2xl font-semibold">{selectedBill?.hospital_name || parsed?.hospital || "No bill selected"}</h3>
                        <p className="mt-2 text-sm text-slate-300">{selectedBill?.doctor_name || parsed?.doctor || "Doctor pending"}</p>
                      </div>
                      <div className={cn("rounded-full border px-3 py-1 text-xs font-semibold", statusTone(flagCount))}>{flagCount > 0 ? `${flagCount} flag(s)` : "Clear"}</div>
                    </div>
                    <div className="space-y-4 rounded-[24px] border border-white/10 bg-white/10 p-4 backdrop-blur">
                      <div className="flex items-center justify-between text-sm text-slate-300"><span>Total Amount</span><span>{fmtInr(parsedTotal || selectedBill?.total_amount || 0)}</span></div>
                      <div className="flex items-center justify-between text-sm text-slate-300"><span>Bill Date</span><span>{formatDate(selectedBill?.date || selectedBill?.created_at)}</span></div>
                      <div className="flex items-center justify-between text-sm text-slate-300"><span>Account</span><span className="truncate pl-4 text-right">{userEmail}</span></div>
                      <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[linear-gradient(90deg,#22c55e,#38bdf8,#f59e0b)]" style={{ width: `${Math.min(100, Math.max(12, flagCount * 18 || 18))}%` }} /></div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-4">
              {overviewCards.map((item, index) => {
                const Icon = item.icon;
                return (
                  <Card key={item.title} className="relative overflow-hidden rounded-[28px] border-white/60 bg-white/75 shadow-[0_20px_70px_rgba(15,23,42,0.08)] backdrop-blur">
                    <div className={cn("absolute inset-0 bg-gradient-to-br", item.accent)} />
                    <CardContent className="relative flex items-start gap-4 p-6">
                      <div className="rounded-2xl bg-slate-950 p-3 text-white"><Icon className="h-5 w-5" /></div>
                      <div className="space-y-2">
                        <p className="text-sm font-semibold uppercase tracking-[0.26em] text-slate-500">0{index + 1}</p>
                        <h3 className="text-xl font-semibold text-slate-950">{item.title}</h3>
                        <p className="text-sm leading-6 text-slate-600">{item.body}</p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
            <div className="flex flex-col items-center gap-4">
              <TabsList className="grid h-auto w-full max-w-5xl grid-cols-1 gap-4 rounded-[36px] border border-white/70 bg-white/70 p-4 shadow-[0_24px_80px_rgba(15,23,42,0.08)] md:grid-cols-3">
                {stepTabs.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value} className="group h-auto rounded-[30px] border border-slate-200/80 bg-white/80 px-5 py-6 text-left shadow-[0_10px_30px_rgba(15,23,42,0.05)] transition data-[state=active]:border-sky-200 data-[state=active]:bg-[linear-gradient(180deg,#ffffff,#f5f9ff)] data-[state=active]:shadow-[0_20px_50px_rgba(59,130,246,0.14)]">
                    <div className="flex h-full flex-col items-center gap-4 text-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full border border-sky-200 bg-sky-100 text-3xl font-semibold text-sky-600 shadow-inner transition group-data-[state=active]:scale-105 group-data-[state=active]:bg-sky-500 group-data-[state=active]:text-white">{tab.number}</div>
                      <div className="space-y-2">
                        <p className="text-xl font-semibold tracking-tight text-slate-900">{tab.title}</p>
                        <p className="text-sm leading-6 text-slate-500">{tab.description}</p>
                      </div>
                    </div>
                  </TabsTrigger>
                ))}
              </TabsList>

              <div className="flex w-full max-w-5xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="w-full sm:max-w-sm"><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search hospital, doctor, or bill id" className="rounded-full border-white/70 bg-white/85" /></div>
                <Button variant="outline" className="gap-2 rounded-full border-slate-300 bg-white/85" onClick={() => { onRefreshBills(); onRefreshAnalytics(); }} disabled={busy}><RefreshCw className="h-4 w-4" />Refresh Data</Button>
              </div>
            </div>

            <TabsContent value="upload" className="mt-0">
              <Card className="mx-auto max-w-5xl rounded-[40px] border-white/70 bg-white/85 shadow-[0_30px_120px_rgba(15,23,42,0.08)]">
                <CardContent className="space-y-10 p-6 sm:p-8 lg:p-10">
                  <div className="mx-auto max-w-2xl text-center">
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-sky-200 bg-sky-100 text-4xl font-semibold text-sky-600">1</div>
                    <h2 className="mt-8 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Upload Your Bill</h2>
                    <p className="mt-4 text-lg leading-9 text-slate-500">Snap a photo or upload a file. Your data is analyzed and immediately discarded.</p>
                  </div>

                  <div className="mx-auto max-w-xl rounded-[32px] border border-slate-200/80 bg-[linear-gradient(180deg,#f8fbff,#eef5ff)] p-4 shadow-[0_18px_60px_rgba(59,130,246,0.12)] sm:p-6">
                    <div className="rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_12px_35px_rgba(15,23,42,0.08)]">
                      <div className="text-center">
                        <p className="text-3xl font-semibold tracking-tight text-slate-900">Reduce Your <span className="text-indigo-500">Medical Bills</span></p>
                        <p className="mt-3 text-sm leading-6 text-slate-500">Upload a medical bill and let the audit engine surface unusual pricing, duplicate charges, and strong dispute candidates.</p>
                      </div>
                      <div className="mt-6 rounded-[24px] bg-slate-50 p-4">
                        <p className="text-center text-2xl font-semibold text-slate-900">Scan Medical Bill</p>
                        <div className="mt-4 flex min-h-[260px] items-center justify-center rounded-[20px] border border-dashed border-slate-200 bg-slate-100">
                          <div className="text-center text-slate-400"><Camera className="mx-auto h-12 w-12" /><p className="mt-3 text-sm font-medium">Camera is off</p></div>
                        </div>
                        <div className="mt-5 grid gap-3 sm:grid-cols-2">
                          <Button variant="outline" className="h-14 rounded-2xl border-slate-200 bg-slate-50 text-slate-900" onClick={() => inputRef.current?.click()} disabled={busy}><Upload className="mr-2 h-4 w-4" />Upload a Bill</Button>
                          <Button className="h-14 rounded-2xl bg-blue-600 text-white hover:bg-blue-700" onClick={() => inputRef.current?.click()} disabled={busy}><Camera className="mr-2 h-4 w-4" />Open Camera</Button>
                        </div>
                      </div>
                      <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                        <div className="rounded-2xl bg-slate-50 px-3 py-4"><ShieldCheck className="mx-auto h-5 w-5 text-blue-600" /><p className="mt-2 text-xs font-semibold text-slate-600">100% Private</p></div>
                        <div className="rounded-2xl bg-slate-50 px-3 py-4"><Activity className="mx-auto h-5 w-5 text-emerald-600" /><p className="mt-2 text-xs font-semibold text-slate-600">Instant Analysis</p></div>
                        <div className="rounded-2xl bg-slate-50 px-3 py-4"><FileText className="mx-auto h-5 w-5 text-violet-600" /><p className="mt-2 text-xs font-semibold text-slate-600">Auto-Dispute</p></div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="review" className="mt-0">
              <Card className="mx-auto max-w-5xl rounded-[40px] border-white/70 bg-white/85 shadow-[0_30px_120px_rgba(15,23,42,0.08)]">
                <CardContent className="space-y-10 p-6 sm:p-8 lg:p-10">
                  <div className="mx-auto max-w-2xl text-center">
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-sky-200 bg-sky-100 text-4xl font-semibold text-sky-600">2</div>
                    <h2 className="mt-8 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Review findings</h2>
                    <p className="mt-4 text-lg leading-9 text-slate-500">Our AI explains every potential issue in clear language so you can validate the selected bill before escalating anything.</p>
                  </div>

                  <div className="mx-auto max-w-4xl rounded-[32px] border border-slate-200/80 bg-white p-5 shadow-[0_18px_60px_rgba(15,23,42,0.08)] sm:p-6">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
                        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Hospital Information</p>
                        <div className="mt-4 space-y-3">
                          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3"><p className="text-xs text-slate-400">Hospital Name</p><p className="mt-1 font-semibold text-slate-900">{parsed?.hospital || selectedBill?.hospital_name || "Not parsed yet"}</p></div>
                          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3"><p className="text-xs text-slate-400">Doctor</p><p className="mt-1 font-semibold text-slate-900">{parsed?.doctor || selectedBill?.doctor_name || "Pending"}</p></div>
                          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3"><p className="text-xs text-slate-400">Bill Date</p><p className="mt-1 font-semibold text-slate-900">{formatDate(selectedBill?.date || selectedBill?.created_at)}</p></div>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
                        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Review Snapshot</p>
                        <div className="mt-4 grid gap-3">
                          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3"><p className="text-xs text-slate-400">Total Amount</p><p className="mt-1 font-semibold text-slate-900">{fmtInr(parsedTotal || selectedBill?.total_amount || 0)}</p></div>
                          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3"><p className="text-xs text-slate-400">Flag Count</p><p className="mt-1 font-semibold text-slate-900">{flagCount}</p></div>
                          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3"><p className="text-xs text-slate-400">Parsed Items</p><p className="mt-1 font-semibold text-slate-900">{parsed?.items?.length || previewItems.length}</p></div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 rounded-[24px] bg-[linear-gradient(180deg,#f8fbff,#ffffff)] p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div><p className="text-lg font-semibold text-slate-900">Human-readable findings</p><p className="text-sm text-slate-500">Strongest issues on the selected bill.</p></div>
                        <span className={cn("rounded-full border px-3 py-1 text-xs font-semibold", statusTone(flagCount))}>{loadingAnalysis ? "Reviewing" : flagCount > 0 ? "Needs review" : "Ready"}</span>
                      </div>
                      <div className="mt-4 space-y-3">
                        {loadingAnalysis ? (
                          <p className="text-sm text-slate-500">Loading selected bill analysis...</p>
                        ) : previewFlags.length ? (
                          previewFlags.map((flag, index) => (
                            <div key={`${flag.rule}-${index}`} className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4">
                              <div className="flex items-start gap-3"><BadgeAlert className="mt-0.5 h-5 w-5 text-amber-600" /><div><p className="font-semibold text-slate-900">{flag.rule || "Audit flag"}</p><p className="mt-1 text-sm leading-6 text-slate-600">{flag.message || flag.details || "Manual review recommended."}</p></div></div>
                            </div>
                          ))
                        ) : (
                          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4"><div className="flex items-start gap-3"><CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" /><p className="text-sm leading-6 text-slate-700">No major flags on the selected bill. You can still inspect parsed items or switch to another bill from the list below.</p></div></div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
                    <Card className="rounded-[30px] border-slate-200/80 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
                      <CardHeader><CardTitle className="text-2xl">Bill library</CardTitle><CardDescription>Select a bill to update this review panel.</CardDescription></CardHeader>
                      <CardContent className="space-y-3">
                        {loadingBills ? (
                          <p className="text-sm text-slate-500">Loading bills...</p>
                        ) : filteredBills.length ? (
                          filteredBills.slice(0, 6).map((bill) => {
                            const selected = String(bill.id) === selectedBillId;
                            return (
                              <button key={String(bill.id)} type="button" onClick={() => onSelectBill(String(bill.id))} className={cn("flex w-full flex-col gap-4 rounded-[24px] border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg sm:flex-row sm:items-center sm:justify-between", selected ? "border-sky-300 bg-sky-50 shadow-[0_16px_50px_rgba(14,165,233,0.12)]" : "border-slate-200/80 bg-white")}>
                                <div><p className="font-semibold text-slate-950">{bill.hospital_name || "Unnamed Hospital"}</p><p className="mt-1 text-sm text-slate-500">{bill.doctor_name || "Doctor unavailable"}</p></div>
                                <div className="flex flex-col items-start gap-1 sm:items-end"><span className="text-sm text-slate-500">{formatDate(bill.date || bill.created_at)}</span><span className="text-lg font-semibold text-slate-950">{fmtInr(bill.total_amount)}</span></div>
                              </button>
                            );
                          })
                        ) : (
                          <p className="text-sm text-slate-500">No bills match this search.</p>
                        )}
                      </CardContent>
                    </Card>

                    <Card className="rounded-[30px] border-slate-200/80 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
                      <CardHeader><CardTitle className="text-2xl">Spend categories</CardTitle><CardDescription>Current expense distribution inferred from parsed items and analytics.</CardDescription></CardHeader>
                      <CardContent className="space-y-4">
                        {loadingAnalytics ? (
                          <p className="text-sm text-slate-500">Refreshing analytics...</p>
                        ) : categoryData.length ? (
                          categoryData.slice(0, 5).map((category) => (
                            <div key={category.n} className="space-y-2">
                              <div className="flex items-center justify-between gap-4"><div><p className="font-medium text-slate-900">{category.n}</p><p className="text-sm text-slate-500">{fmtInr(category.v * 1000)}</p></div><p className="text-sm font-semibold text-slate-700">{category.pct}%</p></div>
                              <div className="h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${Math.max(8, category.pct)}%`, background: `linear-gradient(90deg, ${category.c}, rgba(255,255,255,0.8))` }} /></div>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-slate-500">Upload a bill to populate expense clusters.</p>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="dispute" className="mt-0">
              <Card className="mx-auto max-w-5xl rounded-[40px] border-white/70 bg-white/85 shadow-[0_30px_120px_rgba(15,23,42,0.08)]">
                <CardContent className="space-y-10 p-6 sm:p-8 lg:p-10">
                  <div className="mx-auto max-w-2xl text-center">
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-sky-200 bg-sky-100 text-4xl font-semibold text-sky-600">3</div>
                    <h2 className="mt-8 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Pick Your Disputes</h2>
                    <p className="mt-4 text-lg leading-9 text-slate-500">You are in control. Review the selected charges and export a dispute-ready packet once the case looks strong enough.</p>
                  </div>

                  <div className="mx-auto max-w-4xl rounded-[32px] border border-slate-200/80 bg-white p-4 shadow-[0_18px_60px_rgba(15,23,42,0.08)] sm:p-6">
                    <div className="overflow-hidden rounded-[24px] border border-slate-200/80">
                      <div className="grid grid-cols-[1fr_auto_auto] gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400"><span>Charge</span><span>Amount</span><span>Status</span></div>
                      <div className="divide-y divide-slate-100">
                        {previewItems.length ? (
                          previewItems.map((item, index) => {
                            const flagged = index < flagCount;
                            return (
                              <div key={`${item.description}-${index}`} className={cn("grid grid-cols-[1fr_auto_auto] items-center gap-3 px-4 py-4", flagged ? "bg-amber-50/70" : "bg-white")}>
                                <div><p className="font-semibold text-slate-900">{item.description || "Unnamed line item"}</p><p className="mt-1 text-sm text-slate-500">Qty {Number(item.quantity ?? 1) || 1}</p></div>
                                <p className="font-semibold text-slate-900">{fmtInr(item.computed_total || 0)}</p>
                                <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", flagged ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700")}>{flagged ? "Review" : "Clear"}</span>
                              </div>
                            );
                          })
                        ) : (
                          <div className="px-4 py-6 text-sm text-slate-500">No parsed line items available yet. Upload a bill first.</div>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
                      <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-5">
                        <div className="flex items-center justify-between gap-4"><div><p className="text-lg font-semibold text-slate-950">Dispute packet controls</p><p className="mt-1 text-sm text-slate-500">Export the current bill as a dispute-ready PDF.</p></div><ArrowRight className="h-5 w-5 text-slate-400" /></div>
                        <div className="mt-5 grid gap-4 sm:grid-cols-2">
                          <div className="space-y-2"><Label htmlFor="packet-name" className="text-slate-500">Packet label</Label><Input id="packet-name" value={selectedBill?.hospital_name || ""} readOnly className="rounded-2xl border-slate-200 bg-white" /></div>
                          <div className="space-y-2"><Label htmlFor="packet-email" className="text-slate-500">Contact</Label><Input id="packet-email" value={userEmail} readOnly className="rounded-2xl border-slate-200 bg-white" /></div>
                        </div>
                        <div className="mt-5 flex flex-wrap gap-3">
                          <Button className="rounded-2xl bg-blue-600 text-white hover:bg-blue-700" onClick={onDownloadDispute} disabled={!selectedBill || busy}>Export dispute PDF</Button>
                          <Button variant="outline" className="rounded-2xl border-slate-300 bg-white" onClick={() => inputRef.current?.click()}>Attach another bill</Button>
                        </div>
                      </div>

                      <div className="rounded-[24px] bg-[linear-gradient(180deg,#eef6ff,#ffffff)] p-5">
                        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Case strength</p>
                        <p className="mt-3 text-4xl font-semibold text-slate-950">{flagCount}</p>
                        <p className="mt-2 text-sm leading-6 text-slate-500">flagged issue(s) on the selected bill. Highest leverage usually comes from the largest reviewed items first.</p>
                        <div className="mt-5 space-y-3">
                          <div className="rounded-2xl border border-white bg-white/80 px-4 py-3"><p className="text-xs text-slate-400">Selected bill</p><p className="mt-1 font-semibold text-slate-900">{selectedBill?.hospital_name || "No bill selected"}</p></div>
                          <div className="rounded-2xl border border-white bg-white/80 px-4 py-3"><p className="text-xs text-slate-400">Total amount</p><p className="mt-1 font-semibold text-slate-900">{fmtInr(parsedTotal || selectedBill?.total_amount || 0)}</p></div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                      <Card className="rounded-[28px] border-slate-200/80 bg-white shadow-none">
                        <CardHeader><CardTitle className="text-2xl">Recent activity</CardTitle><CardDescription>Latest bill events leading into dispute prep.</CardDescription></CardHeader>
                        <CardContent className="space-y-3">
                          {timelineItems.length ? (
                            timelineItems.slice(0, 4).map((item) => (
                              <div key={`${item.date}-${item.event}`} className="rounded-2xl border border-slate-200/80 bg-slate-50 px-4 py-4"><div className="flex items-center justify-between gap-4"><p className="font-semibold text-slate-900">{item.event}</p><span className="text-sm text-slate-500">{item.date}</span></div><p className="mt-2 text-sm leading-6 text-slate-600">{item.detail}</p></div>
                            ))
                          ) : (
                            <p className="text-sm text-slate-500">No bill activity yet.</p>
                          )}
                        </CardContent>
                      </Card>

                      <Card className="rounded-[28px] border-slate-200/80 bg-white shadow-none">
                        <CardHeader><CardTitle className="text-2xl">Provider averages</CardTitle><CardDescription>Highest average billed providers in your current dataset.</CardDescription></CardHeader>
                        <CardContent className="space-y-3">
                          {loadingAnalytics ? (
                            <p className="text-sm text-slate-500">Loading providers...</p>
                          ) : doctorsForChart.length ? (
                            doctorsForChart.slice(0, 4).map((doctor, index) => (
                              <div key={`${doctor.doctor}-${index}`} className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50 px-4 py-4"><div><p className="font-semibold text-slate-900">{doctor.doctor || "Unknown"}</p><p className="mt-1 text-sm text-slate-500">Average billed amount</p></div><p className="text-lg font-semibold text-slate-950">{fmtInr(doctor.avg_cost)}</p></div>
                            ))
                          ) : (
                            <p className="text-sm text-slate-500">Provider analytics will appear here.</p>
                          )}
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,image/png,image/jpeg"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onUpload(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}
