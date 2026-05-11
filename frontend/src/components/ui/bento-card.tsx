"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckIcon, ChevronsUpDownIcon, LogOut, UserRound } from "lucide-react";
import {
  Add01Icon,
  BarChartIcon,
  CircleArrowUpRight02Icon,
  DashboardSquare01Icon,
  DatabaseIcon,
  Folder02Icon,
  InformationCircleIcon,
  LeftToRightListDashIcon,
  Mail01Icon,
  Message01Icon,
  Search01Icon,
  Tick01Icon,
  Upload01Icon,
  UserIcon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";

import { Button } from "@/components/ui/button";
import FileUpload05 from "@/components/ui/file-upload-1";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  WorkspaceContent,
  WorkspaceTrigger,
  Workspaces,
  type Workspace,
} from "@/components/ui/workspaces";
import { cn } from "@/lib/utils";

type BillItem = {
  id: string | number;
  patient_profile_name?: string;
  hospital_name?: string;
  doctor_name?: string;
  total_amount?: number | string;
  created_at?: string;
  date?: string;
  items?: Array<unknown>;
};

type FraudFlag = {
  rule?: string;
  detail?: string;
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

type Profile = {
  id: string | number;
  name?: string;
  relation?: string;
  insurance_id?: string;
  is_active?: boolean;
};

type FamilySummaryRow = {
  profileId: string | number;
  name: string;
  relation: string;
  billCount: number;
  totalSpend: number;
  surgerySpend: number;
};

type ProfileBillRecord = {
  profileId: string | number;
  name: string;
  relation: string;
  insuranceId?: string;
  isActive?: boolean;
  billCount: number;
  totalSpend: number;
  surgerySpend: number;
  lastUploadedAt?: string | null;
  bills: BillItem[];
};

type DisputeSelection = {
  title: string;
  detail: string;
  source?: string;
  severity?: number;
  amount?: number;
  rationale?: string;
  severityLabel?: string;
};

type DownloadDisputeOptions = {
  selectedIssues?: DisputeSelection[];
};

interface BentoCardProps {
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
    date?: string;
    patient_name?: string;
    patient_age?: number | string;
    patient_gender?: string;
    insurance_id?: string;
    diagnosis?: string;
    bill_number?: string;
    claim_number?: string;
    room_type?: string;
    payment_mode?: string;
  } | null;
  parsedTotal: number;
  topParsedItems: ParsedItem[];
  categoryData: CategoryDatum[];
  doctorsForChart: DoctorDatum[];
  timelineItems: TimelineItem[];
  profiles: Profile[];
  activeProfile: Profile | null;
  profilesLoading: boolean;
  profileName: string;
  profileRelation: string;
  profileInsuranceId: string;
  onProfileNameChange: (value: string) => void;
  onProfileRelationChange: (value: string) => void;
  onProfileInsuranceIdChange: (value: string) => void;
  onCreateProfile: (event: React.FormEvent<HTMLFormElement>) => void;
  onSwitchProfile: (profileId: string | number) => void;
  onRefreshProfiles: () => void;
  familyInsightsLoading: boolean;
  familySummary: FamilySummaryRow[];
  profileBillRecords: ProfileBillRecord[];
  familyTotals: {
    totalSpend: number;
    surgerySpend: number;
    billCount: number;
  };
  analysisScope: string;
  onAnalysisScopeChange: (value: string) => void;
  loadingBills: boolean;
  loadingAnalysis: boolean;
  loadingAnalytics: boolean;
  busy: boolean;
  onUpload: (file: File) => void;
  onRefreshBills: () => void;
  onRefreshRecords: () => void;
  onRefreshAnalytics: () => void;
  onOpenRecordBill: (profileId: string | number, billId: string | number) => void;
  onDownloadDispute: (options?: DownloadDisputeOptions) => void;
  onLogout: () => void;
}

type DisputeSelectionStore = Record<string, string[]>;
type DisputeActiveStore = Record<string, string | null>;
type DisputeCandidateStore = Record<string, DisputeSelection[]>;
type DashboardDropdownOption = Workspace & {
  subtitle?: string;
  initials?: string;
  accentClassName?: string;
};

const DISPUTE_WORKSPACE_STORAGE_KEY = "checkmybill_dispute_workspace_v1";

function readDisputeWorkspaceState() {
  if (typeof window === "undefined") {
    return {
      selections: {} as DisputeSelectionStore,
      activeIssues: {} as DisputeActiveStore,
      candidates: {} as DisputeCandidateStore,
    };
  }

  try {
    const raw = window.localStorage.getItem(DISPUTE_WORKSPACE_STORAGE_KEY);
    if (!raw) {
      return {
        selections: {} as DisputeSelectionStore,
        activeIssues: {} as DisputeActiveStore,
        candidates: {} as DisputeCandidateStore,
      };
    }

    const parsed = JSON.parse(raw);
    return {
      selections: parsed?.selections && typeof parsed.selections === "object" ? parsed.selections : {},
      activeIssues: parsed?.activeIssues && typeof parsed.activeIssues === "object" ? parsed.activeIssues : {},
      candidates: parsed?.candidates && typeof parsed.candidates === "object" ? parsed.candidates : {},
    };
  } catch {
    return {
      selections: {} as DisputeSelectionStore,
      activeIssues: {} as DisputeActiveStore,
      candidates: {} as DisputeCandidateStore,
    };
  }
}

interface TabConfig {
  id: string;
  label: string;
  icon: any;
  badge?: string;
  header: string;
  description: string;
}

const TABS: TabConfig[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: DashboardSquare01Icon,
    header: "Operational Dashboard",
    description: "Monitor billing totals, recent records, provider trends, and profile activity in one view.",
  },
  {
    id: "profiles",
    label: "Profiles",
    icon: UserGroupIcon,
    header: "Manage Profiles",
    description: "Create family profiles and switch the dashboard between each person's bills.",
    badge: "NEW",
  },
  {
    id: "upload",
    label: "Upload",
    icon: Upload01Icon,
    header: "Upload Your Bill",
    description: "Drop a new bill into the audit flow and review the current file.",
  },
  {
    id: "findings",
    label: "Findings",
    icon: Search01Icon,
    header: "Review Findings",
    description: "Read AI findings in plain language before escalating charges.",
    badge: "AI",
  },
  {
    id: "disputes",
    label: "Disputes",
    icon: Message01Icon,
    header: "Pick Your Disputes",
    description: "Select the strongest lines and export a dispute-ready packet.",
    badge: "PDF",
  },
  {
    id: "records",
    label: "Records",
    icon: Folder02Icon,
    header: "Bill Records",
    description: "Browse uploaded bills, provider history, and recent activity.",
  },
];

function fmtInr(n: number | string | null | undefined) {
  if (n == null || Number.isNaN(Number(n))) return "-";
  return `Rs ${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Number(n))}`;
}

function formatDate(value?: string) {
  if (!value) return "No date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No date";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function toNumber(value: number | string | null | undefined) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function getBillTimeValue(bill?: BillItem | null) {
  if (!bill) return 0;
  const value = new Date(bill.created_at || bill.date || 0).getTime();
  return Number.isFinite(value) ? value : 0;
}

function disputeIssueKey(issue: DisputeSelection) {
  return `${issue.title}::${issue.detail}`;
}

function extractAmount(text?: string) {
  if (!text) return 0;
  const match = text.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/g);
  if (!match?.length) return 0;
  const largest = match.map((value) => Number(value)).filter((value) => Number.isFinite(value)).sort((a, b) => b - a)[0];
  return largest || 0;
}

function getDisputeSeverity(issue: DisputeSelection) {
  const combined = `${issue.title} ${issue.detail}`.toLowerCase();
  let score = 40;
  if (combined.includes("high_price") || combined.includes("expensive") || combined.includes("overpriced")) score = 96;
  else if (combined.includes("duplicate")) score = 88;
  else if (combined.includes("fraud")) score = 84;
  else if (combined.includes("irrelevant") || combined.includes("not provided") || combined.includes("not received")) score = 80;
  else if (combined.includes("incorrect") || combined.includes("mismatch") || combined.includes("unsupported")) score = 72;
  return score + Math.min(extractAmount(combined) / 10000, 9);
}

function getSeverityLabel(score: number) {
  if (score >= 92) return "Critical";
  if (score >= 82) return "High";
  if (score >= 68) return "Medium";
  return "Review";
}

function buildDisputeRationale(issue: DisputeSelection) {
  const combined = `${issue.title} ${issue.detail}`.toLowerCase();
  if (combined.includes("high_price") || combined.includes("expensive") || combined.includes("overpriced")) {
    return "This dispute is ranked highly because the billed amount appears unusually high for the item or service and may indicate overcharging.";
  }
  if (combined.includes("duplicate")) {
    return "This dispute matters because duplicate billing can create an immediate overcharge for the same service, item, or treatment episode.";
  }
  if (combined.includes("irrelevant") || combined.includes("not provided") || combined.includes("not received")) {
    return "This dispute is important because the charge may not match the treatment actually received, which can make the bill inaccurate.";
  }
  if (combined.includes("incorrect") || combined.includes("unsupported") || combined.includes("mismatch")) {
    return "This dispute is relevant because the charge may not be properly supported by the bill details or may not align with the documented care.";
  }
  return "This dispute should be reviewed because the billed line appears questionable and may need clarification, correction, or supporting documentation.";
}

function formatCompactNumber(value: number | string | null | undefined) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "-";
  return new Intl.NumberFormat("en-IN", {
    notation: "compact",
    maximumFractionDigits: numeric >= 100000 ? 1 : 0,
  }).format(numeric);
}

function toPercent(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function getAvatarLabel(name?: string, fallback = "MB") {
  const tokens = String(name || fallback)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  if (!tokens.length) return fallback;
  return tokens.map((token) => token.charAt(0).toUpperCase()).join("");
}

type DashboardTrendPoint = {
  label: string;
  amount: number;
  average: number;
};

function buildDashboardTrend(bills: BillItem[]) {
  const rows = [...bills]
    .sort((a, b) => getBillTimeValue(a) - getBillTimeValue(b))
    .slice(-7);

  let runningTotal = 0;

  return rows.map((bill, index): DashboardTrendPoint => {
    const amount = toNumber(bill.total_amount);
    runningTotal += amount;
    const rawDate = bill.date || bill.created_at;
    const date = rawDate ? new Date(rawDate) : null;
    const label = date && !Number.isNaN(date.getTime())
      ? date.toLocaleDateString("en-IN", {
          day: rows.length <= 4 ? "numeric" : undefined,
          month: "short",
        })
      : `Bill ${index + 1}`;

    return {
      label,
      amount,
      average: runningTotal / (index + 1),
    };
  });
}

function buildPolyline(
  points: DashboardTrendPoint[],
  key: keyof Pick<DashboardTrendPoint, "amount" | "average">,
  width: number,
  height: number,
  paddingX = 14,
  paddingY = 18
) {
  if (!points.length) return "";
  const values = points.map((point) => point[key]);
  const max = Math.max(...values, 1);
  const stepX = points.length > 1 ? (width - paddingX * 2) / (points.length - 1) : 0;

  return points
    .map((point, index) => {
      const x = paddingX + stepX * index;
      const y = height - paddingY - ((point[key] || 0) / max) * (height - paddingY * 2);
      return `${x},${y}`;
    })
    .join(" ");
}

function buildDonutGradient(data: CategoryDatum[]) {
  const rows = data.filter((item) => item.pct > 0).slice(0, 5);
  if (!rows.length) {
    return "conic-gradient(rgba(148,163,184,0.22) 0deg, rgba(148,163,184,0.08) 360deg)";
  }

  let current = 0;
  const segments = rows.map((item) => {
    const start = current;
    current += item.pct;
    return `${item.c} ${start}% ${Math.min(current, 100)}%`;
  });

  if (current < 100) {
    segments.push(`rgba(148,163,184,0.12) ${current}% 100%`);
  }

  return `conic-gradient(${segments.join(", ")})`;
}

function aggregateDoctorsFromBills(bills: BillItem[]) {
  const map = new Map<string, { sum: number; count: number }>();

  for (const bill of bills) {
    const doctor = String(bill.doctor_name || "Unknown");
    const next = map.get(doctor) || { sum: 0, count: 0 };
    next.sum += toNumber(bill.total_amount);
    next.count += 1;
    map.set(doctor, next);
  }

  return [...map.entries()]
    .map(([doctor, stats]) => ({
      doctor,
      avg_cost: stats.count ? stats.sum / stats.count : 0,
    }))
    .sort((a, b) => b.avg_cost - a.avg_cost)
    .slice(0, 6);
}

function aggregateCategoriesFromBills(bills: BillItem[]) {
  const categories = [
    { key: "Surgery", color: "#6f7cff", keywords: ["surgery", "operation", "procedure", "anesthesia", "implant", "surgeon"] },
    { key: "Medicines", color: "#3ae3c9", keywords: ["medicine", "tablet", "capsule", "drug", "injection", "syrup"] },
    { key: "Lab Tests", color: "#f5b74f", keywords: ["mri", "ct", "x-ray", "xray", "ultrasound", "ecg", "echo", "blood", "lab", "test"] },
    { key: "Consultation", color: "#fb7185", keywords: ["consult", "doctor", "physician", "visit", "review"] },
    { key: "Room Charges", color: "#4ade80", keywords: ["room", "bed", "icu", "ward", "nursing", "stay"] },
  ];

  const totals = new Map<string, number>();

  for (const bill of bills) {
    const items = Array.isArray(bill.items) ? bill.items : [];

    for (const rawItem of items) {
      const item = rawItem as {
        description?: string;
        quantity?: number | string;
        unit_price?: number | string;
        total_price?: number | string;
      };

      const description = String(item.description || "").toLowerCase();
      const quantity = toNumber(item.quantity ?? 1) || 1;
      const unitPrice = toNumber(item.unit_price ?? 0);
      const totalPrice = item.total_price != null ? toNumber(item.total_price) : quantity * unitPrice;
      if (!description || totalPrice <= 0) continue;

      const matched = categories.find((category) => category.keywords.some((keyword) => description.includes(keyword)));
      const bucket = matched?.key || "Other";
      totals.set(bucket, (totals.get(bucket) || 0) + totalPrice);
    }
  }

  const grandTotal = [...totals.values()].reduce((sum, value) => sum + value, 0);
  if (!grandTotal) return [];

  return [...totals.entries()]
    .map(([name, amount]) => {
      const matched = categories.find((category) => category.key === name);
      return {
        n: name,
        v: Math.round(amount / 1000),
        pct: Math.round((amount / grandTotal) * 100),
        c: matched?.color || "#94a3b8",
      };
    })
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 6);
}

export default function BentoCard(props: BentoCardProps) {
  const persistedDisputeState = readDisputeWorkspaceState();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const profileMenuTimeoutRef = useRef<number | null>(null);
  const [activeTab, setActiveTab] = useState(TABS[0]);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [dashboardScope, setDashboardScope] = useState<"profile" | "family">("profile");
  const [disputeSelectionsByScope, setDisputeSelectionsByScope] = useState<DisputeSelectionStore>(persistedDisputeState.selections);
  const [disputeActiveIssueByScope, setDisputeActiveIssueByScope] = useState<DisputeActiveStore>(persistedDisputeState.activeIssues);
  const [disputeCandidatesByScope, setDisputeCandidatesByScope] = useState<DisputeCandidateStore>(persistedDisputeState.candidates);

  const totalSpend = useMemo(
    () => props.bills.reduce((sum, bill) => sum + toNumber(bill.total_amount), 0),
    [props.bills]
  );
  const processedBills = useMemo(
    () => props.bills.filter((bill) => bill.total_amount != null).length,
    [props.bills]
  );
  const issueCount = props.fraudFlags?.length ?? 0;
  const topCategory = props.categoryData[0];
  const topDoctor = props.doctorsForChart[0];
  const recentBills = useMemo(
    () => [...props.bills].sort((a, b) => getBillTimeValue(b) - getBillTimeValue(a)).slice(0, 5),
    [props.bills]
  );
  const dashboardProfileOptions = useMemo<DashboardDropdownOption[]>(() => {
    const trackedMembers = Math.max(props.familySummary.length, props.profiles.length);

    return [
      {
        id: "__family__",
        name: "Whole family dashboard",
        subtitle: trackedMembers ? `${trackedMembers} tracked member${trackedMembers === 1 ? "" : "s"}` : "Combine every family bill",
        initials: "WF",
        accentClassName: "bg-[linear-gradient(135deg,#5f72ff,#3ae3c9)] text-slate-950",
      },
      ...props.profiles.map((profile) => ({
        id: String(profile.id),
        name: profile.name || "Unnamed",
        subtitle: profile.relation ? `Relation: ${profile.relation}` : "Family profile",
        initials: getAvatarLabel(profile.name || profile.relation || "P", "PF"),
        accentClassName: "bg-white/10 text-slate-100",
      })),
    ];
  }, [props.familySummary.length, props.profiles]);

  const content = useMemo(() => {
    switch (activeTab.id) {
      case "dashboard":
        return <DashboardHome {...props} dashboardScope={dashboardScope} />;
      case "profiles":
        return <ProfilesDashboard {...props} />;
      case "upload":
        return <UploadDashboard {...props} onUpload={props.onUpload} />;
      case "findings":
        return <FindingsDashboard {...props} />;
      case "disputes":
        return (
          <DisputesDashboard
            {...props}
            disputeSelectionsByScope={disputeSelectionsByScope}
            onDisputeSelectionsChange={setDisputeSelectionsByScope}
            disputeActiveIssueByScope={disputeActiveIssueByScope}
            onDisputeActiveIssueChange={setDisputeActiveIssueByScope}
            disputeCandidatesByScope={disputeCandidatesByScope}
            onDisputeCandidatesChange={setDisputeCandidatesByScope}
            onPickFile={() => inputRef.current?.click()}
          />
        );
      case "records":
        return <RecordsDashboard {...props} />;
      default:
        return null;
    }
  }, [
    activeTab.id,
    dashboardScope,
    disputeActiveIssueByScope,
    disputeCandidatesByScope,
    disputeSelectionsByScope,
    props,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        DISPUTE_WORKSPACE_STORAGE_KEY,
        JSON.stringify({
          selections: disputeSelectionsByScope,
          activeIssues: disputeActiveIssueByScope,
          candidates: disputeCandidatesByScope,
        })
      );
    } catch {
      // Ignore storage write failures so the workspace stays usable.
    }
  }, [disputeSelectionsByScope, disputeActiveIssueByScope, disputeCandidatesByScope]);

  useEffect(() => {
    return () => {
      if (profileMenuTimeoutRef.current != null && typeof window !== "undefined") {
        window.clearTimeout(profileMenuTimeoutRef.current);
      }
    };
  }, []);

  function openProfileMenu() {
    if (profileMenuTimeoutRef.current != null && typeof window !== "undefined") {
      window.clearTimeout(profileMenuTimeoutRef.current);
      profileMenuTimeoutRef.current = null;
    }
    setProfileMenuOpen(true);
  }

  function closeProfileMenuWithDelay() {
    if (typeof window === "undefined") {
      setProfileMenuOpen(false);
      return;
    }
    if (profileMenuTimeoutRef.current != null) {
      window.clearTimeout(profileMenuTimeoutRef.current);
    }
    profileMenuTimeoutRef.current = window.setTimeout(() => {
      setProfileMenuOpen(false);
      profileMenuTimeoutRef.current = null;
    }, 120);
  }

  return (
    <div className="dark w-full antialiased">
      <div className="relative w-full overflow-hidden rounded-[32px] border border-white/10 bg-[#0b1220] text-slate-100 shadow-[0_32px_120px_rgba(2,6,23,0.45)] backdrop-blur">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(95,114,255,0.22),transparent_28%),radial-gradient(circle_at_85%_15%,rgba(58,227,201,0.16),transparent_20%),radial-gradient(circle_at_50%_100%,rgba(95,114,255,0.12),transparent_28%)]" />
        <div className="relative z-10 border-b border-white/10 bg-[linear-gradient(135deg,rgba(17,25,42,0.94),rgba(17,25,42,0.86)_45%,rgba(11,18,32,0.96))] p-5 sm:p-7">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
            <div className="space-y-2">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5bc8b2]">Medical Billing Dashboard</h2>
              <p className="max-w-[780px] font-serif text-2xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
                Professional billing workspace for uploads, findings, disputes, and dashboard reporting.
              </p>
              <p className="text-sm text-slate-400">
                Signed in as {props.userName} • {props.userEmail}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:min-w-[320px]">
              <DashboardDropdown
                label="Dashboard / Profile View"
                title="Dashboard Views"
                value={dashboardScope === "family" ? "__family__" : props.activeProfile?.id != null ? String(props.activeProfile.id) : ""}
                options={dashboardProfileOptions}
                disabled={props.busy || props.profilesLoading}
                searchable={dashboardProfileOptions.length > 6}
                onChange={(nextId) => {
                  if (nextId === "__family__") {
                    setDashboardScope("family");
                    return;
                  }
                  setDashboardScope("profile");
                  if (nextId && nextId !== String(props.activeProfile?.id || "")) {
                    props.onSwitchProfile(nextId);
                  }
                }}
              />
              <div className="flex items-center justify-between gap-3">
                <div className="text-sm text-slate-400">
                  {dashboardScope === "family"
                    ? `Dashboard is showing the whole family. Other tabs still use ${props.activeProfile?.name ? `${props.activeProfile.name}${props.activeProfile.relation ? ` (${props.activeProfile.relation})` : ""}` : "the active profile"}.`
                    : props.activeProfile?.name
                      ? `${props.activeProfile.name}${props.activeProfile.relation ? ` (${props.activeProfile.relation})` : ""} stays active across every tab until you switch it.`
                      : "Choose a profile once and keep using it across the workspace."}
                </div>
                <Popover open={profileMenuOpen} onOpenChange={setProfileMenuOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="group relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/5 outline-none transition hover:bg-white/10"
                      onMouseEnter={openProfileMenu}
                      onMouseLeave={closeProfileMenuWithDelay}
                      onFocus={openProfileMenu}
                    >
                      <span className="pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 rounded-full border border-white/10 bg-[#10192b] px-3 py-1.5 text-xs font-semibold text-slate-200 opacity-0 shadow-[0_10px_24px_rgba(2,6,23,0.35)] transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:opacity-100">
                        {props.userName}
                      </span>
                      <Avatar className="h-9 w-9 border border-white/12 bg-[linear-gradient(135deg,#5f72ff,#3ae3c9)]">
                        <AvatarFallback className="bg-transparent text-sm font-semibold text-slate-950">
                          {getAvatarLabel(props.userName)}
                        </AvatarFallback>
                      </Avatar>
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    className="w-72 border-white/10 bg-[#10192b] p-0 text-slate-100"
                    align="end"
                    onMouseEnter={openProfileMenu}
                    onMouseLeave={closeProfileMenuWithDelay}
                  >
                    <PopoverHeader className="border-white/10 bg-[linear-gradient(135deg,rgba(95,114,255,0.18),rgba(58,227,201,0.10))]">
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-11 w-11 border border-white/12 bg-[linear-gradient(135deg,#5f72ff,#3ae3c9)]">
                          <AvatarFallback className="bg-transparent text-base font-semibold text-slate-950">
                            {getAvatarLabel(props.userName)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <PopoverTitle className="truncate text-white">{props.userName}</PopoverTitle>
                          <PopoverDescription className="truncate text-xs text-slate-300">
                            {props.userEmail}
                          </PopoverDescription>
                        </div>
                      </div>
                    </PopoverHeader>
                    <PopoverBody className="space-y-1 px-2 py-2">
                      <div className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-300">
                        <UserRound className="h-4 w-4 text-[#67f0da]" />
                        <span className="truncate">
                          {props.activeProfile?.name
                            ? `${props.activeProfile.name}${props.activeProfile.relation ? ` (${props.activeProfile.relation})` : ""}`
                            : "No active profile"}
                        </span>
                      </div>
                    </PopoverBody>
                    <div className="border-t border-white/10 p-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full justify-start rounded-xl border-white/10 bg-transparent text-slate-100 hover:bg-white/5 hover:text-white"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          props.onLogout();
                        }}
                      >
                        <LogOut className="mr-2 h-4 w-4" />
                        Sign Out
                      </Button>
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-6 p-4 sm:p-6 xl:grid-cols-[250px_minmax(0,1fr)]">
          {activeTab.id !== "dashboard" ? (
          <div className="col-span-full grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
            <MiniStat label="Tracked Bills" value={String(props.bills.length)} icon={Folder02Icon} />
            <MiniStat label="Processed Bills" value={String(processedBills)} icon={Tick01Icon} />
            <MiniStat label="Visible Spend" value={fmtInr(totalSpend)} icon={BarChartIcon} />
            <MiniStat label="Open Flags" value={String(issueCount)} icon={InformationCircleIcon} />
          </div>
          ) : null}
          <div className="hidden absolute left-8 top-14 h-full w-[96%] rounded-3xl border border-white/5 bg-white/5 opacity-70" />
          <div className="contents">
            <div className="hidden relative items-center border-b border-border/70 px-5 py-4 backdrop-blur-sm">
              <div className="flex gap-1.5">
                <div className="h-2 w-2 rounded-full bg-muted-foreground/20" />
                <div className="h-2 w-2 rounded-full bg-muted-foreground/20" />
                <div className="h-2 w-2 rounded-full bg-muted-foreground/20" />
              </div>
              <div className="absolute left-1/2 flex -translate-x-1/2 items-center gap-2">
                <span className="text-xs uppercase text-muted-foreground/50">Audit Workspace</span>
              </div>
            </div>

            <div className="contents">
              <div className="rounded-[28px] border border-white/10 bg-[rgba(15,22,39,0.9)] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                <LayoutGroup>
                  {TABS.map((tab) => {
                    const isActive = activeTab.id === tab.id;
                    const Icon = tab.icon;

                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab)}
                        className={cn(
                          "relative flex w-full cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm transition-all",
                          isActive
                            ? "text-white"
                            : "text-slate-400 hover:bg-white/5 hover:text-white"
                        )}
                      >
                        <div className={cn("relative z-20 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl", isActive ? "bg-[linear-gradient(135deg,#5f72ff,#3ae3c9)] text-slate-950" : "bg-white/5 text-slate-400")}>
                          <HugeiconsIcon icon={Icon} size={18} className="relative z-20 shrink-0" />
                        </div>
                        <span className="relative z-20 truncate font-semibold">{tab.label}</span>
                        {tab.badge ? (
                          <span
                            className={cn(
                              "relative z-20 ml-auto rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] transition-all",
                              isActive
                                ? "bg-white/10 text-[#67f0da]"
                                : "bg-white/5 text-slate-500"
                            )}
                          >
                            {tab.badge}
                          </span>
                        ) : null}

                        {isActive ? (
                          <motion.div
                            layoutId="background-indicator"
                            className="absolute inset-0 rounded-2xl border border-white/10 bg-[linear-gradient(90deg,rgba(95,114,255,0.24),rgba(58,227,201,0.12))] shadow-[0_10px_24px_rgba(95,114,255,0.16)]"
                            transition={{ type: "spring", bounce: 0.2, duration: 0.55 }}
                          />
                        ) : null}
                      </button>
                    );
                  })}
                </LayoutGroup>
              </div>

              <div className="relative min-h-0 rounded-[28px] border border-white/10 bg-[rgba(17,25,42,0.84)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                <header className="mb-5 flex flex-col gap-2 border-b border-white/10 pb-5">
                  <h3 className="line-clamp-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5bc8b2]">
                    {activeTab.header}
                  </h3>
                  <p className="line-clamp-2 text-sm leading-6 text-slate-400">
                    {activeTab.description}
                  </p>
                  <div className="pt-1 text-xs font-medium text-slate-500">
                    Current dashboard scope:{" "}
                    <span className="text-[#67f0da]">
                      {activeTab.id === "dashboard" && dashboardScope === "family"
                        ? "Whole family"
                        : props.activeProfile?.name
                        ? `${props.activeProfile.name}${props.activeProfile.relation ? ` (${props.activeProfile.relation})` : ""}`
                        : "No profile selected"}
                    </span>
                    . You can switch it from the top header dropdown.
                  </div>
                </header>

                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={activeTab.id}
                    initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
                    transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
                    className="min-h-0"
                  >
                    {content}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,image/png,image/jpeg"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) props.onUpload(file);
            event.target.value = "";
          }}
        />
      </div>
    </div>
  );
}

function DashboardHome({
  bills,
  selectedBillId,
  onSelectBill,
  selectedBill,
  fraudFlags,
  categoryData,
  doctorsForChart,
  profiles,
  activeProfile,
  familySummary,
  familyTotals,
  profileBillRecords,
  loadingBills,
  onRefreshBills,
  onRefreshAnalytics,
  onOpenRecordBill,
  dashboardScope,
}: Pick<
  BentoCardProps,
  | "bills"
  | "selectedBillId"
  | "onSelectBill"
  | "selectedBill"
  | "fraudFlags"
  | "categoryData"
  | "doctorsForChart"
  | "profiles"
  | "activeProfile"
  | "familySummary"
  | "familyTotals"
  | "profileBillRecords"
  | "loadingBills"
  | "onRefreshBills"
  | "onRefreshAnalytics"
  | "onOpenRecordBill"
> & {
  dashboardScope: "profile" | "family";
}) {
  const familyBills = useMemo(
    () =>
      profileBillRecords.flatMap((record) =>
        (record.bills || []).map((bill) => ({
          ...bill,
          patient_profile_name: record.name,
          __profileId: record.profileId,
          __profileLabel: `${record.name}${record.relation ? ` (${record.relation})` : ""}`,
        }))
      ),
    [profileBillRecords]
  );
  const scopedBills = dashboardScope === "family" ? familyBills : bills;
  const totalSpend = useMemo(
    () =>
      dashboardScope === "family"
        ? familyTotals.totalSpend || scopedBills.reduce((sum, bill) => sum + toNumber(bill.total_amount), 0)
        : scopedBills.reduce((sum, bill) => sum + toNumber(bill.total_amount), 0),
    [dashboardScope, familyTotals.totalSpend, scopedBills]
  );
  const processedBills = useMemo(
    () => scopedBills.filter((bill) => bill.total_amount != null).length,
    [scopedBills]
  );
  const issueCount = dashboardScope === "family" ? familySummary.filter((row) => row.billCount > 0).length : fraudFlags?.length ?? 0;
  const recentBills = useMemo(
    () => [...scopedBills].sort((a, b) => getBillTimeValue(b) - getBillTimeValue(a)).slice(0, 5),
    [scopedBills]
  );
  const trendPoints = useMemo(() => buildDashboardTrend(scopedBills), [scopedBills]);
  const scopedCategoryData = useMemo(
    () => (dashboardScope === "family" ? aggregateCategoriesFromBills(familyBills) : categoryData),
    [dashboardScope, familyBills, categoryData]
  );
  const topCategory = scopedCategoryData[0];
  const providers = useMemo(
    () => (dashboardScope === "family" ? aggregateDoctorsFromBills(familyBills) : doctorsForChart.slice(0, 5)),
    [dashboardScope, familyBills, doctorsForChart]
  );
  const familyRows = familySummary.length ? familySummary.slice(0, 4) : [];
  const trackedProfiles = profiles.length;
  const selectedAmount = toNumber(selectedBill?.total_amount);
  const processedRatio = toPercent(scopedBills.length ? (processedBills / scopedBills.length) * 100 : 0);
  const selectedRatio = toPercent(totalSpend ? (selectedAmount / totalSpend) * 100 : 0);
  const profileCoverage = toPercent(
    trackedProfiles ? (familySummary.filter((row) => row.billCount > 0).length / trackedProfiles) * 100 : 0
  );
  const riskLevel = toPercent(Math.min(issueCount * 18, 100));
  const amountPolyline = buildPolyline(trendPoints, "amount", 680, 260);
  const averagePolyline = buildPolyline(trendPoints, "average", 680, 260);
  const trendMax = Math.max(1, ...trendPoints.flatMap((point) => [point.amount, point.average]));
  const providerMax = Math.max(1, ...providers.map((provider) => provider.avg_cost));
  const familyMax = Math.max(1, ...familyRows.map((row) => row.totalSpend));

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
        <DashboardMetricCard
          label="Bills Reviewed"
          value={formatCompactNumber(processedBills)}
          sublabel={`${scopedBills.length} uploaded records`}
          progress={processedRatio}
          icon={Folder02Icon}
        />
        <DashboardMetricCard
          label="Revenue Generated"
          value={fmtInr(totalSpend)}
          sublabel={selectedBill ? `Selected bill share ${selectedRatio}%` : "Total visible spend"}
          progress={selectedRatio}
          icon={BarChartIcon}
        />
        <DashboardMetricCard
          label="Active Profiles"
          value={formatCompactNumber(trackedProfiles)}
          sublabel={
            dashboardScope === "family"
              ? "Viewing the whole family dashboard"
              : activeProfile?.name
                ? `Viewing ${activeProfile.name}`
                : "No active profile"
          }
          progress={profileCoverage}
          icon={UserGroupIcon}
        />
        <DashboardMetricCard
          label={dashboardScope === "family" ? "Profiles With Bills" : "Open Flags"}
          value={formatCompactNumber(issueCount)}
          sublabel={
            dashboardScope === "family"
              ? `${familySummary.filter((row) => row.billCount > 0).length} family members have bill history`
              : selectedBill
                ? `Bill #${selectedBill.id} in focus`
                : "Select a bill to inspect"
          }
          progress={riskLevel}
          icon={InformationCircleIcon}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_360px]">
        <section className="rounded-[28px] border border-white/10 bg-[#111a2b] p-5 shadow-[0_18px_40px_rgba(2,6,23,0.28)]">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-slate-200">Revenue Generated</div>
              <div className="mt-1 text-4xl font-semibold tracking-tight text-[#3ae3c9]">{fmtInr(totalSpend)}</div>
              <div className="mt-2 text-sm text-slate-400">
                Last {trendPoints.length || 0} recorded bills in the {dashboardScope === "family" ? "whole family" : "current"} view.
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRefreshBills}
                className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                Refresh Bills
              </button>
              <button
                type="button"
                onClick={onRefreshAnalytics}
                className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                Refresh Analytics
              </button>
            </div>
          </div>

          {trendPoints.length ? (
            <>
              <div className="relative overflow-hidden rounded-[24px] border border-white/6 bg-[#0d1524] p-4">
                <div className="absolute inset-x-0 top-0 h-full bg-[linear-gradient(180deg,rgba(95,114,255,0.06),rgba(17,26,43,0))]" />
                <svg viewBox="0 0 680 260" className="relative z-10 h-[280px] w-full">
                  {[0.2, 0.4, 0.6, 0.8].map((ratio) => (
                    <line
                      key={ratio}
                      x1="14"
                      x2="666"
                      y1={260 - 18 - ratio * (260 - 36)}
                      y2={260 - 18 - ratio * (260 - 36)}
                      stroke="rgba(148,163,184,0.12)"
                      strokeDasharray="4 8"
                    />
                  ))}
                  <polyline
                    fill="none"
                    stroke="#3ae3c9"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={amountPolyline}
                  />
                  <polyline
                    fill="none"
                    stroke="#6f7cff"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={averagePolyline}
                  />
                  {trendPoints.map((point, index) => {
                    const x = trendPoints.length > 1 ? 14 + ((680 - 28) / (trendPoints.length - 1)) * index : 340;
                    const amountY = 260 - 18 - (point.amount / trendMax) * (260 - 36);
                    const averageY = 260 - 18 - (point.average / trendMax) * (260 - 36);

                    return (
                      <g key={`${point.label}-${index}`}>
                        <circle cx={x} cy={amountY} r="5" fill="#111a2b" stroke="#3ae3c9" strokeWidth="3" />
                        <circle cx={x} cy={averageY} r="5" fill="#111a2b" stroke="#6f7cff" strokeWidth="3" />
                        <text x={x} y="250" textAnchor="middle" fill="#64748b" fontSize="12">
                          {point.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-5 text-sm text-slate-400">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3ae3c9]" />
                  Bill amount
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#6f7cff]" />
                  Running average
                </div>
                <div className="ml-auto text-right">
                  <div className="text-xs uppercase tracking-[0.2em] text-slate-500">
                    {dashboardScope === "family" ? "Dashboard scope" : "Current profile"}
                  </div>
                  <div className="text-base font-semibold text-white">
                    {dashboardScope === "family" ? "Whole family" : activeProfile?.name || "All uploaded bills"}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-[24px] border border-dashed border-white/10 bg-[#0d1524] p-10 text-center text-sm text-slate-400">
              Upload bills to populate the dashboard chart and transaction panels.
            </div>
          )}
        </section>

        <section className="rounded-[28px] border border-white/10 bg-[#111a2b] p-5 shadow-[0_18px_40px_rgba(2,6,23,0.28)]">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-slate-200">Recent Transactions</div>
              <div className="mt-1 text-sm text-slate-400">Tap a row to open that bill in the rest of the workspace.</div>
            </div>
            <HugeiconsIcon icon={DatabaseIcon} size={16} className="text-[#67f0da]" />
          </div>

          <div className="space-y-2">
            {loadingBills ? (
              <div className="rounded-2xl border border-white/8 bg-white/5 px-4 py-5 text-sm text-slate-400">
                Loading transactions...
              </div>
            ) : recentBills.length ? (
              recentBills.map((bill) => {
                const isSelected = String(bill.id) === selectedBillId;
                const amount = toNumber(bill.total_amount);
                const status = amount > 0 ? (dashboardScope !== "family" && isSelected && issueCount > 0 ? "Flagged" : "Reviewed") : "Pending";
                const statusClass =
                  status === "Flagged"
                    ? "bg-[#182235] text-[#fca5a5]"
                    : status === "Reviewed"
                      ? "bg-[#152635] text-[#67f0da]"
                      : "bg-[#1d2231] text-[#cbd5e1]";

                return (
                  <button
                    key={String(bill.id)}
                    type="button"
                    onClick={() => {
                      const familyBill = bill as BillItem & { __profileId?: string | number };
                      if (dashboardScope === "family" && familyBill.__profileId != null) {
                        onOpenRecordBill(familyBill.__profileId, bill.id);
                        return;
                      }
                      onSelectBill(String(bill.id));
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-[22px] border px-4 py-3 text-left transition",
                      isSelected
                        ? "border-[#6f7cff]/60 bg-[#182235] shadow-[0_0_0_1px_rgba(111,124,255,0.24)]"
                        : "border-white/8 bg-white/5 hover:bg-white/10"
                    )}
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0d1524] text-sm font-semibold text-[#67f0da]">
                      #{bill.id}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-white">
                        {bill.hospital_name || "Unnamed hospital"}
                      </div>
                      <div className="truncate text-xs text-slate-400">
                        {(bill as BillItem & { __profileLabel?: string }).__profileLabel
                          ? `${(bill as BillItem & { __profileLabel?: string }).__profileLabel} • `
                          : ""}
                        {bill.doctor_name || "Doctor pending"} • {formatDate(bill.date || bill.created_at)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-white">{fmtInr(bill.total_amount)}</div>
                      <span className={cn("mt-1 inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em]", statusClass)}>
                        {status}
                      </span>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 bg-white/5 px-4 py-5 text-sm text-slate-400">
                No bills in this view yet.
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(250px,0.9fr)_minmax(320px,1fr)_minmax(260px,0.9fr)]">
        <section className="rounded-[28px] border border-white/10 bg-[#111a2b] p-5 shadow-[0_18px_40px_rgba(2,6,23,0.28)]">
          <div className="text-sm font-semibold text-slate-200">Campaign Mix</div>
          <div className="mt-1 text-sm text-slate-400">
            {dashboardScope === "family"
              ? "Expense categories aggregated across all uploaded family bills."
              : "Expense categories from the selected bill and analytics rollup."}
          </div>

          <div className="mt-5 flex flex-col items-center">
            <div
              className="relative h-40 w-40 rounded-full"
              style={{ background: buildDonutGradient(scopedCategoryData) }}
            >
              <div className="absolute inset-[18px] rounded-full bg-[#111a2b]" />
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Top category</div>
                <div className="mt-2 text-lg font-semibold text-white">{topCategory?.n || "No data"}</div>
                <div className="text-sm text-[#67f0da]">{topCategory ? `${topCategory.pct}% of mix` : "Upload bills"}</div>
              </div>
            </div>

            <div className="mt-5 w-full space-y-3">
              {scopedCategoryData.slice(0, 4).map((item) => (
                <div key={item.n} className="flex items-center gap-3">
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: item.c }} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-slate-200">{item.n}</div>
                  </div>
                  <div className="text-sm font-semibold text-white">{item.pct}%</div>
                </div>
              ))}
              {!scopedCategoryData.length ? (
                <div className="rounded-2xl border border-dashed border-white/10 px-4 py-5 text-sm text-slate-400">
                  Expense categories will appear after bill parsing completes.
                </div>
              ) : null}
            </div>
          </div>
        </section>

        <section className="rounded-[28px] border border-white/10 bg-[#111a2b] p-5 shadow-[0_18px_40px_rgba(2,6,23,0.28)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-slate-200">Sales Quantity</div>
              <div className="mt-1 text-sm text-slate-400">
                Top providers by average charge in the {dashboardScope === "family" ? "family" : "current"} bill set.
              </div>
            </div>
            <HugeiconsIcon icon={BarChartIcon} size={16} className="text-[#6f7cff]" />
          </div>

          <div className="mt-6 flex h-[270px] items-end gap-3">
            {providers.length ? (
              providers.map((provider, index) => {
                const height = `${Math.max(18, (provider.avg_cost / providerMax) * 100)}%`;
                const gradient = [
                  "from-[#67f0da] to-[#4ec5da]",
                  "from-[#6f7cff] to-[#8b94ff]",
                  "from-[#f5b74f] to-[#ff8b6a]",
                  "from-[#4ade80] to-[#22c55e]",
                  "from-[#f472b6] to-[#fb7185]",
                ][index % 5];

                return (
                  <div key={provider.doctor} className="flex flex-1 flex-col items-center justify-end gap-3">
                    <div className="text-center text-xs font-semibold text-slate-400">{formatCompactNumber(provider.avg_cost)}</div>
                    <div className="relative flex h-full w-full items-end rounded-t-[22px] bg-[#0d1524] px-2 pb-2">
                      <div className={cn("w-full rounded-t-[18px] bg-gradient-to-t", gradient)} style={{ height }} />
                    </div>
                    <div className="w-full truncate text-center text-xs font-medium text-slate-300">
                      {provider.doctor || "Unknown"}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-[24px] border border-dashed border-white/10 bg-[#0d1524] text-sm text-slate-400">
                Provider analytics will appear here after bills are processed.
              </div>
            )}
          </div>
        </section>

        <section className="rounded-[28px] border border-white/10 bg-[#111a2b] p-5 shadow-[0_18px_40px_rgba(2,6,23,0.28)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-slate-200">Household Overview</div>
              <div className="mt-1 text-sm text-slate-400">Family-wide spend distribution and current workspace focus.</div>
            </div>
            <HugeiconsIcon icon={UserGroupIcon} size={16} className="text-[#67f0da]" />
          </div>

          <div className="mt-5 space-y-4">
            <div className="rounded-[22px] border border-white/8 bg-[#0d1524] p-4">
              <div className="grid grid-cols-2 gap-3">
                <MiniField label="Tracked Spend" value={fmtInr(familyTotals.totalSpend || totalSpend)} />
                <MiniField label="Bills Logged" value={String(familyTotals.billCount || bills.length)} />
                <MiniField label="Surgery Spend" value={fmtInr(familyTotals.surgerySpend)} />
                <MiniField label="Current View" value={activeProfile?.name || "All profiles"} />
              </div>
            </div>

            <div className="space-y-3">
              {familyRows.length ? (
                familyRows.map((row) => (
                  <div key={String(row.profileId)} className="rounded-[22px] border border-white/8 bg-white/5 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-white">
                          {row.name} {row.relation ? `(${row.relation})` : ""}
                        </div>
                        <div className="mt-1 text-xs text-slate-400">{row.billCount} bill(s) • {fmtInr(row.totalSpend)}</div>
                      </div>
                      <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#67f0da]">
                        {toPercent((row.totalSpend / familyMax) * 100)}%
                      </div>
                    </div>
                    <div className="mt-3 h-2 rounded-full bg-[#0d1524]">
                      <div
                        className="h-2 rounded-full bg-[linear-gradient(90deg,#3ae3c9,#6f7cff)]"
                        style={{ width: `${toPercent((row.totalSpend / familyMax) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-[22px] border border-dashed border-white/10 bg-white/5 px-4 py-5 text-sm text-slate-400">
                  Create a profile or upload more bills to unlock the household summary.
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function UploadDashboard({
  selectedBill,
  parsed,
  parsedTotal,
  busy,
  activeProfile,
  onUpload,
}: Pick<
  BentoCardProps,
  "selectedBill" | "parsed" | "parsedTotal" | "busy" | "activeProfile" | "onUpload"
> & {
  onUpload: (file: File) => void;
}) {
  const detailRows = [
    { label: "Profile", value: activeProfile?.name || "-" },
    { label: "Relation", value: activeProfile?.relation || "Self" },
    { label: "Patient", value: parsed?.patient_name || activeProfile?.name || "-" },
    { label: "Hospital", value: selectedBill?.hospital_name || parsed?.hospital || "-" },
    { label: "Doctor", value: selectedBill?.doctor_name || parsed?.doctor || "-" },
    { label: "Bill Date", value: formatDate(parsed?.date || selectedBill?.date || selectedBill?.created_at) },
    { label: "Bill Number", value: parsed?.bill_number || "-" },
    { label: "Claim Number", value: parsed?.claim_number || "-" },
    { label: "Insurance ID", value: parsed?.insurance_id || activeProfile?.insurance_id || "-" },
    { label: "Diagnosis", value: parsed?.diagnosis || "-" },
    { label: "Room Type", value: parsed?.room_type || "-" },
    { label: "Payment", value: parsed?.payment_mode || "-" },
    { label: "Age / Gender", value: parsed?.patient_age || parsed?.patient_gender ? `${parsed?.patient_age || "-"} / ${parsed?.patient_gender || "-"}` : "-" },
    { label: "Line Items", value: String(parsed?.items?.length || 0) },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pe-1">
      <div className="rounded-xl border border-border/40 bg-gradient-to-br from-background to-muted/20 p-3.5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-medium text-muted-foreground">Bill Intake</span>
            <span className="text-xl font-medium tracking-tight text-foreground">Upload & Audit</span>
            <span className="text-[9px] text-muted-foreground">
              Upload a bill for the active profile and review the extracted details below.
            </span>
          </div>
          <HugeiconsIcon icon={CircleArrowUpRight02Icon} size={12} className="text-primary" />
        </div>
        <FileUpload05
          busy={busy}
          activeProfileName={activeProfile?.name}
          activeRelation={activeProfile?.relation}
          onUpload={onUpload}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <MiniStat
          label="Active Profile"
          value={activeProfile?.name ? `${activeProfile.name}${activeProfile?.relation ? ` (${activeProfile.relation})` : ""}` : "No profile"}
          icon={UserIcon}
        />
        <MiniStat
          label="Current Hospital"
          value={selectedBill?.hospital_name || parsed?.hospital || "No bill"}
          icon={DatabaseIcon}
        />
        <MiniStat label="Current Total" value={fmtInr(parsedTotal || selectedBill?.total_amount || 0)} icon={BarChartIcon} />
      </div>

      <div className="rounded-xl border border-border/40 bg-background/60 p-3">
        <div className="mb-2 flex items-center justify-between">
          <div>
            <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
              Uploaded Bill Details
            </div>
            <div className="text-[11px] text-muted-foreground">
              Review the extracted bill data for the currently active profile before uploading the next document.
            </div>
          </div>
          <span className="rounded-full border border-border/40 bg-muted/40 px-2 py-1 text-[9px] font-medium text-foreground">
            {activeProfile?.name || "No active profile"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {detailRows.map((row) => (
            <div key={row.label} className="rounded-lg border border-border/40 bg-background px-2.5 py-2">
              <div className="truncate text-[8px] uppercase tracking-wider text-muted-foreground">{row.label}</div>
              <div className="mt-1 text-[10px] font-medium text-foreground">{row.value || "-"}</div>
            </div>
          ))}
        </div>
      </div>
      </div>

      <div className="mt-auto rounded-xl border border-border/30 bg-muted/20 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="rounded-md border border-border/40 bg-background px-1.5 py-1">
              <HugeiconsIcon icon={InformationCircleIcon} size={10} className="text-muted-foreground" />
            </div>
            <span className="text-[9px] font-medium text-muted-foreground">
              Data is processed for audit review and not shown as a public feed.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function FindingsDashboard({
  loadingAnalysis,
  parsed,
  selectedBill,
  categoryData,
  activeProfile,
  familyInsightsLoading,
  familySummary,
  familyTotals,
  analysisScope,
  onAnalysisScopeChange,
}: Pick<
  BentoCardProps,
  | "loadingAnalysis"
  | "parsed"
  | "selectedBill"
  | "categoryData"
  | "activeProfile"
  | "familyInsightsLoading"
  | "familySummary"
  | "familyTotals"
  | "analysisScope"
  | "onAnalysisScopeChange"
>) {
  const highestSpendMember = familySummary[0];
  const highestSurgeryMember = [...familySummary].sort((a, b) => (b.surgerySpend || 0) - (a.surgerySpend || 0))[0];
  const selfMember = familySummary.find((member) => String(member.relation || "").toLowerCase() === "self");
  const uploadedMembers = useMemo(
    () => familySummary.filter((member) => (member.billCount || 0) > 0),
    [familySummary]
  );
  const selectedMember = useMemo(
    () => uploadedMembers.find((member) => analysisScope === `member:${member.profileId}`) || null,
    [analysisScope, uploadedMembers]
  );
  const activeTopCategory = categoryData[0];
  const profileSpend = toNumber(parsed?.total_amount ?? selectedBill?.total_amount);
  const analysisScopeOptions = useMemo<DashboardDropdownOption[]>(
    () => [
      {
        id: "active",
        name: activeProfile?.name ? `${activeProfile.name}${activeProfile.relation ? ` (${activeProfile.relation})` : ""}` : "Active profile",
        subtitle: "Current person in focus",
        initials: getAvatarLabel(activeProfile?.name || "AP", "AP"),
        accentClassName: "bg-white/10 text-slate-100",
      },
      {
        id: "self",
        name: "Self",
        subtitle: selfMember ? `${selfMember.name}${selfMember.relation ? ` (${selfMember.relation})` : ""}` : "Compare with your own bills",
        initials: "SE",
        accentClassName: "bg-[linear-gradient(135deg,rgba(95,114,255,0.9),rgba(129,140,248,0.75))] text-white",
      },
      {
        id: "family",
        name: "Whole family",
        subtitle: `${familySummary.length || 0} tracked profile${familySummary.length === 1 ? "" : "s"}`,
        initials: "WF",
        accentClassName: "bg-[linear-gradient(135deg,#5f72ff,#3ae3c9)] text-slate-950",
      },
      ...uploadedMembers.map((member) => ({
        id: `member:${member.profileId}`,
        name: `${member.name}${member.relation ? ` (${member.relation})` : ""}`,
        subtitle: `${member.billCount} bill(s) uploaded`,
        initials: getAvatarLabel(member.name || member.relation || "MB", "MB"),
        accentClassName: "bg-[linear-gradient(135deg,rgba(91,200,178,0.32),rgba(95,114,255,0.4))] text-slate-100",
      })),
    ],
    [activeProfile?.name, activeProfile?.relation, familySummary.length, selfMember, uploadedMembers]
  );
  const activeInsights = [
    activeProfile?.name
      ? `${activeProfile.name}${activeProfile.relation ? ` (${activeProfile.relation})` : ""} is the current person in view.`
      : "The current profile is selected for analysis.",
    profileSpend
      ? `This bill currently represents ${fmtInr(profileSpend)} of tracked spend for this person.`
      : "Upload or select a processed bill to measure this person's spend clearly.",
    activeTopCategory
      ? `${activeTopCategory.n} is the biggest visible cost driver, covering about ${activeTopCategory.pct}% of the bill.`
      : "Category-level spend analysis will appear after bill parsing is complete.",
    parsed?.diagnosis
      ? `Diagnosis captured: ${parsed.diagnosis}. This makes it easier to connect the bill with the treatment reason.`
      : "Diagnosis was not clearly extracted, so the user should verify the treatment context from the original bill.",
  ];
  const familyInsights = [
    highestSpendMember
      ? `${highestSpendMember.name} (${highestSpendMember.relation}) currently has the highest family spend at ${fmtInr(highestSpendMember.totalSpend)}.`
      : "Whole-family spend insights will appear after bills are uploaded for family profiles.",
    highestSurgeryMember?.surgerySpend
      ? `${highestSurgeryMember.name} has the highest surgery-related spend at ${fmtInr(highestSurgeryMember.surgerySpend)}.`
      : "No surgery-heavy billing pattern has been detected across the family yet.",
    familyTotals.billCount
      ? `The family dashboard currently tracks ${familyTotals.billCount} bill(s) with total medical spend of ${fmtInr(familyTotals.totalSpend)}.`
      : "No family bills are available yet.",
    familySummary.length > 1
      ? "This comparison helps the user understand who is driving the highest cost and where future insurance planning may matter most."
      : "Add more family profiles to compare spend across spouse, parents, and children.",
  ];
  const selfInsights = [
    selfMember
      ? `Your own profile currently shows ${fmtInr(selfMember.totalSpend)} in tracked spend across ${selfMember.billCount} bill(s).`
      : "A self profile has not been identified yet. Keep one profile relation as Self to unlock this view.",
    selfMember?.surgerySpend
      ? `Your surgery-related spend is ${fmtInr(selfMember.surgerySpend)}, which helps separate major treatment cost from total medical cost.`
      : "No surgery-heavy cost has been identified in your own profile yet.",
    highestSpendMember && selfMember
      ? selfMember.profileId === highestSpendMember.profileId
        ? "Your own profile is currently the highest spender in the family."
        : `${highestSpendMember.name} currently spends more than your own profile, which gives clear family-vs-self comparison.`
      : "Self-versus-family comparison will appear as more bills are uploaded.",
    "Use this self view to understand your personal spend before comparing it with father, mother, spouse, or children.",
  ];
  const selectedMemberInsights = selectedMember ? [
    `${selectedMember.name} (${selectedMember.relation}) currently has ${selectedMember.billCount} uploaded bill(s) in the system.`,
    `${selectedMember.name} has total tracked spend of ${fmtInr(selectedMember.totalSpend)} and surgery-related spend of ${fmtInr(selectedMember.surgerySpend)}.`,
    familyTotals.totalSpend > 0
      ? `${selectedMember.name} contributes ${Math.round((selectedMember.totalSpend / familyTotals.totalSpend) * 100)}% of the total family medical spend.`
      : "Family spend share will appear once more bills are uploaded.",
    highestSpendMember
      ? selectedMember.profileId === highestSpendMember.profileId
        ? `${selectedMember.name} is currently the highest spender in the family.`
        : `${highestSpendMember.name} is still ahead of ${selectedMember.name} on total spend right now.`
      : "Comparison against other family members will appear once more bills are uploaded.",
  ] : [];

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="rounded-xl border border-border/40 bg-background/50 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
            Analysis Scope
          </span>
          <HugeiconsIcon icon={Search01Icon} size={12} className="text-muted-foreground/40" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <DashboardDropdown
            label="View"
            title="Analysis Views"
            value={analysisScope}
            options={analysisScopeOptions}
            onChange={onAnalysisScopeChange}
            searchable={analysisScopeOptions.length > 6}
            triggerContentClassName="h-10 rounded-lg px-3 py-2"
            contentClassName="w-[280px]"
            labelClassName="gap-1 text-[8px] tracking-wider text-slate-400"
          />
          {analysisScope === "active" ? (
            <MiniField label="Profile" value={activeProfile?.name ? `${activeProfile.name}${activeProfile.relation ? ` (${activeProfile.relation})` : ""}` : "-"} />
          ) : analysisScope === "self" ? (
            <MiniField label="Self Profile" value={selfMember ? `${selfMember.name} (${selfMember.relation})` : "Not available"} />
          ) : selectedMember ? (
            <MiniField label="Member" value={`${selectedMember.name}${selectedMember.relation ? ` (${selectedMember.relation})` : ""}`} />
          ) : (
            <MiniField label="Tracked Members" value={String(familySummary.length || 0)} />
          )}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col rounded-xl border border-border/40 bg-background/50">
        <div className="flex items-center justify-between border-b border-border/40 bg-muted/30 px-3 py-2">
          <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
            {analysisScope === "active"
              ? "Personal Analysis"
              : analysisScope === "self"
                ? "Self Analysis"
                : selectedMember
                  ? "Member Analysis"
                  : "Family Analysis"}
          </span>
          <span className="text-[8px] text-muted-foreground">
            {analysisScope === "active"
              ? (loadingAnalysis ? "Loading" : "Ready")
              : familyInsightsLoading
                ? "Loading"
                : analysisScope === "self"
                  ? (selfMember ? "Ready" : "Unavailable")
                  : selectedMember
                    ? `${selectedMember.billCount} bills`
                    : `${familySummary.length} profiles`}
          </span>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2">
          {analysisScope === "active" ? (
            loadingAnalysis ? (
              <div className="p-3 text-[10px] text-muted-foreground">Loading selected bill analysis...</div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <MiniField label="Estimated Spend" value={fmtInr(profileSpend)} />
                  <MiniField label="Main Cost Driver" value={activeTopCategory?.n || "-"} />
                </div>
                {activeInsights.map((insight, index) => (
                  <div key={index} className="rounded-lg border border-border/40 p-3 transition-colors hover:bg-muted/30">
                    <div className="flex items-start gap-2">
                      <div className="mt-0.5 rounded-md bg-primary/10 p-1 text-primary">
                        <HugeiconsIcon icon={InformationCircleIcon} size={10} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-medium leading-relaxed text-foreground">{insight}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </>
            )
          ) : analysisScope === "self" ? (
            selfMember ? (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <MiniField label="Self Spend" value={fmtInr(selfMember.totalSpend)} />
                  <MiniField label="Self Surgery Spend" value={fmtInr(selfMember.surgerySpend)} />
                </div>
                {selfInsights.map((insight, index) => (
                  <div key={index} className="rounded-lg border border-border/40 p-3 transition-colors hover:bg-muted/30">
                    <div className="flex items-start gap-2">
                      <div className="mt-0.5 rounded-md bg-primary/10 p-1 text-primary">
                        <HugeiconsIcon icon={InformationCircleIcon} size={10} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-medium leading-relaxed text-foreground">{insight}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <div className="p-3 text-[10px] text-muted-foreground">No self profile data is available yet.</div>
            )
          ) : selectedMember ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                <MiniField label="Member Spend" value={fmtInr(selectedMember.totalSpend)} />
                <MiniField label="Uploaded Bills" value={String(selectedMember.billCount || 0)} />
                <MiniField label="Surgery Spend" value={fmtInr(selectedMember.surgerySpend)} />
                <MiniField
                  label="Family Share"
                  value={familyTotals.totalSpend > 0 ? `${Math.round((selectedMember.totalSpend / familyTotals.totalSpend) * 100)}%` : "-"}
                />
              </div>
              {selectedMemberInsights.map((insight, index) => (
                <div key={index} className="rounded-lg border border-border/40 p-3 transition-colors hover:bg-muted/30">
                  <div className="flex items-start gap-2">
                    <div className="mt-0.5 rounded-md bg-primary/10 p-1 text-primary">
                      <HugeiconsIcon icon={InformationCircleIcon} size={10} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-medium leading-relaxed text-foreground">{insight}</div>
                    </div>
                  </div>
                </div>
              ))}
            </>
          ) : familyInsightsLoading ? (
            <div className="p-3 text-[10px] text-muted-foreground">Loading whole family analysis...</div>
          ) : familySummary.length ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                <MiniField label="Family Spend" value={fmtInr(familyTotals.totalSpend)} />
                <MiniField label="Tracked Bills" value={String(familyTotals.billCount || 0)} />
              </div>
              {familyInsights.map((insight, index) => (
                <div key={index} className="rounded-lg border border-border/40 p-3 transition-colors hover:bg-muted/30">
                  <div className="flex items-start gap-2">
                    <div className="mt-0.5 rounded-md bg-primary/10 p-1 text-primary">
                      <HugeiconsIcon icon={InformationCircleIcon} size={10} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-medium leading-relaxed text-foreground">{insight}</div>
                    </div>
                  </div>
                </div>
              ))}
              {familySummary.slice(0, 4).map((member) => (
                <div key={String(member.profileId)} className="rounded-lg border border-border/40 p-2 transition-colors hover:bg-muted/30">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[10px] font-medium text-foreground">
                        {member.name} ({member.relation})
                      </div>
                      <div className="text-[8px] text-muted-foreground">
                        {member.billCount} bill(s) • surgery {fmtInr(member.surgerySpend)}
                      </div>
                    </div>
                    <div className="text-right text-[9px] font-medium text-foreground">{fmtInr(member.totalSpend)}</div>
                  </div>
                </div>
              ))}
            </>
          ) : (
            <div className="p-3 text-[10px] text-muted-foreground">No family profiles or bills available yet.</div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {analysisScope === "active" ? (
          <>
            <MiniStat label="Top Category" value={activeTopCategory?.n || "Waiting"} icon={BarChartIcon} />
            <MiniStat label="Category Share" value={activeTopCategory ? `${activeTopCategory.pct}%` : "-"} icon={Tick01Icon} />
          </>
        ) : analysisScope === "self" ? (
          <>
            <MiniStat
              label="Self Total Spend"
              value={selfMember ? fmtInr(selfMember.totalSpend) : "-"}
              icon={BarChartIcon}
            />
            <MiniStat
              label="Self Bill Count"
              value={selfMember ? String(selfMember.billCount) : "-"}
              icon={Tick01Icon}
            />
          </>
        ) : selectedMember ? (
          <>
            <MiniStat
              label="Selected Member"
              value={selectedMember.name || "Member"}
              icon={BarChartIcon}
            />
            <MiniStat
              label="Member Surgery Spend"
              value={fmtInr(selectedMember.surgerySpend)}
              icon={Tick01Icon}
            />
          </>
        ) : (
          <>
            <MiniStat
              label="Highest Family Spend"
              value={highestSpendMember ? `${highestSpendMember.name} ${fmtInr(highestSpendMember.totalSpend)}` : fmtInr(familyTotals.totalSpend)}
              icon={BarChartIcon}
            />
            <MiniStat
              label="Top Surgery Spend"
              value={highestSurgeryMember ? `${highestSurgeryMember.name} ${fmtInr(highestSurgeryMember.surgerySpend)}` : fmtInr(familyTotals.surgerySpend)}
              icon={Tick01Icon}
            />
          </>
        )}
      </div>
    </div>
  );
}

function DisputesDashboard({
  topParsedItems,
  fraudFlags,
  userEmail,
  profiles,
  activeProfile,
  onSwitchProfile,
  bills,
  selectedBillId,
  onSelectBill,
  selectedBill,
  loadingBills,
  loadingAnalysis,
  busy,
  onDownloadDispute,
  disputeSelectionsByScope,
  onDisputeSelectionsChange,
  disputeActiveIssueByScope,
  onDisputeActiveIssueChange,
  disputeCandidatesByScope,
  onDisputeCandidatesChange,
  onPickFile,
}: Pick<
  BentoCardProps,
  | "topParsedItems"
  | "fraudFlags"
  | "userEmail"
  | "profiles"
  | "activeProfile"
  | "onSwitchProfile"
  | "bills"
  | "selectedBillId"
  | "onSelectBill"
  | "selectedBill"
  | "loadingBills"
  | "loadingAnalysis"
  | "busy"
  | "onDownloadDispute"
> & {
  disputeSelectionsByScope: DisputeSelectionStore;
  onDisputeSelectionsChange: React.Dispatch<React.SetStateAction<DisputeSelectionStore>>;
  disputeActiveIssueByScope: DisputeActiveStore;
  onDisputeActiveIssueChange: React.Dispatch<React.SetStateAction<DisputeActiveStore>>;
  disputeCandidatesByScope: DisputeCandidateStore;
  onDisputeCandidatesChange: React.Dispatch<React.SetStateAction<DisputeCandidateStore>>;
  onPickFile: () => void;
}) {
  const activeIssueScrollRef = useRef<HTMLDivElement | null>(null);
  const liveDisputeCandidates = useMemo(() => {
    const flags = (fraudFlags ?? [])
      .map((flag) => {
        const issue = {
          title: String(flag.rule || "Review item"),
          detail: String(flag.details || flag.detail || flag.message || "Manual bill review recommended."),
          source: "flag",
        };
        const severity = getDisputeSeverity(issue);
        return {
          ...issue,
          amount: extractAmount(issue.detail),
          severity,
          severityLabel: getSeverityLabel(severity),
          rationale: buildDisputeRationale(issue),
        };
      })
      .sort((a, b) => (b.severity ?? 0) - (a.severity ?? 0) || (b.amount ?? 0) - (a.amount ?? 0));
    if (flags.length) return flags;
    return topParsedItems
      .slice(0, 8)
      .map((item) => {
        const issue = {
          title: String(item.description || "Unnamed line item"),
          detail: `Fallback review candidate for ${fmtInr(item.computed_total || 0)}`,
          source: "item",
        };
        const severity = getDisputeSeverity(issue);
        return {
          ...issue,
          amount: toNumber(item.computed_total),
          severity,
          severityLabel: getSeverityLabel(severity),
          rationale: buildDisputeRationale(issue),
        };
      })
      .sort((a, b) => (b.severity ?? 0) - (a.severity ?? 0) || (b.amount ?? 0) - (a.amount ?? 0));
  }, [fraudFlags, topParsedItems]);

  const selectedProfileId = String(activeProfile?.id || "");
  const disputeScopeKey = `${selectedProfileId || "no-profile"}::${selectedBillId || "no-bill"}`;
  const storedDisputeCandidates = disputeCandidatesByScope[disputeScopeKey] ?? [];
  const disputeCandidates = liveDisputeCandidates.length ? liveDisputeCandidates : storedDisputeCandidates;
  const availableIssueKeys = useMemo(
    () => disputeCandidates.map((issue) => disputeIssueKey(issue)),
    [disputeCandidates]
  );
  const storedSelectedIssueKeys = disputeSelectionsByScope[disputeScopeKey];
  const selectedIssueKeys = useMemo(() => {
    if (storedSelectedIssueKeys === undefined) return availableIssueKeys;
    return storedSelectedIssueKeys.filter((key) => availableIssueKeys.includes(key));
  }, [availableIssueKeys, storedSelectedIssueKeys]);
  const storedActiveIssueKey = disputeActiveIssueByScope[disputeScopeKey] ?? null;
  const activeIssueKey = useMemo(
    () => (storedActiveIssueKey && availableIssueKeys.includes(storedActiveIssueKey) ? storedActiveIssueKey : null),
    [availableIssueKeys, storedActiveIssueKey]
  );

  const setSelectedIssueKeys = React.useCallback(
    (value: string[] | ((current: string[]) => string[])) => {
      onDisputeSelectionsChange((current) => {
        const existing = current[disputeScopeKey] ?? availableIssueKeys;
        const nextRaw = typeof value === "function" ? value(existing) : value;
        const next = nextRaw.filter((key, index) => availableIssueKeys.includes(key) && nextRaw.indexOf(key) === index);
        return {
          ...current,
          [disputeScopeKey]: next,
        };
      });
    },
    [availableIssueKeys, disputeScopeKey, onDisputeSelectionsChange]
  );

  const setActiveIssueKey = React.useCallback(
    (value: string | null) => {
      onDisputeActiveIssueChange((current) => ({
        ...current,
        [disputeScopeKey]: value,
      }));
    },
    [disputeScopeKey, onDisputeActiveIssueChange]
  );

  const selectedIssues = useMemo(
    () => disputeCandidates.filter((issue) => selectedIssueKeys.includes(disputeIssueKey(issue))),
    [disputeCandidates, selectedIssueKeys]
  );
  const disputeProfileOptions = useMemo<DashboardDropdownOption[]>(
    () => (profiles.length ? profiles.map((profile) => ({
      id: String(profile.id),
      name: profile.name || "Unnamed",
      subtitle: profile.relation ? `Relation: ${profile.relation}` : "Family profile",
      initials: getAvatarLabel(profile.name || profile.relation || "P", "PF"),
      accentClassName: "bg-white/10 text-slate-100",
    })) : [{
      id: "__empty_profile__",
      name: "No profiles",
      subtitle: "Create a profile first",
      initials: "NP",
      accentClassName: "bg-white/10 text-slate-100",
    }]),
    [profiles]
  );
  const disputeBillOptions = useMemo<DashboardDropdownOption[]>(
    () => (bills.length ? bills.map((bill) => ({
      id: String(bill.id),
      name: `#${bill.id} · ${bill.hospital_name || "Unnamed hospital"}`,
      subtitle: formatDate(bill.date || bill.created_at),
      initials: "BL",
      accentClassName: "bg-[linear-gradient(135deg,rgba(91,200,178,0.32),rgba(95,114,255,0.4))] text-slate-100",
    })) : [{
      id: "__empty_bill__",
      name: loadingBills ? "Loading bills..." : "No bills",
      subtitle: loadingBills ? "Please wait while records load" : "Upload a bill to start a dispute",
      initials: "BL",
      accentClassName: "bg-white/10 text-slate-100",
    }]),
    [bills, loadingBills]
  );
  const activeIssue = useMemo(
    () => disputeCandidates.find((issue) => disputeIssueKey(issue) === activeIssueKey) ?? null,
    [activeIssueKey, disputeCandidates]
  );

  useEffect(() => {
    if (!liveDisputeCandidates.length) return;
    onDisputeCandidatesChange((current) => ({
      ...current,
      [disputeScopeKey]: liveDisputeCandidates,
    }));
  }, [disputeScopeKey, liveDisputeCandidates, onDisputeCandidatesChange]);

  function toggleIssue(issue: DisputeSelection) {
    const key = disputeIssueKey(issue);
    setSelectedIssueKeys((current) =>
      current.includes(key) ? current.filter((entry) => entry !== key) : current.concat(key)
    );
  }

  useEffect(() => {
    if (activeIssueKey && !disputeCandidates.some((issue) => disputeIssueKey(issue) === activeIssueKey)) {
      setActiveIssueKey(null);
    }
  }, [activeIssueKey, disputeCandidates]);

  useEffect(() => {
    if (activeIssueKey) {
      activeIssueScrollRef.current?.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [activeIssueKey]);

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="rounded-xl border border-border/40 bg-gradient-to-br from-background to-muted/20 p-3">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
            Dispute Packet
          </span>
          <HugeiconsIcon icon={Mail01Icon} size={12} className="text-primary" />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <DashboardDropdown
            label="Profile"
            title="Dispute Profiles"
            value={selectedProfileId}
            options={disputeProfileOptions}
            disabled={busy || !profiles.length}
            searchable={profiles.length > 6}
            onChange={(nextId) => {
              if (nextId.startsWith("__empty")) return;
              if (nextId && nextId !== selectedProfileId) onSwitchProfile(nextId);
            }}
            triggerContentClassName="h-10 rounded-lg px-3 py-2"
            contentClassName="w-[320px]"
            labelClassName="gap-1 text-[8px] tracking-wider text-slate-400"
          />
          <DashboardDropdown
            label="Bill"
            title="Dispute Bills"
            value={selectedBillId}
            options={disputeBillOptions}
            disabled={loadingBills || !bills.length}
            searchable={bills.length > 6}
            onChange={(nextId) => {
              if (nextId.startsWith("__empty")) return;
              onSelectBill(nextId);
            }}
            triggerContentClassName="h-10 rounded-lg px-3 py-2"
            contentClassName="w-[340px]"
            labelClassName="gap-1 text-[8px] tracking-wider text-slate-400"
          />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <MiniField label="Packet Label" value={selectedBill?.hospital_name || "No selection"} />
          <MiniField label="Contact" value={userEmail || "-"} />
          <MiniField
            label="Bill Amount"
            value={selectedBill ? fmtInr(selectedBill.total_amount) : "-"}
          />
          <MiniField label="Selected Issues" value={String(selectedIssues.length)} />
        </div>
        <div className="mt-3 flex gap-2">
          <Button
            type="button"
            size="sm"
            className="h-8 rounded-lg px-3 text-[10px]"
            disabled={!selectedBill || busy || !selectedIssues.length}
            onClick={() => onDownloadDispute({ selectedIssues })}
          >
            Export PDF
          </Button>
          <Button type="button" size="sm" variant="outline" className="h-8 rounded-lg px-3 text-[10px]" onClick={onPickFile}>
            Add Bill
          </Button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col rounded-xl border border-border/40 bg-background/50">
        <div className="flex items-center justify-between border-b border-border/40 bg-muted/30 px-3 py-2">
          <div>
            <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
              Dispute Review
            </span>
            <div className="text-[8px] text-muted-foreground">Most critical issues appear first. Click a row to inspect why.</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="text-[8px] font-medium text-primary"
              onClick={() => setSelectedIssueKeys(disputeCandidates.map((issue) => disputeIssueKey(issue)))}
              disabled={!disputeCandidates.length}
            >
              Select all
            </button>
            <button
              type="button"
              className="text-[8px] font-medium text-muted-foreground"
              onClick={() => setSelectedIssueKeys([])}
              disabled={!selectedIssueKeys.length}
            >
              Clear
            </button>
            <HugeiconsIcon icon={LeftToRightListDashIcon} size={12} className="text-muted-foreground/30" />
          </div>
        </div>
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-1">
          {disputeCandidates.length ? (
            disputeCandidates.map((issue, index) => {
              const key = disputeIssueKey(issue);
              const checked = selectedIssueKeys.includes(key);
              return (
                <div
                  key={`${key}-${index}`}
                  className={cn(
                    "flex items-start gap-2 rounded-lg border p-2 transition-colors",
                    checked ? "border-primary/30 bg-primary/5" : "border-border/40 hover:bg-muted/30"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleIssue(issue)}
                    onClick={(event) => event.stopPropagation()}
                    className="mt-0.5 h-3.5 w-3.5 rounded border-border/50"
                  />
                  <button
                    type="button"
                    onClick={() => setActiveIssueKey(key)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[8px] font-semibold uppercase text-primary">
                          #{index + 1}
                        </span>
                        <div className="truncate text-[10px] font-medium text-foreground">{issue.title}</div>
                      </div>
                      <div className="flex items-center gap-1">
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.5 text-[8px] font-semibold uppercase",
                            issue.severityLabel === "Critical" && "bg-rose-500/15 text-rose-500",
                            issue.severityLabel === "High" && "bg-amber-500/15 text-amber-600",
                            issue.severityLabel === "Medium" && "bg-sky-500/15 text-sky-600",
                            issue.severityLabel === "Review" && "bg-muted px-1.5 py-0.5 text-muted-foreground"
                          )}
                        >
                          {issue.severityLabel}
                        </span>
                        <span className="rounded-md bg-muted px-1.5 py-0.5 text-[8px] uppercase text-muted-foreground">
                          {issue.source === "flag" ? "Flag" : "Item"}
                        </span>
                      </div>
                    </div>
                    <div className="mt-1 line-clamp-2 text-[8px] leading-relaxed text-muted-foreground">
                      {issue.detail}
                    </div>
                  </button>
                </div>
              );
            })
          ) : loadingAnalysis ? (
            <div className="p-3 text-[10px] text-muted-foreground">Loading dispute issues for the selected bill...</div>
          ) : (
            <div className="p-3 text-[10px] text-muted-foreground">Select a processed bill to review dispute issues.</div>
          )}
          </div>
          <AnimatePresence>
            {activeIssue ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-20 flex items-start justify-center overflow-y-auto bg-background/70 p-3 pt-6 backdrop-blur-sm"
                onClick={() => setActiveIssueKey(null)}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.78, y: 24 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 12 }}
                  transition={{ type: "spring", stiffness: 280, damping: 24 }}
                  ref={activeIssueScrollRef}
                  className="relative my-auto max-h-[calc(100%-1rem)] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-[28px] border border-primary/20 bg-gradient-to-br from-background via-background to-primary/5 shadow-2xl [scrollbar-gutter:stable]"
                  onClick={(event) => event.stopPropagation()}
                >
                  <motion.div
                    animate={{ y: [0, -10, 0], x: [0, 6, 0] }}
                    transition={{ duration: 4.2, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
                    className="absolute -right-6 -top-8 h-24 w-24 rounded-full bg-primary/12 blur-2xl"
                  />
                  <motion.div
                    animate={{ y: [0, 8, 0], x: [0, -8, 0] }}
                    transition={{ duration: 5.1, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
                    className="absolute -left-8 bottom-0 h-20 w-20 rounded-full bg-sky-400/12 blur-2xl"
                  />
                  <div className="relative z-10 flex min-h-0 flex-col">
                    <div className="sticky top-0 z-20 border-b border-border/40 bg-background/90 px-4 pb-3 pt-4 backdrop-blur-sm">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-[9px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">
                            Dispute Bubble
                          </div>
                          <div className="mt-1 text-sm font-semibold leading-tight text-foreground">{activeIssue.title}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveIssueKey(null)}
                          className="rounded-full border border-border/40 bg-background/80 px-2 py-1 text-[10px] text-muted-foreground transition-colors hover:text-foreground"
                        >
                          Close
                        </button>
                      </div>
                      <div className="mt-3 flex items-center gap-2">
                        <span
                          className={cn(
                            "rounded-full px-2 py-1 text-[9px] font-semibold uppercase",
                            activeIssue.severityLabel === "Critical" && "bg-rose-500/15 text-rose-500",
                            activeIssue.severityLabel === "High" && "bg-amber-500/15 text-amber-600",
                            activeIssue.severityLabel === "Medium" && "bg-sky-500/15 text-sky-600",
                            activeIssue.severityLabel === "Review" && "bg-muted text-muted-foreground"
                          )}
                        >
                          {activeIssue.severityLabel} Priority
                        </span>
                        {activeIssue.amount ? (
                          <span className="rounded-full border border-border/40 bg-background/80 px-2 py-1 text-[9px] font-medium text-foreground">
                            {fmtInr(activeIssue.amount)}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-6 bg-gradient-to-t from-background/90 to-transparent" />

                    <div className="min-h-0 px-4 pb-6 pt-4 pr-3">
                      <div className="rounded-2xl border border-border/40 bg-background/80 p-3">
                        <div className="text-[9px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                          Why This Is A Dispute
                        </div>
                        <p className="mt-2 text-[11px] leading-5 text-foreground">
                          {activeIssue.rationale || buildDisputeRationale(activeIssue)}
                        </p>
                      </div>
                      <div className="mt-3 rounded-2xl border border-border/40 bg-muted/20 p-3">
                        <div className="text-[9px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                          Evidence From Bill Review
                        </div>
                        <p className="mt-2 text-[10px] leading-5 text-muted-foreground">{activeIssue.detail}</p>
                      </div>
                      <div className="mt-3 flex items-center justify-between rounded-2xl border border-border/40 bg-background/70 px-3 py-2">
                        <div>
                          <div className="text-[9px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                            Selection
                          </div>
                          <div className="mt-1 text-[10px] text-foreground">
                            {selectedIssueKeys.includes(disputeIssueKey(activeIssue))
                              ? "Included in the dispute letter"
                              : "Not currently selected"}
                          </div>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant={selectedIssueKeys.includes(disputeIssueKey(activeIssue)) ? "outline" : "default"}
                          className="h-8 rounded-full px-3 text-[10px]"
                          onClick={() => toggleIssue(activeIssue)}
                        >
                          {selectedIssueKeys.includes(disputeIssueKey(activeIssue)) ? "Unselect" : "Select"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function RecordsDashboard({
  profileBillRecords,
  selectedBillId,
  activeProfile,
  familyInsightsLoading,
  onRefreshRecords,
  onOpenRecordBill,
}: Pick<
  BentoCardProps,
  | "profileBillRecords"
  | "selectedBillId"
  | "activeProfile"
  | "familyInsightsLoading"
  | "onRefreshRecords"
  | "onOpenRecordBill"
>) {
  const totalUploadedBills = useMemo(
    () => profileBillRecords.reduce((sum, record) => sum + (record.billCount || 0), 0),
    [profileBillRecords]
  );

  const profilesWithBills = useMemo(
    () => profileBillRecords.filter((record) => record.billCount > 0).length,
    [profileBillRecords]
  );

  const totalTrackedSpend = useMemo(
    () => profileBillRecords.reduce((sum, record) => sum + (record.totalSpend || 0), 0),
    [profileBillRecords]
  );

  const latestUploads = useMemo(() => {
    return profileBillRecords
      .flatMap((record) =>
        (record.bills || []).map((bill) => ({
          key: `${record.profileId}-${bill.id}`,
          profileLabel: `${record.name}${record.relation ? ` (${record.relation})` : ""}`,
          event: `${bill.hospital_name || "Unnamed Hospital"} • ${fmtInr(bill.total_amount)}`,
          date: formatDate(bill.created_at || bill.date),
          sortValue: getBillTimeValue(bill),
        }))
      )
      .sort((a, b) => b.sortValue - a.sortValue)
      .slice(0, 5);
  }, [profileBillRecords]);

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="grid grid-cols-3 gap-2">
        <MiniStat label="Uploaded Bills" value={String(totalUploadedBills)} icon={Folder02Icon} />
        <MiniStat label="Profiles With Bills" value={String(profilesWithBills)} icon={UserGroupIcon} />
        <MiniStat
          label="Active Profile"
          value={activeProfile?.name ? `${activeProfile.name}${activeProfile.relation ? ` (${activeProfile.relation})` : ""}` : "No active profile"}
          icon={UserIcon}
        />
      </div>

      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-[1.45fr_0.7fr]">
        <div className="flex min-h-0 flex-col rounded-xl border border-border/40 bg-background/50">
          <div className="flex items-start justify-between gap-3 border-b border-border/40 bg-muted/30 px-3 py-2.5">
            <div>
              <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                Final Record
              </div>
              <div className="text-[9px] text-muted-foreground">
                Every uploaded bill grouped by profile with the key details in one place.
              </div>
            </div>
            <button type="button" onClick={onRefreshRecords} className="text-[8px] font-medium text-primary">
              Refresh all
            </button>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
            {familyInsightsLoading ? (
              <div className="rounded-lg border border-dashed border-border/50 p-3 text-[10px] text-muted-foreground">
                Loading profile records...
              </div>
            ) : profileBillRecords.length ? (
              profileBillRecords.map((record) => {
                const profileLabel = `${record.name}${record.relation ? ` (${record.relation})` : ""}`;
                return (
                  <section
                    key={String(record.profileId)}
                    className={cn(
                      "rounded-xl border p-3",
                      record.isActive ? "border-primary/30 bg-primary/5" : "border-border/40 bg-background"
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-[11px] font-semibold text-foreground">{profileLabel}</div>
                        <div className="truncate text-[8px] text-muted-foreground">
                          Insurance: {record.insuranceId || "Not set"} • Bills: {record.billCount} • Last upload:{" "}
                          {record.lastUploadedAt ? formatDate(record.lastUploadedAt) : "No uploads yet"}
                        </div>
                      </div>
                      <span
                        className={cn(
                          "rounded-md px-2 py-1 text-[8px] font-semibold",
                          record.isActive ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                        )}
                      >
                        {record.isActive ? "Active" : "Profile"}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <MiniField label="Bills Uploaded" value={String(record.billCount || 0)} />
                      <MiniField label="Total Spend" value={fmtInr(record.totalSpend)} />
                      <MiniField label="Surgery Spend" value={fmtInr(record.surgerySpend)} />
                    </div>

                    <div className="mt-3 flex flex-col gap-2">
                      {record.bills.length ? (
                        record.bills.map((bill) => {
                          const isSelected = record.isActive && String(bill.id) === selectedBillId;
                          const isProcessed = bill.total_amount != null;
                          return (
                            <button
                              key={String(bill.id)}
                              type="button"
                              onClick={() => onOpenRecordBill(record.profileId, bill.id)}
                              className={cn(
                                "rounded-lg border p-2.5 text-left transition-colors",
                                isSelected
                                  ? "border-primary/30 bg-primary/10"
                                  : "border-border/40 bg-background hover:bg-muted/30"
                              )}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                  <div className="truncate text-[10px] font-medium text-foreground">
                                    {bill.hospital_name || "Unnamed hospital"}
                                  </div>
                                  <div className="truncate text-[8px] text-muted-foreground">
                                    Doctor: {bill.doctor_name || "Not captured"}
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="text-[10px] font-semibold text-foreground">{fmtInr(bill.total_amount)}</div>
                                  <div
                                    className={cn(
                                      "mt-1 inline-flex rounded-full px-2 py-0.5 text-[8px] font-medium",
                                      isProcessed ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                                    )}
                                  >
                                    {isProcessed ? "Processed" : "Processing"}
                                  </div>
                                </div>
                              </div>

                              <div className="mt-2 grid grid-cols-3 gap-2 text-[8px] text-muted-foreground">
                                <div>
                                  <div className="uppercase tracking-wider">Bill Date</div>
                                  <div className="mt-0.5 text-[9px] text-foreground">{formatDate(bill.date || bill.created_at)}</div>
                                </div>
                                <div>
                                  <div className="uppercase tracking-wider">Uploaded</div>
                                  <div className="mt-0.5 text-[9px] text-foreground">{formatDate(bill.created_at)}</div>
                                </div>
                                <div>
                                  <div className="uppercase tracking-wider">Line Items</div>
                                  <div className="mt-0.5 text-[9px] text-foreground">{String(bill.items?.length || 0)}</div>
                                </div>
                              </div>

                              <div className="mt-2 text-[8px] font-medium text-primary">
                                {record.isActive ? "Open this bill" : "Switch profile and open this bill"}
                              </div>
                            </button>
                          );
                        })
                      ) : (
                        <div className="rounded-lg border border-dashed border-border/50 p-3 text-[10px] text-muted-foreground">
                          No bills uploaded for this profile yet.
                        </div>
                      )}
                    </div>
                  </section>
                );
              })
            ) : (
              <div className="rounded-lg border border-dashed border-border/50 p-3 text-[10px] text-muted-foreground">
                No profile records are available yet. Upload a bill to start building the final record.
              </div>
            )}
          </div>
        </div>

        <div className="flex min-h-0 flex-col gap-3">
          <div className="rounded-xl border border-border/40 bg-background/50 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                Record Summary
              </span>
              <HugeiconsIcon icon={DatabaseIcon} size={12} className="text-muted-foreground/30" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <MiniField label="Tracked Profiles" value={String(profileBillRecords.length || 0)} />
              <MiniField label="Profiles With Bills" value={String(profilesWithBills)} />
              <MiniField label="Total Spend" value={fmtInr(totalTrackedSpend)} />
              <MiniField label="Current View" value={activeProfile?.name || "No profile"} />
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col rounded-xl border border-border/40 bg-background/50">
            <div className="flex items-center justify-between border-b border-border/40 bg-muted/30 px-3 py-2">
              <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                Latest Uploads
              </span>
              <HugeiconsIcon icon={Folder02Icon} size={12} className="text-muted-foreground/30" />
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
              {latestUploads.length ? (
                latestUploads.map((item) => (
                  <div key={item.key} className="rounded-lg border border-border/40 bg-background p-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[10px] font-medium text-foreground">{item.profileLabel}</span>
                      <span className="text-[8px] text-muted-foreground">{item.date}</span>
                    </div>
                    <div className="mt-1 text-[8px] text-muted-foreground">{item.event}</div>
                  </div>
                ))
              ) : (
                <div className="text-[10px] text-muted-foreground">No bill activity yet.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfilesDashboard({
  profiles,
  activeProfile,
  profilesLoading,
  profileName,
  profileRelation,
  profileInsuranceId,
  bills,
  busy,
  onProfileNameChange,
  onProfileRelationChange,
  onProfileInsuranceIdChange,
  onCreateProfile,
  onSwitchProfile,
  onRefreshProfiles,
}: Pick<
  BentoCardProps,
  | "profiles"
  | "activeProfile"
  | "profilesLoading"
  | "profileName"
  | "profileRelation"
  | "profileInsuranceId"
  | "bills"
  | "busy"
  | "onProfileNameChange"
  | "onProfileRelationChange"
  | "onProfileInsuranceIdChange"
  | "onCreateProfile"
  | "onSwitchProfile"
  | "onRefreshProfiles"
>) {
  const relationOptions = useMemo<DashboardDropdownOption[]>(
    () => [
      {
        id: "Self",
        name: "Self",
        subtitle: "Primary account owner",
        initials: "SE",
        accentClassName: "bg-[linear-gradient(135deg,#5f72ff,#3ae3c9)] text-slate-950",
      },
      {
        id: "Wife",
        name: "Wife",
        subtitle: "Spouse relation",
        initials: "WI",
        accentClassName: "bg-[linear-gradient(135deg,#fb7185,#f59e0b)] text-slate-950",
      },
      {
        id: "Husband",
        name: "Husband",
        subtitle: "Spouse relation",
        initials: "HU",
        accentClassName: "bg-[linear-gradient(135deg,#f97316,#facc15)] text-slate-950",
      },
      {
        id: "Father",
        name: "Father",
        subtitle: "Parent relation",
        initials: "FA",
        accentClassName: "bg-[linear-gradient(135deg,#38bdf8,#2563eb)] text-white",
      },
      {
        id: "Mother",
        name: "Mother",
        subtitle: "Parent relation",
        initials: "MO",
        accentClassName: "bg-[linear-gradient(135deg,#c084fc,#ec4899)] text-white",
      },
      {
        id: "Son",
        name: "Son",
        subtitle: "Child relation",
        initials: "SO",
        accentClassName: "bg-[linear-gradient(135deg,#22c55e,#14b8a6)] text-slate-950",
      },
      {
        id: "Daughter",
        name: "Daughter",
        subtitle: "Child relation",
        initials: "DA",
        accentClassName: "bg-[linear-gradient(135deg,#34d399,#06b6d4)] text-slate-950",
      },
      {
        id: "Brother",
        name: "Brother",
        subtitle: "Sibling relation",
        initials: "BR",
        accentClassName: "bg-[linear-gradient(135deg,#60a5fa,#4f46e5)] text-white",
      },
      {
        id: "Sister",
        name: "Sister",
        subtitle: "Sibling relation",
        initials: "SI",
        accentClassName: "bg-[linear-gradient(135deg,#f472b6,#a855f7)] text-white",
      },
      {
        id: "Other",
        name: "Other",
        subtitle: "Other family member",
        initials: "OT",
        accentClassName: "bg-[linear-gradient(135deg,#94a3b8,#475569)] text-white",
      },
    ],
    []
  );

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        <MiniStat
          label="Active Profile"
          value={activeProfile?.name ? `${activeProfile.name}${activeProfile.relation ? ` (${activeProfile.relation})` : ""}` : "Waiting"}
          icon={UserIcon}
        />
        <MiniStat label="Bills In View" value={String(bills.length)} icon={Folder02Icon} />
      </div>

      <form onSubmit={onCreateProfile} className="rounded-xl border border-border/40 bg-background/50 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
            Create New Profile
          </span>
          <button type="button" onClick={onRefreshProfiles} className="text-[8px] font-medium text-primary">
            Refresh
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <label className="flex flex-col gap-1 text-[8px] uppercase tracking-wider text-muted-foreground">
            Profile Name
            <input
              value={profileName}
              onChange={(event) => onProfileNameChange(event.target.value)}
              placeholder="Father"
              className="rounded-lg border border-border/40 bg-background px-2.5 py-2 text-[10px] text-foreground outline-none"
            />
          </label>
          <DashboardDropdown
            label="Relation"
            title="Family Relations"
            value={profileRelation}
            options={relationOptions}
            onChange={onProfileRelationChange}
            triggerContentClassName="h-10 rounded-lg px-3 py-2"
            contentClassName="w-[280px]"
            labelClassName="gap-1 text-[8px] tracking-wider text-slate-400"
          />
          <label className="flex flex-col gap-1 text-[8px] uppercase tracking-wider text-muted-foreground">
            Insurance ID
            <input
              value={profileInsuranceId}
              onChange={(event) => onProfileInsuranceIdChange(event.target.value)}
              placeholder="Optional"
              className="rounded-lg border border-border/40 bg-background px-2.5 py-2 text-[10px] text-foreground outline-none"
            />
          </label>
        </div>
        <Button
          type="submit"
          size="sm"
          className="mt-3 h-8 rounded-lg px-3 text-[10px]"
          disabled={busy || !profileName.trim()}
        >
          <HugeiconsIcon icon={Add01Icon} size={10} className="mr-1.5" />
          Create Profile
        </Button>
        <p className="mt-2 text-[9px] text-muted-foreground">
          Switch to a family profile before uploading bills. New uploads are mapped to the active profile automatically.
        </p>
      </form>

      <div className="flex min-h-0 flex-1 flex-col rounded-xl border border-border/40 bg-background/50">
        <div className="flex items-center justify-between border-b border-border/40 bg-muted/30 px-3 py-2">
          <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
            Family Profiles
          </span>
          <span className="text-[8px] text-muted-foreground">
            {profilesLoading ? "Loading" : `${profiles.length} profile(s)`}
          </span>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-1">
          {profilesLoading ? (
            <div className="p-3 text-[10px] text-muted-foreground">Loading profiles...</div>
          ) : profiles.length ? (
            profiles.map((profile) => {
              const active = !!profile.is_active || String(profile.id) === String(activeProfile?.id || "");
              return (
                <div
                  key={String(profile.id)}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border p-2",
                    active ? "border-primary/30 bg-primary/5" : "border-border/40"
                  )}
                >
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="truncate text-[10px] font-medium text-foreground">{profile.name || "Unnamed profile"}</div>
                    <div className="truncate text-[8px] text-muted-foreground">
                      {profile.relation || "Family"} • Insurance: {profile.insurance_id || "Not set"}
                    </div>
                  </div>
                  {active ? (
                    <span className="rounded-md bg-primary/10 px-2 py-1 text-[8px] font-semibold text-primary">
                      Active
                    </span>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 rounded-lg px-2 text-[9px]"
                      disabled={busy}
                      onClick={() => onSwitchProfile(profile.id)}
                    >
                      Switch
                    </Button>
                  )}
                </div>
              );
            })
          ) : (
            <div className="p-3 text-[10px] text-muted-foreground">No profiles yet. Create one for yourself or a family member.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function DashboardMetricCard({
  label,
  value,
  sublabel,
  progress,
  icon,
}: {
  label: string;
  value: string;
  sublabel: string;
  progress: number;
  icon: any;
}) {
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - toPercent(progress) / 100);

  return (
    <div className="rounded-[26px] border border-white/10 bg-[#111a2b] p-5 shadow-[0_18px_40px_rgba(2,6,23,0.28)]">
      <div className="flex items-start justify-between gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,rgba(95,114,255,0.22),rgba(58,227,201,0.18))] text-white">
          <HugeiconsIcon icon={icon} size={18} />
        </div>
        <div className="relative h-12 w-12 shrink-0">
          <svg viewBox="0 0 44 44" className="h-12 w-12 -rotate-90">
            <circle cx="22" cy="22" r={radius} fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="4" />
            <circle
              cx="22"
              cy="22"
              r={radius}
              fill="none"
              stroke="url(#metricGradient)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
            <defs>
              <linearGradient id="metricGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#3ae3c9" />
                <stop offset="100%" stopColor="#6f7cff" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold text-slate-300">
            {toPercent(progress)}%
          </div>
        </div>
      </div>
      <div className="mt-4 text-3xl font-semibold tracking-tight text-white">{value}</div>
      <div className="mt-1 text-sm font-medium text-[#5bc8b2]">{label}</div>
      <div className="mt-2 text-sm text-slate-400">{sublabel}</div>
    </div>
  );
}

function MiniStat({ label, value, icon }: { label: string; value: string; icon: any }) {
  return (
    <div className="flex items-center justify-between rounded-[24px] border border-white/10 bg-[#111a2b] px-4 py-4 shadow-[0_18px_40px_rgba(2,6,23,0.22)]">
      <div className="flex flex-col">
        <span className="text-lg font-semibold text-white">{value}</span>
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">{label}</span>
      </div>
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/5 text-[#67f0da]">
        <HugeiconsIcon icon={icon} size={16} />
      </div>
    </div>
  );
}

function DashboardDropdown({
  label,
  value,
  options,
  onChange,
  disabled,
  title,
  searchable = false,
  labelClassName,
  triggerContentClassName,
  contentClassName,
}: {
  label: string;
  value?: string;
  options: DashboardDropdownOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  title?: string;
  searchable?: boolean;
  labelClassName?: string;
  triggerContentClassName?: string;
  contentClassName?: string;
}) {
  const safeOptions = options.length ? options : [
    {
      id: "__empty__",
      name: "No options available",
      subtitle: "Nothing to select right now",
      initials: "NA",
      accentClassName: "bg-white/10 text-slate-100",
    },
  ];
  const selectedWorkspaceId = safeOptions.some((option) => String(option.id) === String(value ?? ""))
    ? String(value)
    : String(safeOptions[0].id);

  return (
    <label className={cn("flex flex-col gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500", labelClassName)}>
      <span>{label}</span>
      <Workspaces
        workspaces={safeOptions}
        selectedWorkspaceId={selectedWorkspaceId}
        onWorkspaceChange={(workspace) => {
          const nextId = String(workspace.id);
          if (nextId === "__empty__") return;
          onChange(nextId);
        }}
      >
        <WorkspaceTrigger
          disabled={disabled || !options.length}
          className="w-full text-left"
          renderTrigger={(workspace, isOpen) => {
            const option = workspace as DashboardDropdownOption;

            return (
              <div
                className={cn(
                  "relative flex h-12 items-center justify-between overflow-hidden rounded-2xl border border-white/15 bg-[linear-gradient(135deg,rgba(17,25,42,0.96),rgba(21,31,53,0.92))] px-4 text-left shadow-[0_14px_30px_rgba(2,6,23,0.22)] transition",
                  "before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_top_left,rgba(95,114,255,0.12),transparent_35%),radial-gradient(circle_at_80%_20%,rgba(58,227,201,0.08),transparent_28%)] before:content-['']",
                  "hover:border-[#5f72ff]/45 hover:bg-[linear-gradient(135deg,rgba(20,30,52,0.98),rgba(25,35,60,0.96))]",
                  disabled && "cursor-not-allowed opacity-60",
                  triggerContentClassName
                )}
              >
                <div className="relative z-10 flex min-w-0 flex-1 items-center gap-3">
                  <div
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-[11px] font-semibold uppercase tracking-wide shadow-[0_10px_20px_rgba(2,6,23,0.18)]",
                      option.accentClassName || "bg-white/10 text-slate-100"
                    )}
                  >
                    {option.initials || getAvatarLabel(option.name, "MB")}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-50">{option.name}</div>
                    {option.subtitle ? (
                      <div className="truncate text-[11px] normal-case tracking-normal text-slate-300">
                        {option.subtitle}
                      </div>
                    ) : null}
                  </div>
                </div>
                <ChevronsUpDownIcon className={cn("relative z-10 h-4 w-4 shrink-0 text-slate-300 transition", isOpen && "text-[#67f0da]")} />
              </div>
            );
          }}
        />
        <WorkspaceContent
          align="start"
          sideOffset={8}
          title={title || label}
          searchable={searchable}
          className={cn("w-[320px] border border-white/10 bg-[#10192b] p-0 text-slate-100 shadow-[0_24px_80px_rgba(2,6,23,0.45)]", contentClassName)}
          renderWorkspace={(workspace, isSelected) => {
            const option = workspace as DashboardDropdownOption;

            return (
              <div
                className={cn(
                  "flex min-w-0 flex-1 items-center gap-3 rounded-xl border px-3 py-2 transition",
                  isSelected
                    ? "border-[#5f72ff]/45 bg-[linear-gradient(135deg,rgba(95,114,255,0.18),rgba(58,227,201,0.12))]"
                    : "border-transparent bg-transparent"
                )}
              >
                <div
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-[11px] font-semibold uppercase tracking-wide shadow-[0_10px_20px_rgba(2,6,23,0.18)]",
                    option.accentClassName || "bg-white/10 text-slate-100"
                  )}
                >
                  {option.initials || getAvatarLabel(option.name, "MB")}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-50">{option.name}</div>
                  {option.subtitle ? (
                    <div className="truncate text-[11px] normal-case tracking-normal text-slate-300">
                      {option.subtitle}
                    </div>
                  ) : null}
                </div>
                {isSelected ? (
                  <div className="ml-auto flex items-center gap-2">
                    <span className="rounded-full border border-[#67f0da]/30 bg-[#67f0da]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#67f0da]">
                      Selected
                    </span>
                    <CheckIcon className="h-4 w-4 text-[#67f0da]" />
                  </div>
                ) : null}
              </div>
            );
          }}
        />
      </Workspaces>
    </label>
  );
}

function MiniField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 shadow-[0_14px_28px_rgba(2,6,23,0.18)]">
      <div className="truncate text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">{label}</div>
      <div className="truncate text-sm font-semibold text-white">{value}</div>
    </div>
  );
}
