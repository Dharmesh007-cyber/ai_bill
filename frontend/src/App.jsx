import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./dashboard.css";
import Landing from "./Landing";
import { apiFetch } from "./api";
import { DottedSurface } from "./components/ui/DottedSurface";
import BentoCard from "./components/ui/bento-card";
import ModernAnimatedSignIn from "./components/ui/modern-animated-sign-in";

function fmtInr(n) {
  if (n == null || Number.isNaN(Number(n))) return "\u2014";
  return "\u20B9" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Number(n));
}

function greetingName(email) {
  const e = (email || "there").split("@")[0];
  return e.charAt(0).toUpperCase() + e.slice(1);
}

function flagTone(rule) {
  const r = (rule || "").toLowerCase();
  if (r.includes("dup") || r.includes("over") || r.includes("high")) return "red";
  if (r.includes("verify") || r.includes("warn") || r.includes("unrel")) return "yellow";
  return "yellow";
}

function aggregateDoctorsFromBills(bills) {
  const map = new Map();
  for (const b of bills) {
    const d = b.doctor_name || "Unknown";
    const prev = map.get(d) || { sum: 0, count: 0 };
    prev.sum += Number(b.total_amount) || 0;
    prev.count += 1;
    map.set(d, prev);
  }
  return [...map.entries()]
    .map(([doctor, { sum, count }]) => ({
      doctor,
      avg_cost: count ? sum / count : 0,
    }))
    .sort((a, b) => b.avg_cost - a.avg_cost)
    .slice(0, 8);
}

function aggregateDiseaseFromBills(bills) {
  /* placeholder categories from bill count if no disease API data */
  if (!bills.length) return [];
  const total = bills.reduce((s, b) => s + (Number(b.total_amount) || 0), 0) || 1;
  return [
    { n: "All bills", v: Math.round(total / 1000), pct: 100, c: "#2563eb" },
  ];
}

function estimateSurgerySpend(items) {
  const keywords = ["surgery", "operation", "procedure", "implant", "anesthesia", "ot", "surgeon"];
  return (items || []).reduce((sum, item) => {
    const desc = String(item?.description || "").toLowerCase();
    if (!keywords.some((keyword) => desc.includes(keyword))) return sum;
    const qty = Number(item?.quantity ?? 1) || 1;
    const unit = Number(item?.unit_price ?? 0) || 0;
    const total = item?.total_price != null ? Number(item.total_price) || 0 : qty * unit;
    return sum + (total > 0 ? total : 0);
  }, 0);
}

function categorizeParsedItems(items) {
  const categories = [
    { k: "Surgery", c: "#2563eb", keys: ["surgery", "procedure", "operation", "anesthesia", "anesth", "ectomy", "stent", "implant"] },
    { k: "Lab Tests", c: "#0891b2", keys: ["mri", "ct", "x-ray", "xray", "ultrasound", "ultra", "ecg", "echo", "cbc", "blood", "lab", "test", "radiology"] },
    { k: "Medicines", c: "#7c3aed", keys: ["medicine", "medicines", "tablet", "cap", "capsule", "drug", "injection", "syrup", "iv", "ointment"] },
    { k: "Consultation", c: "#d97706", keys: ["consult", "consultation", "doctor", "physician", "opd", "visit", "review"] },
    { k: "Consumables", c: "#dc2626", keys: ["glove", "syringe", "consum", "bandage", "gauze", "disposable", "cotton"] },
    { k: "Room Charges", c: "#059669", keys: ["room", "bed", "icu", "ward", "nursing", "stay", "admission"] },
  ];

  const sums = new Map();
  const colorByKey = new Map();
  for (const cat of categories) {
    colorByKey.set(cat.k, cat.c);
  }

  for (const item of items || []) {
    const desc = String(item?.description || "").toLowerCase();
    const qty = Number(item?.quantity ?? 1) || 1;
    const unit = Number(item?.unit_price ?? 0) || 0;
    const total = item?.total_price != null ? Number(item?.total_price) || 0 : qty * unit;
    const amt = total > 0 ? total : 0;
    if (!amt || !desc) continue;

    let picked = null;
    for (const cat of categories) {
      if (cat.keys.some((kw) => desc.includes(kw))) {
        picked = cat.k;
        break;
      }
    }
    const key = picked || "Other";
    sums.set(key, (sums.get(key) || 0) + amt);
  }

  const totalAmt = Array.from(sums.values()).reduce((s, v) => s + v, 0);
  const total = totalAmt > 0 ? totalAmt : 1;

  const rows = Array.from(sums.entries())
    .map(([k, amt]) => {
      const c = colorByKey.get(k) || "#94a3b8";
      return {
        n: k,
        v: Math.round(amt / 1000),
        pct: Math.round((amt / total) * 100),
        c,
      };
    })
    .sort((a, b) => (b.pct || 0) - (a.pct || 0));

  const limited = rows.filter((r) => r.pct > 0).slice(0, 6);
  return limited.length ? limited : [];
}

function normalizeDisputeIssue(issue) {
  const title = String(issue?.title || issue?.rule || issue?.description || "Issue").trim();
  const detail = String(issue?.detail || issue?.message || "").trim();
  return { title, detail };
}

function createPdfBlob(title, lines) {
  const esc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const bodyLines = title ? [title, ""].concat(lines || []) : (lines || []);
  const content = bodyLines
    .map((t, i) => `BT /F1 12 Tf 50 ${760 - i * 18} Td (${esc(t)}) Tj ET`)
    .join("\n");
  const stream = `q\n${content}\nQ`;

  const parts = [];
  const offsets = [];
  let cursor = 0;
  const add = (s) => {
    offsets.push(cursor);
    parts.push(s);
    cursor += s.length;
  };

  const header = "%PDF-1.4\n";
  add(header);
  add("1 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>endobj\n");
  add(`2 0 obj<< /Length ${stream.length} >>stream\n${stream}\nendstream\nendobj\n`);
  add("3 0 obj<< /Type /Page /Parent 4 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 1 0 R >> >> /Contents 2 0 R >>endobj\n");
  add("4 0 obj<< /Type /Pages /Count 1 /Kids [3 0 R] >>endobj\n");
  add("5 0 obj<< /Type /Catalog /Pages 4 0 R >>endobj\n");

  const xrefStart = cursor;
  const xrefEntries = ["0000000000 65535 f \n"]
    .concat(offsets.map((o) => `${o.toString().padStart(10, "0")} 00000 n \n`))
    .join("");
  const trailer = `xref\n0 6\n${xrefEntries}trailer<< /Size 6 /Root 5 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  const pdf = parts.join("") + trailer;
  return new Blob([pdf], { type: "application/pdf" });
}

export default function App() {
  const fileRef = useRef(null);
  const flagsRef = useRef(null);
  const billsRequestRef = useRef(0);
  const billDetailsRequestRef = useRef(0);
  const analyticsRequestRef = useRef(0);
  const familyInsightsRequestRef = useRef(0);

  const [accessToken, setAccessToken] = useState(() => localStorage.getItem("access_token") || "");
  const [userEmail, setUserEmail] = useState(() => localStorage.getItem("user_email") || "");
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("test@example.com");
  const [password, setPassword] = useState("TestPass123");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [loadingBills, setLoadingBills] = useState(false);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  const [showAuth, setShowAuth] = useState(false);
  const [debugOpen, setDebugOpen] = useState(false);
  const [debugLogs, setDebugLogs] = useState([]);
  const [debugSearch, setDebugSearch] = useState("");

  const [bills, setBills] = useState([]);
  const [selectedBillId, setSelectedBillId] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [fraudFlags, setFraudFlags] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [activeProfileId, setActiveProfileId] = useState(() => localStorage.getItem("active_profile_id") || "");
  const [profileName, setProfileName] = useState("");
  const [profileRelation, setProfileRelation] = useState("Self");
  const [profileInsuranceId, setProfileInsuranceId] = useState("");
  const [profilesLoading, setProfilesLoading] = useState(false);
  const [familyInsightsLoading, setFamilyInsightsLoading] = useState(false);
  const [familySummary, setFamilySummary] = useState([]);
  const [profileBillRecords, setProfileBillRecords] = useState([]);
  const [pendingRecordSelection, setPendingRecordSelection] = useState(null);
  const [analysisScope, setAnalysisScope] = useState("active");

  const [doctorRows, setDoctorRows] = useState([]);
  const [diseaseRows, setDiseaseRows] = useState([]);

  const [navTab, setNavTab] = useState("dashboard");
  const [sidebarKey, setSidebarKey] = useState("dash");
  const [analyticsSubTab, setAnalyticsSubTab] = useState("expenses");
  const [uploadOver, setUploadOver] = useState(false);
  const [toast, setToast] = useState({ show: false, msg: "" });
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [chartHeights, setChartHeights] = useState({});
  const [catWidths, setCatWidths] = useState({});
  const [expenseBarHeights, setExpenseBarHeights] = useState({});

  const selectedIdNum = useMemo(() => {
    const n = Number(selectedBillId);
    return Number.isFinite(n) && n > 0 ? n : null;
  }, [selectedBillId]);

  const selectedProfileIdNum = useMemo(() => {
    const n = Number(activeProfileId);
    return Number.isFinite(n) && n > 0 ? n : null;
  }, [activeProfileId]);

  const resolveProfileIdNum = useCallback((profileId) => {
    const n = Number(profileId);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  }, []);

  const showToast = useCallback((msg) => {
    setToast({ show: true, msg });
    setTimeout(() => setToast((t) => ({ ...t, show: false })), 3200);
  }, []);

  const addDebugLog = useCallback((entry) => {
    setDebugLogs((prev) => {
      const next = prev.concat(entry);
      // Cap logs so UI stays responsive.
      return next.length > 350 ? next.slice(next.length - 350) : next;
    });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.__CHECKMYBILL_LOGGER__ = addDebugLog;
    return () => {
      if (window.__CHECKMYBILL_LOGGER__ === addDebugLog) {
        delete window.__CHECKMYBILL_LOGGER__;
      }
    };
  }, [addDebugLog]);

  const debugEntries = useMemo(() => {
    const q = (debugSearch || "").trim().toLowerCase();
    const ordered = debugLogs.slice().reverse();
    if (!q) return ordered.slice(0, 140);
    const filtered = ordered.filter((e) => {
      const msg = String(e?.message || "").toLowerCase();
      if (msg.includes(q)) return true;
      try {
        const meta = JSON.stringify(e?.meta || {}).toLowerCase();
        return meta.includes(q);
      } catch {
        return false;
      }
    });
    return filtered.slice(0, 140);
  }, [debugLogs, debugSearch]);

  const loadProfiles = useCallback(async () => {
    if (!accessToken) return;
    setProfilesLoading(true);
    try {
      const [list, active] = await Promise.all([
        apiFetch("/profiles", { token: accessToken }),
        apiFetch("/profiles/active", { token: accessToken }),
      ]);
      const rows = Array.isArray(list) ? list : [];
      setProfiles(rows);
      if (active?.id != null) {
        const id = String(active.id);
        setActiveProfileId(id);
        localStorage.setItem("active_profile_id", id);
      }
      return rows;
    } catch (err) {
      setProfiles([]);
      setError(String(err.message || err));
      return [];
    } finally {
      setProfilesLoading(false);
    }
  }, [accessToken]);

  const loadFamilyInsights = useCallback(async (profilesOverride, activeProfileIdOverride) => {
    const profilesToUse = Array.isArray(profilesOverride) ? profilesOverride : profiles;
    const activeId = activeProfileIdOverride != null ? String(activeProfileIdOverride) : String(activeProfileId || "");
    const requestId = ++familyInsightsRequestRef.current;
    if (!accessToken || !profilesToUse.length) {
      setFamilySummary([]);
      setProfileBillRecords([]);
      return;
    }
    setFamilyInsightsLoading(true);
    try {
      const rows = await Promise.all(
        profilesToUse.map(async (profile) => {
          const data = await apiFetch("/bill/list", {
            token: accessToken,
            profileId: profile.id,
          });
          const memberBills = (Array.isArray(data) ? data : []).slice().sort((a, b) => {
            const aTime = new Date(a?.created_at || a?.date || 0).getTime() || 0;
            const bTime = new Date(b?.created_at || b?.date || 0).getTime() || 0;
            return bTime - aTime;
          });
          const totalSpend = memberBills.reduce((sum, bill) => sum + (Number(bill.total_amount) || 0), 0);
          const surgerySpend = memberBills.reduce(
            (sum, bill) => sum + estimateSurgerySpend(bill.items),
            0
          );
          return {
            profileId: profile.id,
            name: profile.name || "Unnamed",
            relation: profile.relation || "Family",
            insuranceId: profile.insurance_id || "",
            isActive: String(profile.id) === activeId,
            billCount: memberBills.length,
            totalSpend,
            surgerySpend,
            lastUploadedAt: memberBills[0]?.created_at || memberBills[0]?.date || null,
            bills: memberBills,
          };
        })
      );
      if (requestId !== familyInsightsRequestRef.current) return;
      const sortedRecords = rows.slice().sort((a, b) => {
        if (a.isActive === b.isActive) return 0;
        return a.isActive ? -1 : 1;
      });
      setProfileBillRecords(sortedRecords);
      setFamilySummary(
        rows
          .map(({ insuranceId, isActive, lastUploadedAt, bills, ...summary }) => summary)
          .sort((a, b) => (b.totalSpend || 0) - (a.totalSpend || 0))
      );
    } catch (err) {
      if (requestId !== familyInsightsRequestRef.current) return;
      setFamilySummary([]);
      setProfileBillRecords([]);
      setError(String(err.message || err));
    } finally {
      if (requestId !== familyInsightsRequestRef.current) return;
      setFamilyInsightsLoading(false);
    }
  }, [accessToken, profiles, activeProfileId]);

  const loadBills = useCallback(async (profileIdOverride) => {
    if (!accessToken) return;
    const requestId = ++billsRequestRef.current;
    const effectiveProfileId = resolveProfileIdNum(profileIdOverride ?? selectedProfileIdNum);
    setError("");
    setLoadingBills(true);
    try {
      const data = await apiFetch("/bill/list", {
        token: accessToken,
        profileId: effectiveProfileId,
      });
      if (requestId !== billsRequestRef.current) return;
      setBills(Array.isArray(data) ? data : []);
    } catch (err) {
      if (requestId !== billsRequestRef.current) return;
      setError(String(err.message || err));
      setBills([]);
    } finally {
      if (requestId !== billsRequestRef.current) return;
      setLoadingBills(false);
    }
  }, [accessToken, resolveProfileIdNum, selectedProfileIdNum]);

  const loadBillDetails = useCallback(
    async (id, profileIdOverride) => {
      if (!accessToken || !id) return;
      const requestId = ++billDetailsRequestRef.current;
      const effectiveProfileId = resolveProfileIdNum(profileIdOverride ?? selectedProfileIdNum);
      setLoadingAnalysis(true);
      try {
        const [a, f] = await Promise.all([
          apiFetch(`/analysis/${id}`, {
            token: accessToken,
            profileId: effectiveProfileId,
          }),
          apiFetch(`/fraud/${id}`, {
            token: accessToken,
            profileId: effectiveProfileId,
          }),
        ]);
        if (requestId !== billDetailsRequestRef.current) return;
        setAnalysis(a);
        setFraudFlags(f);
      } catch {
        if (requestId !== billDetailsRequestRef.current) return;
        setAnalysis(null);
        setFraudFlags(null);
      } finally {
        if (requestId !== billDetailsRequestRef.current) return;
        setLoadingAnalysis(false);
      }
    },
    [accessToken, resolveProfileIdNum, selectedProfileIdNum]
  );

  const loadAnalytics = useCallback(async (profileIdOverride) => {
    if (!accessToken) return;
    const requestId = ++analyticsRequestRef.current;
    const effectiveProfileId = resolveProfileIdNum(profileIdOverride ?? selectedProfileIdNum);
    setLoadingAnalytics(true);
    try {
      const d = await apiFetch("/analytics/doctor", {
        token: accessToken,
        profileId: effectiveProfileId,
      });
      if (requestId !== analyticsRequestRef.current) return;
      setDoctorRows(d.results || []);
    } catch {
      if (requestId !== analyticsRequestRef.current) return;
      setDoctorRows([]);
    }
    try {
      const dis = await apiFetch("/analytics/disease", {
        token: accessToken,
        profileId: effectiveProfileId,
      });
      if (requestId !== analyticsRequestRef.current) return;
      setDiseaseRows(dis.results || []);
    } catch {
      if (requestId !== analyticsRequestRef.current) return;
      setDiseaseRows([]);
    } finally {
      if (requestId !== analyticsRequestRef.current) return;
      setLoadingAnalytics(false);
    }
  }, [accessToken, resolveProfileIdNum, selectedProfileIdNum]);

  useEffect(() => {
    if (!accessToken) return;
    loadProfiles();
    loadBills();
    loadAnalytics();
  }, [accessToken, loadProfiles, loadBills, loadAnalytics]);

  useEffect(() => {
    if (!accessToken) return;
    loadFamilyInsights();
  }, [accessToken, loadFamilyInsights]);

  useEffect(() => {
    if (!accessToken || !bills.length) return;
    if (!selectedBillId || !bills.some((bill) => String(bill.id) === selectedBillId)) {
      setSelectedBillId(String(bills[0].id));
    }
  }, [accessToken, bills, selectedBillId]);

  useEffect(() => {
    if (!pendingRecordSelection || !bills.length) return;
    if (String(activeProfileId) !== String(pendingRecordSelection.profileId)) return;
    const wantedBillId = String(pendingRecordSelection.billId);
    if (bills.some((bill) => String(bill.id) === wantedBillId)) {
      setSelectedBillId(wantedBillId);
      setPendingRecordSelection(null);
    }
  }, [activeProfileId, bills, pendingRecordSelection]);

  useEffect(() => {
    if (!accessToken) return;
    billDetailsRequestRef.current += 1;
    setSelectedBillId("");
    setAnalysis(null);
    setFraudFlags(null);
  }, [accessToken, selectedProfileIdNum]);

  useEffect(() => {
    if (selectedIdNum) loadBillDetails(selectedIdNum);
    else {
      setAnalysis(null);
      setFraudFlags(null);
    }
  }, [selectedIdNum, loadBillDetails]);

  const doctorsForChart = useMemo(() => {
    if (doctorRows.length) return doctorRows;
    return aggregateDoctorsFromBills(bills);
  }, [doctorRows, bills]);

  const chartMax = useMemo(() => {
    const vals = doctorsForChart.map((r) => Number(r.avg_cost) || 0);
    return Math.max(...vals, 1);
  }, [doctorsForChart]);

  useEffect(() => {
    const t = setTimeout(() => {
      const h = {};
      doctorsForChart.forEach((r, i) => {
        h[i] = Math.round((Number(r.avg_cost) / chartMax) * 100);
      });
      setChartHeights(h);
    }, 350);
    return () => clearTimeout(t);
  }, [doctorsForChart, chartMax]);

  const categoryData = useMemo(() => {
    const parsedItems = analysis?.parsed?.items;
    if (parsedItems?.length) {
      const rows = categorizeParsedItems(parsedItems);
      if (rows?.length) return rows;
    }
    if (diseaseRows.length) {
      const maxAmt = Math.max(...diseaseRows.map((r) => Number(r.total_amount) || 0), 1);
      const colors = ["#2563eb", "#0891b2", "#7c3aed", "#d97706", "#dc2626", "#059669"];
      return diseaseRows.slice(0, 6).map((r, i) => ({
        n: r.disease || "Disease",
        v: Math.round((Number(r.total_amount) || 0) / 1000),
        pct: Math.round(((Number(r.total_amount) || 0) / maxAmt) * 100),
        c: colors[i % colors.length],
      }));
    }
    return aggregateDiseaseFromBills(bills);
  }, [analysis, diseaseRows, bills]);

  useEffect(() => {
    const t = setTimeout(() => {
      const w = {};
      categoryData.forEach((c, i) => {
        w[i] = c.pct;
      });
      setCatWidths(w);
    }, 450);
    return () => clearTimeout(t);
  }, [categoryData]);

  useEffect(() => {
    const t = setTimeout(() => {
      const h = {};
      categoryData.forEach((c, i) => {
        h[i] = c.pct;
      });
      setExpenseBarHeights(h);
    }, 350);
    return () => clearTimeout(t);
  }, [categoryData]);

  const selectedBill = useMemo(
    () => bills.find((b) => String(b.id) === selectedBillId) || null,
    [bills, selectedBillId]
  );

  const parsed = analysis?.parsed;
  const parsedItems = parsed?.items || [];
  const parsedTotalFromItems = useMemo(
    () =>
      parsedItems.reduce((s, i) => {
        const qty = Number(i?.quantity ?? 1) || 1;
        const unit = Number(i?.unit_price ?? 0) || 0;
        const total = i?.total_price != null ? Number(i.total_price) || 0 : qty * unit;
        return s + (total > 0 ? total : 0);
      }, 0),
    [parsedItems]
  );
  const parsedTotal = Number(parsed?.total_amount) || parsedTotalFromItems || 0;
  const topParsedItems = useMemo(() => {
    return [...parsedItems]
      .map((i) => {
        const qty = Number(i?.quantity ?? 1) || 1;
        const unit = Number(i?.unit_price ?? 0) || 0;
        const total = i?.total_price != null ? Number(i.total_price) || 0 : qty * unit;
        return { ...i, computed_total: total > 0 ? total : 0 };
      })
      .sort((a, b) => (b.computed_total || 0) - (a.computed_total || 0))
      .slice(0, 5);
  }, [parsedItems]);
  const topExpenseCategory = categoryData?.[0]?.n || "—";

  const totalSpend = useMemo(
    () => bills.reduce((s, b) => s + (Number(b.total_amount) || 0), 0),
    [bills]
  );

  const topDoctor = useMemo(() => {
    const list = doctorsForChart;
    if (!list.length) return null;
    return list[0];
  }, [doctorsForChart]);

  const topDisease = useMemo(() => {
    if (diseaseRows.length) {
      return { name: diseaseRows[0].disease, total: diseaseRows[0].total_amount };
    }
    const agg = aggregateDiseaseFromBills(bills);
    return agg.length ? { name: agg[0].n, total: agg[0].v * 1000 } : null;
  }, [diseaseRows, bills]);

  const flagCount = fraudFlags?.length ?? 0;
  const auditScore = Math.max(0, Math.min(100, 100 - Math.min(flagCount * 14, 85)));

  const savingsHint = useMemo(() => {
    if (!flagCount) return "No flags on this bill — review other bills or upload a new one.";
    return `${flagCount} issue(s) flagged — review line items and compare to standard charges where applicable.`;
  }, [flagCount]);

  const timelineItems = useMemo(() => {
    return [...bills]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 5)
      .map((b) => ({
        date: b.date
          ? new Date(b.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
          : new Date(b.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
        event: `Bill #${b.id}`,
        detail: `${b.hospital_name || "Hospital"} · ${fmtInr(b.total_amount)}`,
      }));
  }, [bills]);

  async function handleAuth(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const path = mode === "register" ? "/auth/register" : "/auth/login";
      const data = await apiFetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      setAccessToken(data.access_token);
      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("user_email", email);
      localStorage.removeItem("active_profile_id");
      setUserEmail(email);
      setActiveProfileId("");
      setProfiles([]);
      setFamilySummary([]);
      setProfileBillRecords([]);
      setPendingRecordSelection(null);
      setProfileRelation("Self");
      setAnalysisScope("active");
      setShowAuth(false);
      showToast(mode === "register" ? "Account created — welcome!" : "Signed in");
    } catch (err) {
      setError(String(err.message || err));
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user_email");
    localStorage.removeItem("active_profile_id");
    setAccessToken("");
    setUserEmail("");
    setBills([]);
    setSelectedBillId("");
    setAnalysis(null);
    setFraudFlags(null);
    setProfiles([]);
    setActiveProfileId("");
    setProfileName("");
    setProfileRelation("Self");
    setProfileInsuranceId("");
    setFamilySummary([]);
    setProfileBillRecords([]);
    setPendingRecordSelection(null);
    setAnalysisScope("active");
    setError("");
    showToast("Signed out");
  }

  async function handleUpload(file) {
    if (!file || !accessToken) return;
    setBusy(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const data = await apiFetch("/bill/upload", {
        token: accessToken,
        profileId: selectedProfileIdNum || undefined,
        method: "POST",
        body: fd,
      });
      if (data?.bill_id != null) {
        setSelectedBillId(String(data.bill_id));
        setAnalysis(data);
        setFraudFlags(data.fraud_flags ?? []);
      }
      await loadBills();
      await loadAnalytics();
      await loadFamilyInsights();
      showToast("Bill uploaded and audited");
    } catch (err) {
      setError(String(err.message || err));
      showToast("Upload failed — see message above");
    } finally {
      setShowUploadPanel(false);
      setBusy(false);
    }
  }

  function onFileChange(e) {
    const f = e.target.files?.[0];
    if (f) handleUpload(f);
    e.target.value = "";
  }

  function onDrop(e) {
    e.preventDefault();
    setUploadOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleUpload(f);
  }

  async function downloadDispute(options = {}) {
    if (!selectedIdNum || !accessToken) {
      showToast("Select a bill first");
      return;
    }
    const selectedIssues = Array.isArray(options?.selectedIssues)
      ? options.selectedIssues.map(normalizeDisputeIssue).filter((issue) => issue.title)
      : [];
    setBusy(true);
    try {
      const data = await apiFetch(`/dispute/${selectedIdNum}`, {
        token: accessToken,
        profileId: selectedProfileIdNum || undefined,
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selected_issues: selectedIssues }),
      });
      const text = data?.letter || "";
      const lines = text.split(/\r?\n/).map((line) => line.trimEnd()).filter((line) => line.trim().length > 0);
      const blob = createPdfBlob("", lines.length ? lines : ["Dispute letter unavailable."]);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `dispute-bill-${selectedIdNum}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(selectedIssues.length ? "Custom dispute PDF downloaded" : "Dispute letter downloaded (PDF)");
    } catch (err) {
      showToast(String(err.message || err));
    } finally {
      setBusy(false);
    }
  }

  function scrollToFlags() {
    flagsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function handleCreateProfile(e) {
    e.preventDefault();
    if (!accessToken || !profileName.trim()) return;
    setBusy(true);
    setError("");
    try {
      const created = await apiFetch("/profiles", {
        token: accessToken,
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profileName.trim(),
          relation: profileRelation.trim(),
          insurance_id: profileInsuranceId.trim() || null,
        }),
      });
      if (created?.id != null) {
        const id = String(created.id);
        setActiveProfileId(id);
        localStorage.setItem("active_profile_id", id);
        setBills([]);
        setSelectedBillId("");
        setAnalysis(null);
        setFraudFlags(null);
        const rows = await loadProfiles();
        await Promise.all([
          loadBills(id),
          loadAnalytics(id),
          loadFamilyInsights(rows, id),
        ]);
      }
      setProfileName("");
      setProfileRelation("Self");
      setProfileInsuranceId("");
      showToast("Profile created");
    } catch (err) {
      setError(String(err.message || err));
      showToast("Profile creation failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleSwitchProfile(profileId) {
    if (!accessToken || !profileId) return;
    setBusy(true);
    setError("");
    try {
      const data = await apiFetch(`/profiles/${profileId}/switch`, {
        token: accessToken,
        method: "POST",
      });
      const id = String(data?.id || profileId);
      setActiveProfileId(id);
      localStorage.setItem("active_profile_id", id);
      setBills([]);
      setSelectedBillId("");
      setAnalysis(null);
      setFraudFlags(null);
      const rows = await loadProfiles();
      await Promise.all([
        loadBills(id),
        loadAnalytics(id),
        loadFamilyInsights(rows, id),
      ]);
      showToast(`Switched to ${data?.name || "profile"}`);
    } catch (err) {
      setError(String(err.message || err));
      showToast("Profile switch failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleOpenRecordBill(profileId, billId) {
    if (!profileId || !billId) return;
    if (String(profileId) === String(activeProfileId)) {
      setSelectedBillId(String(billId));
      return;
    }
    setPendingRecordSelection({ profileId: String(profileId), billId: String(billId) });
    await handleSwitchProfile(profileId);
  }

  const refreshRecordLibrary = useCallback(async () => {
    await Promise.all([loadBills(), loadFamilyInsights()]);
  }, [loadBills, loadFamilyInsights]);

  const avatarLetters = (userEmail || email || "U").slice(0, 2).toUpperCase();

  const docCards = useMemo(() => {
    const rows = doctorsForChart.slice(0, 5);
    return rows.map((r, i) => {
      const score = Math.min(99, Math.round(60 + (Math.log1p(Number(r.avg_cost) || 1) / Math.log1p(chartMax)) * 35));
      const c = ["#2563eb", "#059669", "#d97706", "#7c3aed", "#dc2626"][i % 5];
      return {
        key: r.doctor + i,
        name: r.doctor,
        spec: `Avg charge ${fmtInr(r.avg_cost)}`,
        score,
        c,
        icon: "👨‍⚕️",
      };
    });
  }, [doctorsForChart, chartMax]);

  const activeProfile = useMemo(
    () => profiles.find((profile) => String(profile.id) === String(activeProfileId)) || null,
    [profiles, activeProfileId]
  );

  const familyTotals = useMemo(() => {
    const totalSpend = familySummary.reduce((sum, row) => sum + (row.totalSpend || 0), 0);
    const surgerySpend = familySummary.reduce((sum, row) => sum + (row.surgerySpend || 0), 0);
    const billCount = familySummary.reduce((sum, row) => sum + (row.billCount || 0), 0);
    return { totalSpend, surgerySpend, billCount };
  }, [familySummary]);

  if (!accessToken) {
    return (
      <>
        <DottedSurface />
        <Landing onCta={() => setShowAuth(true)} onLogin={() => { setMode("login"); setShowAuth(true); }} onRegister={() => { setMode("register"); setShowAuth(true); }} />
        {showAuth ? (
          <ModernAnimatedSignIn
            mode={mode}
            email={email}
            password={password}
            busy={busy}
            error={error}
            onClose={() => setShowAuth(false)}
            onEmailChange={setEmail}
            onPasswordChange={setPassword}
            onModeChange={setMode}
            onSubmit={handleAuth}
          />
        ) : null}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(95,114,255,0.28),transparent_22%),radial-gradient(circle_at_top_right,rgba(58,227,201,0.14),transparent_18%),linear-gradient(180deg,#050914_0%,#0b1220_100%)] px-4 py-6 sm:px-6 lg:px-8">
      <BentoCard
        userName={greetingName(userEmail)}
        userEmail={userEmail}
        bills={bills}
        selectedBillId={selectedBillId}
        onSelectBill={setSelectedBillId}
        selectedBill={selectedBill}
        fraudFlags={fraudFlags}
        parsed={parsed}
        parsedTotal={parsedTotal}
        topParsedItems={topParsedItems}
        categoryData={categoryData}
        doctorsForChart={doctorsForChart}
        timelineItems={timelineItems}
        profiles={profiles}
        activeProfile={activeProfile}
        profilesLoading={profilesLoading}
        profileName={profileName}
        profileRelation={profileRelation}
        profileInsuranceId={profileInsuranceId}
        onProfileNameChange={setProfileName}
        onProfileRelationChange={setProfileRelation}
        onProfileInsuranceIdChange={setProfileInsuranceId}
        onCreateProfile={handleCreateProfile}
        onSwitchProfile={handleSwitchProfile}
        onRefreshProfiles={loadProfiles}
        familyInsightsLoading={familyInsightsLoading}
        familySummary={familySummary}
        profileBillRecords={profileBillRecords}
        familyTotals={familyTotals}
        analysisScope={analysisScope}
        onAnalysisScopeChange={setAnalysisScope}
        loadingBills={loadingBills}
        loadingAnalysis={loadingAnalysis}
        loadingAnalytics={loadingAnalytics}
        busy={busy}
        onUpload={handleUpload}
        onRefreshBills={loadBills}
        onRefreshRecords={refreshRecordLibrary}
        onRefreshAnalytics={loadAnalytics}
        onOpenRecordBill={handleOpenRecordBill}
        onDownloadDispute={downloadDispute}
        onLogout={logout}
      />
      <div
        className={`pointer-events-none fixed bottom-6 right-6 z-50 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-medium text-white shadow-[0_18px_48px_rgba(15,23,42,0.28)] transition-all duration-300 ${
          toast.show ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
        }`}
        role="status"
        aria-live="polite"
      >
        {toast.msg}
      </div>
    </div>
  );

  return (
    <div className="dash">
      <div className="bg-anim" aria-hidden="true" />
      <div className="dash-app">
        <nav>
          <button type="button" className="logo" onClick={() => setNavTab("dashboard")}>
            <div className="logo-mark">🏥</div>
            MomentextBills
          </button>
          <div className="nav-center">
            <button
              type="button"
              className={`nav-link ${navTab === "dashboard" ? "active" : ""}`}
              onClick={() => setNavTab("dashboard")}
            >
              Dashboard
            </button>
            <button
              type="button"
              className={`nav-link ${navTab === "bills" ? "active" : ""}`}
              onClick={() => {
                setNavTab("bills");
                document.getElementById("recent-bills")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              My Bills
            </button>
            <button
              type="button"
              className={`nav-link ${navTab === "analytics" ? "active" : ""}`}
              onClick={() => {
                setNavTab("analytics");
                setAnalyticsSubTab("expenses");
                document.getElementById("analytics-section")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              Analytics
            </button>
          </div>
          <div className="nav-right">
            <button type="button" className="icon-btn notif" onClick={() => showToast(`${flagCount} active flag(s) on selected bill`)}>
              🔔
            </button>
            <button type="button" className="icon-btn" onClick={() => showToast("Help: upload a PDF or image of your hospital bill.")}>
              ❓
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setDebugOpen((v) => !v)}
              aria-pressed={debugOpen}
              title="Frontend debug logs (requests/responses)"
            >
              🧪
            </button>
            <div className="avatar">{avatarLetters}</div>
            <button type="button" className="btn-primary" disabled={busy} onClick={() => setShowUploadPanel(true)}>
              ＋ Upload Bill
            </button>
            <button type="button" className="btn-outline" onClick={logout} title="Sign out">
              Out
            </button>
          </div>
        </nav>

        <input
          ref={fileRef}
          type="file"
          accept="application/pdf,image/*"
          style={{ display: "none" }}
          onChange={onFileChange}
        />

        <div className="layout">
          <aside>
            <div className="sg">
              <div className="sg-label">Overview</div>
              <button type="button" className={`si ${sidebarKey === "dash" ? "active" : ""}`} onClick={() => setSidebarKey("dash")}>
                <span className="si-icon">📊</span> Dashboard
              </button>
              <button type="button" className={`si ${sidebarKey === "audit" ? "active" : ""}`} onClick={() => { setSidebarKey("audit"); scrollToFlags(); }}>
                <span className="si-icon">🔍</span> Bill Audit {flagCount ? <span className="si-badge">{flagCount}</span> : null}
              </button>
              <button
                type="button"
                className={`si ${sidebarKey === "bills" ? "active" : ""}`}
                onClick={() => {
                  setSidebarKey("bills");
                  document.getElementById("recent-bills")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                <span className="si-icon">📁</span> My Documents
              </button>
            </div>
            <div className="sg">
              <div className="sg-label">Insights</div>
              <button
                type="button"
                className="si"
                onClick={() => {
                  setAnalyticsSubTab("expenses");
                  document.getElementById("analytics-section")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                <span className="si-icon">💰</span> Expenses
              </button>
              <button
                type="button"
                className="si"
                onClick={() => {
                  setAnalyticsSubTab("providers");
                  document.getElementById("analytics-section")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                <span className="si-icon">🏥</span> Providers
              </button>
            </div>
          </aside>

          <div className="page">
            <div className="ph">
              <div>
                <div className="page-title">Good morning, {greetingName(userEmail || email)} 👋</div>
                <div className="page-sub">Health &amp; billing overview · {new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</div>
              </div>
              <div className="live-pill">
                <div className="live-dot" />
                {busy ? "Processing…" : "Live updates"}
              </div>
            </div>

            {error ? (
              <div className="auth-error" style={{ margin: 0 }}>
                {error}
              </div>
            ) : null}

            {navTab === "dashboard" && (
            <>
            <div className="stats-grid">
              <div className="sc">
                <div className="sc-top">
                  <div className="sc-icon" style={{ background: "#eff4ff" }}>
                    📄
                  </div>
                  <div className="sc-trend up">Bills on file</div>
                </div>
                <div className="sc-val" style={{ color: "var(--blue)" }}>{loadingBills ? "…" : bills.length}</div>
                <div className="sc-label">Bills Uploaded</div>
              </div>
              <div className="sc">
                <div className="sc-top">
                  <div className="sc-icon" style={{ background: "#ecfdf5" }}>💰</div>
                  <div className="sc-trend up">YTD</div>
                </div>
                <div className="sc-val" style={{ color: "var(--green)" }}>{loadingBills ? "…" : fmtInr(totalSpend)}</div>
                <div className="sc-label">Total spend (sum of bills)</div>
              </div>
              <div className="sc">
                <div className="sc-top">
                  <div className="sc-icon" style={{ background: "#fef2f2" }}>🚨</div>
                  <div className={`sc-trend ${flagCount ? "warn" : "up"}`}>{flagCount ? "Review" : "Clear"}</div>
                </div>
                <div className="sc-val" style={{ color: "var(--red)" }}>{loadingAnalysis ? "…" : flagCount}</div>
                <div className="sc-label">Flags on selected bill</div>
              </div>
              <div className="sc">
                <div className="sc-top">
                  <div className="sc-icon" style={{ background: "#fffbeb" }}>📈</div>
                  <div className="sc-trend warn">Audit score</div>
                </div>
                <div className="sc-val" style={{ color: "var(--amber)" }}>{auditScore}%</div>
                <div className="sc-label">Estimated bill health</div>
              </div>
            </div>

            <div className="card snap-card">
              <div className="card-head">
                <div>
                  <div className="card-eyebrow">Minimal dashboard</div>
                  <div className="card-title">Spend Snapshot</div>
                </div>
                <div className="chip-row">
                  <span className="chip primary">
                    Top doctor: {topDoctor?.doctor || "—"} · {topDoctor ? fmtInr(topDoctor.avg_cost) : "—"}
                  </span>
                  <span className="chip">
                    Top disease: {topDisease?.name || "—"} · {topDisease?.total ? fmtInr(topDisease.total) : "—"}
                  </span>
                  <button type="button" className="btn-ghost" onClick={() => setShowUploadPanel(true)}>
                    Upload file
                  </button>
                </div>
              </div>
              <div className="card-body">
                <table className="snapshot-table">
                  <thead>
                    <tr>
                      <th>Bill</th>
                      <th>Doctor</th>
                      <th>Hospital</th>
                      <th>Amount</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bills.length ? (
                      [...bills]
                        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                        .slice(0, 8)
                        .map((b) => (
                          <tr key={b.id}>
                            <td>#{b.id}</td>
                            <td>{b.doctor_name || "—"}</td>
                            <td>{b.hospital_name || "—"}</td>
                            <td>{fmtInr(b.total_amount)}</td>
                            <td>
                              {new Date(b.date || b.created_at).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                              })}
                            </td>
                          </tr>
                        ))
                    ) : (
                      <tr>
                        <td colSpan={5} style={{ color: "var(--text3)", padding: 16 }}>
                          No bills yet. Click “Upload file” to start.
                        </td>
                      </tr>
                    )}
                    <tr className="snapshot-total">
                      <td colSpan={3}>Total recorded spend</td>
                      <td>{fmtInr(totalSpend)}</td>
                      <td />
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="audit-banner">
              <div className="ring-wrap">
                <svg width="88" height="88" viewBox="0 0 88 88">
                  <circle cx="44" cy="44" r="35" fill="none" stroke="#e8edf3" strokeWidth="6" />
                  <circle
                    cx="44"
                    cy="44"
                    r="35"
                    fill="none"
                    stroke="url(#rg)"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray="220"
                    strokeDashoffset={220 * (1 - auditScore / 100)}
                  />
                  <defs>
                    <linearGradient id="rg" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#2563eb" />
                      <stop offset="100%" stopColor="#0891b2" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="ring-center">
                  <div className="ring-pct">{auditScore}%</div>
                  <div className="ring-sub">Score</div>
                </div>
              </div>
              <div className="audit-info">
                <div className="audit-hosp">
                  {selectedBill ? `Bill #${selectedBill.id}` : "No bill selected"} · {parsed?.hospital || selectedBill?.hospital_name || "—"}
                </div>
                <div className="audit-amount">{fmtInr(parsed?.total_amount ?? selectedBill?.total_amount)}</div>
                <div className="audit-desc">{savingsHint}</div>
              </div>
              <div className="audit-actions">
                <button type="button" className="btn-outline" onClick={scrollToFlags}>
                  👁 View Details
                </button>
                <button type="button" className="btn-green" disabled={busy || !selectedIdNum} onClick={downloadDispute}>
                  📥 Download Report
                </button>
              </div>
            </div>
            </>
            )}

            {navTab === "bills" && (
            <>
            <div className="two-col" ref={flagsRef}>
              <div className="card" id="flags-card">
                <div className="card-head">
                  <div className="card-title">🚨 Audit Flags</div>
                  <button type="button" className="card-link" onClick={scrollToFlags}>
                    Selected bill
                  </button>
                </div>
                <div className="card-body">
                  {loadingAnalysis ? (
                    <p style={{ color: "var(--text3)", fontSize: "0.85rem" }}>Loading audit details…</p>
                  ) : !fraudFlags?.length ? (
                    <p style={{ color: "var(--text3)", fontSize: "0.85rem" }}>Upload or select a bill to see fraud flags.</p>
                  ) : (
                    <div className="flag-list">
                      {fraudFlags.map((f, i) => {
                        const tone = flagTone(f.rule);
                        return (
                          <div key={i} className={`flag ${tone === "red" ? "red" : tone === "green" ? "green" : "yellow"}`}>
                            <div className="flag-dot" />
                            <div>
                              <div className="flag-title">{f.rule || "Flag"}</div>
                              <div className="flag-detail">{f.detail || ""}</div>
                              <span className="flag-chip">{(f.rule || "issue").toUpperCase().slice(0, 12)}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="card">
                <div className="card-head">
                  <div className="card-title">🗓 Bill timeline</div>
                  <button type="button" className="card-link" onClick={loadBills}>
                    Refresh
                  </button>
                </div>
                <div className="card-body">
                  {loadingBills ? (
                    <p style={{ color: "var(--text3)", fontSize: "0.85rem" }}>Loading bills…</p>
                  ) : !timelineItems.length ? (
                    <p style={{ color: "var(--text3)", fontSize: "0.85rem" }}>No bills yet — upload one above.</p>
                  ) : (
                    <div className="tl">
                      {timelineItems.map((t, i) => (
                        <div key={i} className="tl-item">
                          <div className="tl-left">
                            <div className="tl-dot" />
                            <div className="tl-line" />
                          </div>
                          <div>
                            <div className="tl-date">{t.date}</div>
                            <div className="tl-event">{t.event}</div>
                            <div className="tl-detail">{t.detail}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
            </>
            )}

            {navTab === "analytics" && (
            <div className="card" id="analytics-section">
              <div className="card-head">
                <div className="card-title">
                  {analyticsSubTab === "expenses" ? "💸 Expenses Overview" : "⭐ Provider Performance"}
                </div>
                <div className="analytics-header-right">
                  <button type="button" className="card-link" onClick={loadAnalytics}>
                    Refresh
                  </button>
                  <div className="analytics-tabs">
                    <button
                      type="button"
                      className={`tab-btn ${analyticsSubTab === "expenses" ? "active" : ""}`}
                      onClick={() => setAnalyticsSubTab("expenses")}
                    >
                      Expenses
                    </button>
                    <button
                      type="button"
                      className={`tab-btn ${analyticsSubTab === "providers" ? "active" : ""}`}
                      onClick={() => setAnalyticsSubTab("providers")}
                    >
                      Providers
                    </button>
                  </div>
                </div>
              </div>
              <div className="card-body">
                {analyticsSubTab === "expenses" ? (
                  loadingAnalytics ? (
                    <p style={{ color: "var(--text3)", fontSize: "0.85rem" }}>Loading expenses…</p>
                  ) : categoryData.length ? (
                    <>
                      <div className="chart-bars">
                        {categoryData.slice(0, 6).map((c, i) => {
                          const pct = expenseBarHeights[i] ?? 0;
                          return (
                            <div key={c.n + i} className="bar-col">
                              <div className="bar-val">{c.v ? `₹${c.v}k` : "—"}</div>
                              <div className="bar-outer" style={{ height: 105 }}>
                                <div className="bar-fill" style={{ height: `${pct}%`, background: c.c }} />
                              </div>
                              <div className="bar-label" title={c.n}>
                                {c.n.slice(0, 5)}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="cat-bars">
                        {categoryData.map((c, i) => (
                          <div key={i} className="cat-row">
                            <div className="cat-name" title={c.n}>
                              {c.n}
                            </div>
                            <div className="cat-track">
                              <div
                                className="cat-fill"
                                style={{ width: `${catWidths[i] ?? 0}%`, background: c.c }}
                              />
                            </div>
                            <div className="cat-amt">{c.v ? `₹${c.v}k` : "—"}</div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p style={{ color: "var(--text3)", fontSize: "0.85rem" }}>No expense data yet — upload a bill.</p>
                  )
                ) : loadingAnalytics ? (
                  <p style={{ color: "var(--text3)", fontSize: "0.85rem" }}>Loading providers…</p>
                ) : doctorsForChart.length ? (
                  <>
                    <div className="chart-bars">
                      {doctorsForChart.slice(0, 6).map((r, i) => {
                        const pct = chartHeights[i] ?? 0;
                        return (
                          <div key={r.doctor + i} className="bar-col">
                            <div className="bar-val">{fmtInr(r.avg_cost)}</div>
                            <div className="bar-outer" style={{ height: 105 }}>
                              <div className="bar-fill" style={{ height: `${pct}%` }} />
                            </div>
                            <div className="bar-label" title={r.doctor}>
                              {(r.doctor || "?").slice(0, 5)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="doc-list" style={{ marginTop: 12 }}>
                      {docCards.length ? (
                        docCards.map((d) => {
                          const r = 17;
                          const circ = 2 * Math.PI * r;
                          const off = circ * (1 - d.score / 100);
                          return (
                            <button
                              key={d.key}
                              type="button"
                              className="doc-card"
                              onClick={() => showToast(`${d.name}: ${d.spec}`)}
                            >
                              <div className="doc-avatar">{d.icon}</div>
                              <div>
                                <div className="doc-name">{d.name}</div>
                                <div className="doc-spec">{d.spec}</div>
                              </div>
                              <div className="doc-ring">
                                <svg width="42" height="42" viewBox="0 0 42 42">
                                  <circle cx="21" cy="21" r={r} fill="none" stroke="#e8edf3" strokeWidth="3.5" />
                                  <circle
                                    cx="21"
                                    cy="21"
                                    r={r}
                                    fill="none"
                                    stroke={d.c}
                                    strokeWidth="3.5"
                                    strokeLinecap="round"
                                    strokeDasharray={circ}
                                    strokeDashoffset={off}
                                  />
                                </svg>
                                <div className="doc-ring-num" style={{ color: d.c }}>
                                  {d.score}
                                </div>
                              </div>
                            </button>
                          );
                        })
                      ) : (
                        <p style={{ color: "var(--text3)", fontSize: "0.85rem" }}>No providers yet.</p>
                      )}
                    </div>
                  </>
                ) : (
                  <p style={{ color: "var(--text3)", fontSize: "0.85rem" }}>No provider data yet.</p>
                )}
              </div>
            </div>
            )}

            {navTab === "bills" && (
            <>
            <div className="card" id="recent-bills">
              <div className="card-head">
                <div className="card-title">🧾 Recent Bills</div>
                <button type="button" className="card-link" onClick={loadBills}>
                  Refresh
                </button>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                <table className="bills-table">
                  <thead>
                    <tr>
                      <th>Hospital</th>
                      <th>Date</th>
                      <th>Amount</th>
                      <th>Flags</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loadingBills ? (
                      <tr>
                        <td colSpan={5} style={{ padding: 24, color: "var(--text3)" }}>
                          Loading bills…
                        </td>
                      </tr>
                    ) : bills.length ? (
                      bills.slice(0, 12).map((b) => {
                        const sel = String(b.id) === selectedBillId;
                        const audited = b.total_amount != null;
                        const flagged = sel && flagCount > 0;
                        return (
                          <tr
                            key={b.id}
                            className={sel ? "selected" : ""}
                            onClick={() => setSelectedBillId(String(b.id))}
                          >
                            <td>
                              <div className="hosp-name">{b.hospital_name || "—"}</div>
                            </td>
                            <td style={{ color: "var(--text3)" }}>
                              {b.date ? new Date(b.date).toLocaleDateString("en-IN") : new Date(b.created_at).toLocaleDateString("en-IN")}
                            </td>
                            <td>
                              <span className="amt-bold">{fmtInr(b.total_amount)}</span>
                            </td>
                            <td>{sel ? flagCount : "—"}</td>
                            <td>
                              {flagged ? (
                                <span className="pill flagged">
                                  <span className="pill-dot" />
                                  Flagged
                                </span>
                              ) : audited ? (
                                <span className="pill audited">
                                  <span className="pill-dot" />
                                  Audited
                                </span>
                              ) : (
                                <span className="pill processing">
                                  <span className="pill-dot" />
                                  Processing
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={5} style={{ padding: 24, color: "var(--text3)" }}>
                          No bills — upload one above.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            </>
            )}

            <div className="card">
              <div className="card-head">
                <div className="card-title">🔔 Alerts</div>
                <button type="button" className="card-link" onClick={() => showToast("All caught up")}>
                  Mark all read
                </button>
              </div>
              <div className="card-body">
                <div className="notif-list">
                  {flagCount > 0 ? (
                    <div className="notif unread" style={{ animationDelay: "0.04s" }}>
                      <div className="ni-wrap">🔍</div>
                      <div>
                        <div className="notif-text">Selected bill has {flagCount} flag(s) — review the audit panel.</div>
                        <div className="notif-time">Just now</div>
                      </div>
                    </div>
                  ) : null}
                  <div className="notif unread warn" style={{ animationDelay: "0.09s" }}>
                    <div className="ni-wrap">⚠️</div>
                    <div>
                      <div className="notif-text">
                        Total tracked spend: {fmtInr(totalSpend)} across {bills.length} bill(s).
                      </div>
                      <div className="notif-time">Summary</div>
                    </div>
                  </div>
                  <div className="notif unread success" style={{ animationDelay: "0.14s" }}>
                    <div className="ni-wrap">✅</div>
                    <div>
                      <div className="notif-text">API is proxied through /api — uploads can take a while; nginx timeout is extended.</div>
                      <div className="notif-time">System</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {loadingAnalysis ? (
              <div className="card">
                <div className="card-head">
                  <div className="card-title">📋 Parsed summary (selected bill)</div>
                </div>
                <div className="card-body">
                  <div style={{ color: "var(--text3)", fontSize: "0.85rem" }}>Loading parsed output…</div>
                </div>
              </div>
            ) : parsed ? (
              <div className="card">
                <div className="card-head">
                  <div className="card-title">📊 Parsed summary represented visually</div>
                </div>
                <div className="card-body">
                  <div className="parsed-kpis">
                    <div className="pk">
                      <div className="pk-label">Parsed Total</div>
                      <div className="pk-value">{fmtInr(parsedTotal)}</div>
                    </div>
                    <div className="pk">
                      <div className="pk-label">Line Items</div>
                      <div className="pk-value">{parsedItems.length}</div>
                    </div>
                    <div className="pk">
                      <div className="pk-label">Top Expense Category</div>
                      <div className="pk-value">{topExpenseCategory}</div>
                    </div>
                    <div className="pk">
                      <div className="pk-label">Detected Hospital</div>
                      <div className="pk-value">{parsed?.hospital || "—"}</div>
                    </div>
                  </div>

                  <div className="parsed-note">
                    This parsed section is now represented in the charts above: <strong>Expenses</strong> shows parsed category spend and <strong>Providers</strong> shows provider-wise spend.
                  </div>

                  <div className="parsed-mini-table-wrap">
                    <table className="parsed-mini-table">
                      <thead>
                        <tr>
                          <th>Top Parsed Line Item</th>
                          <th>Qty</th>
                          <th>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topParsedItems.length ? (
                          topParsedItems.map((i, idx) => (
                            <tr key={`${i.description}-${idx}`}>
                              <td title={i.description}>{i.description || "—"}</td>
                              <td>{Number(i.quantity ?? 1) || 1}</td>
                              <td>{fmtInr(i.computed_total)}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={3}>No parsed line items found.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
              </div>
            </div>
            ) : null}
          </div>
        </div>

        {showUploadPanel ? (
          <div className="upload-drawer" role="dialog" aria-label="Upload bill drawer">
            <div className="drawer-overlay" onClick={() => setShowUploadPanel(false)} />
            <div className="drawer-card">
              <div className="drawer-head">
                <div>
                  <div className="card-eyebrow">Upload</div>
                  <div className="card-title" style={{ marginBottom: 4 }}>Add a hospital bill</div>
                  <div className="drawer-sub">Drop a PDF/image or pick a file. We will OCR, parse, and flag issues.</div>
                </div>
                <button type="button" className="icon-btn" onClick={() => setShowUploadPanel(false)} aria-label="Close upload drawer">
                  ×
                </button>
              </div>
              <div
                className={`upload-zone ${uploadOver ? "over" : ""}`}
                role="button"
                tabIndex={0}
                onClick={() => fileRef.current?.click()}
                onKeyDown={(e) => e.key === "Enter" && fileRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setUploadOver(true);
                }}
                onDragLeave={() => setUploadOver(false)}
                onDrop={onDrop}
              >
                <div className="upload-icon-wrap">📤</div>
                <div className="upload-title">Upload a Hospital Bill to Audit</div>
                <div className="upload-sub">Drag &amp; drop here or click. Large files may take a few minutes (OCR + AI).</div>
                <div className="upload-fmts">
                  <span className="fmt">PDF</span>
                  <span className="fmt">JPEG</span>
                  <span className="fmt">PNG</span>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ margin: "0 auto" }}
                  disabled={busy}
                  onClick={(e) => {
                    e.stopPropagation();
                    fileRef.current?.click();
                  }}
                >
                  📂 Choose File
                </button>
              </div>
              <div className="drawer-foot">
                <div className="chip muted">Files stay local to this session</div>
                <button type="button" className="btn-outline" onClick={() => setShowUploadPanel(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <footer>
          CheckMyBill.AI · AI-powered medical bill review · <a href="#">Privacy</a> · <a href="#">Terms</a>
        </footer>
      </div>

      {debugOpen ? (
        <div className="debug-panel" role="dialog" aria-label="Frontend debug logs">
          <div className="debug-header">
            <div className="debug-title">Frontend Logs</div>
            <div className="debug-actions">
              <button type="button" className="debug-btn" onClick={() => setDebugLogs([])}>
                Clear
              </button>
              <button type="button" className="debug-btn" onClick={() => setDebugOpen(false)}>
                Close
              </button>
            </div>
          </div>

          <div className="debug-toolbar">
            <input
              className="debug-search"
              value={debugSearch}
              onChange={(e) => setDebugSearch(e.target.value)}
              placeholder="Filter logs (message or meta)…"
            />
          </div>

          <div className="debug-list">
            {debugEntries.length ? (
              debugEntries.map((e, idx) => {
                const time = e?.ts ? new Date(e.ts).toLocaleTimeString("en-IN") : "";
                let metaPreview = "";
                try {
                  metaPreview = e?.meta ? JSON.stringify(e.meta) : "";
                } catch {
                  metaPreview = "";
                }
                if (metaPreview.length > 220) metaPreview = metaPreview.slice(0, 220) + "…";

                return (
                  <div key={idx} className={`debug-entry debug-${e?.level || "info"}`}>
                    <div className="debug-entry-top">
                      <span className="debug-level">{String(e?.level || "info").toUpperCase()}</span>
                      <span className="debug-time">{time}</span>
                    </div>
                    <div className="debug-msg">{e?.message || ""}</div>
                    {metaPreview ? <pre className="debug-meta">{metaPreview}</pre> : null}
                  </div>
                );
              })
            ) : (
              <div className="debug-empty">No logs yet. Actions like upload and audit will appear here.</div>
            )}
          </div>
        </div>
      ) : null}

      <div className={`toast ${toast.show ? "show" : ""}`} role="status" aria-live="polite">
        ✅ <span>{toast.msg}</span>
      </div>
    </div>
  );
}
