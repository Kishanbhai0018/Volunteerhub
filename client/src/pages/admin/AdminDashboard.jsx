import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Calendar,
  CalendarClock,
  Users,
  FileText,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Plus,
  ClipboardList,
  BarChart3,
  UserCheck,
  Layers,
  Activity,
  Award,
  MapPin,
  ChevronRight,
  Clock,
  CheckCircle2,
  RotateCw,
  AlertCircle,
  CalendarRange,
  ShieldCheck
} from "lucide-react";
import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";

import DashboardLayout from "../../layouts/DashboardLayout";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { getProfile } from "../../services/authService";
import { getAnalytics } from "../../services/adminService";

const DATE_RANGE_OPTIONS = [
  { value: "all", label: "All Time" },
  { value: "30d", label: "Last 30 Days" },
  { value: "90d", label: "Last 90 Days" },
  { value: "6m", label: "Last 6 Months" },
  { value: "1y", label: "Last 12 Months" },
  { value: "custom", label: "Custom Range" },
];

const CATEGORY_BAR_CLASSES = [
  "bg-[#0f4c3a]",
  "bg-[#0f766e]",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-[#658354]",
];

const STATUS_COLORS = {
  Approved: "#10b981",
  Pending: "#f59e0b",
  Rejected: "#ef4444",
};

const getTimeGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

const formatTimeAgo = (dateStr) => {
  if (!dateStr) return "Recently";
  const now = new Date();
  const applied = new Date(dateStr);
  const diffMs = Math.max(0, now - applied);
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
};

const getWaitStats = (oldestDateStr) => {
  if (!oldestDateStr) return { days: 0, label: "Just submitted", isOverdue: false, isAging: false };
  const diffMs = Math.max(0, Date.now() - new Date(oldestDateStr).getTime());
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);

  if (days >= 7) {
    return { days, label: `Overdue • ${days}d waiting`, isOverdue: true, isAging: true };
  }
  if (days >= 2) {
    return { days, label: `${days}d waiting`, isOverdue: false, isAging: true };
  }
  if (hours >= 1) {
    return { days: 0, label: `${hours}h waiting`, isOverdue: false, isAging: false };
  }
  return { days: 0, label: "New submission", isOverdue: false, isAging: false };
};

const formatShortDate = (dateStr) => {
  if (!dateStr) return "TBD";
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const SafeThumbnail = ({ src, alt, fallbackText, className = "", roundedClass = "rounded-xl" }) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`${className} ${roundedClass} bg-[#0f4c3a] flex items-center justify-center text-white font-extrabold shrink-0`}
        aria-hidden="true"
      >
        {(fallbackText || "V").charAt(0).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || "Thumbnail"}
      onError={() => setHasError(true)}
      className={`${className} ${roundedClass} object-cover border border-[#e5e1d7] shrink-0`}
    />
  );
};

const AdminDashboard = () => {
  const { user } = useAuth();
  const [rangePreset, setRangePreset] = useState("all");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const { data: profile } = useQuery({
    queryKey: ["profile", user?._id],
    queryFn: getProfile,
    enabled: Boolean(user),
    staleTime: 5 * 60 * 1000,
  });

  const customDateError = useMemo(() => {
    if (rangePreset !== "custom") return "";
    if (customStart && customEnd && new Date(customStart) > new Date(customEnd)) {
      return "Start date cannot be later than end date.";
    }
    return "";
  }, [rangePreset, customStart, customEnd]);

  const queryParams = useMemo(() => {
    if (rangePreset === "custom") {
      return {
        range: "custom",
        startDate: customStart || undefined,
        endDate: customEnd || undefined,
      };
    }
    return { range: rangePreset };
  }, [rangePreset, customStart, customEnd]);

  const isQueryEnabled = rangePreset !== "custom" || (!customDateError && Boolean(customStart || customEnd));

  const {
    data: analytics,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["adminAnalytics", queryParams],
    queryFn: () => getAnalytics(queryParams),
    enabled: isQueryEnabled,
    placeholderData: (previousData) => previousData,
  });

  const adminDisplayName = (profile?.name || user?.name || "Admin").trim();
  const isSuperAdmin = (profile?.adminLevel || user?.adminLevel) === "super_admin";
  const activeRangeLabel = DATE_RANGE_OPTIONS.find((opt) => opt.value === rangePreset)?.label || "All Time";

  const handleManualRefresh = async () => {
    const result = await refetch();
    if (result.isSuccess) {
      toast.success("Dashboard metrics refreshed");
    } else if (result.isError) {
      toast.error("Failed to refresh dashboard data");
    }
  };

  if (isLoading && !analytics) {
    return (
      <DashboardLayout>
        <div className="max-w-7xl mx-auto space-y-6 pb-12" aria-busy="true" aria-label="Loading admin dashboard">
          <div className="h-44 rounded-2xl bg-[#fffdf8] border border-[#e5e1d7] animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-36 rounded-2xl bg-[#fffdf8] border border-[#e5e1d7] animate-pulse" />
            ))}
          </div>
          <div className="h-56 rounded-2xl bg-[#fffdf8] border border-[#e5e1d7] animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 h-80 rounded-2xl bg-[#fffdf8] border border-[#e5e1d7] animate-pulse" />
            <div className="h-80 rounded-2xl bg-[#fffdf8] border border-[#e5e1d7] animate-pulse" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="max-w-xl mx-auto my-12 bg-[#fffdf8] border border-rose-200 rounded-2xl p-8 text-center shadow-sm space-y-4">
          <div className="inline-flex p-4 bg-rose-50 rounded-full text-rose-600">
            <AlertCircle className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">Unable to load Admin Overview</h2>
          <p className="text-slate-500 text-sm max-w-md mx-auto">
            {error.response?.data?.message || error.message || "An error occurred while fetching live platform analytics."}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0f4c3a] hover:bg-[#0b3a2c] text-white text-sm font-bold shadow-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] focus-visible:ring-offset-2"
          >
            <RotateCw className="w-4 h-4" />
            Retry Loading
          </button>
        </div>
      </DashboardLayout>
    );
  }

  // Real metrics with safe defaults
  const totalVolunteers = analytics?.totalVolunteers ?? 0;
  const openEvents = analytics?.openEvents ?? 0;
  const closedEvents = analytics?.closedEvents ?? 0;
  const totalEvents = analytics?.totalEvents ?? 0;
  const pendingApplications = analytics?.pendingApplications ?? 0;
  const pendingAdminRequests = analytics?.pendingAdminRequests ?? 0;
  const totalApplications = analytics?.totalApplications ?? 0;
  const approvedApplications = analytics?.approvedApplications ?? 0;
  const allTimeApplications = analytics?.allTimeApplications ?? totalApplications;
  const approvalRate = analytics?.approvalRate ?? 0;

  const monthlyGrowthMeta = analytics?.monthlyGrowthMeta || {
    percentage: analytics?.monthlyGrowth ?? 0,
    status: "no_activity",
    isNewBaseline: false,
    hasPreviousData: false,
    currentCount: 0,
    previousCount: 0,
    comparisonLabel: "vs prev month",
  };

  const monthlyApplications = analytics?.monthlyApplications || [];
  const applicationStatus = analytics?.applicationStatus || [];
  const categoryStats = analytics?.categoryStats || [];
  const activeVolunteers = analytics?.activeVolunteers || [];
  const topEvents = analytics?.topEvents || [];
  const pendingQueue = analytics?.pendingQueue || [];
  const recentApplications = analytics?.recentApplications || [];

  const maxCategoryApps = Math.max(...categoryStats.map((c) => c.applicationsCount || 0), 1);

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-7 pb-12 text-left">
        {/* Personalized Admin Overview Header */}
        <section className="rounded-2xl bg-gradient-to-br from-[#fffdf8] via-[#faf6eb] to-[#eef5ee] border border-[#e5e1d7] p-6 sm:p-7 shadow-[0_6px_24px_rgba(16,42,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold text-slate-700 tracking-tight">VolunteerHub Admin</span>
            <div className="flex items-center gap-2">
              {pendingAdminRequests > 0 && (
                <Link
                  to="/admin/requests"
                  className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors"
                >
                  {pendingAdminRequests} admin {pendingAdminRequests === 1 ? "request" : "requests"}
                </Link>
              )}
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#dcf2e4] text-[#0f5c45] border border-[#b8e2c7]">
                <ShieldCheck className="w-3.5 h-3.5" />
                {isSuperAdmin ? "Super Admin" : "Admin"}
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-col xl:flex-row xl:items-end justify-between gap-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0d3b2e]">
                {getTimeGreeting()}, {adminDisplayName}! <span aria-hidden="true">👋</span>
              </h1>
              <p className="text-slate-600 text-sm sm:text-base mt-1">
                Here&apos;s your platform overview.
                {rangePreset !== "all" && (
                  <span className="ml-1.5 text-xs font-semibold text-[#0f766e]">
                    (Filtered: {activeRangeLabel})
                  </span>
                )}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  to="/admin/events/create"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-[#0f4c3a] hover:bg-[#0b3a2c] rounded-xl shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] focus-visible:ring-offset-2"
                >
                  <Plus className="w-4 h-4" />
                  Create Event
                </Link>
                <Link
                  to="/admin/reports"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-[#0f4c3a] bg-white hover:bg-[#faf8f2] border border-[#ddd7c8] rounded-xl shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] focus-visible:ring-offset-2"
                >
                  View Reports
                </Link>
              </div>
            </div>

            {/* Working Date Range Selector & Refresh */}
            <div className="flex flex-col items-stretch sm:items-end gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 bg-white border border-[#ddd7c8] rounded-xl px-3 py-2 shadow-xs">
                  <CalendarRange className="w-4 h-4 text-[#0f766e] shrink-0" />
                  <label htmlFor="dashboard-date-range" className="sr-only">
                    Select analytics date range
                  </label>
                  <select
                    id="dashboard-date-range"
                    value={rangePreset}
                    onChange={(e) => setRangePreset(e.target.value)}
                    className="bg-transparent text-xs sm:text-sm font-bold text-slate-700 focus:outline-none cursor-pointer !shadow-none !border-none"
                  >
                    {DATE_RANGE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleManualRefresh}
                  disabled={isFetching}
                  aria-label="Refresh dashboard data"
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-[#faf8f2] border border-[#ddd7c8] rounded-xl text-xs sm:text-sm font-bold text-slate-700 shadow-xs transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                >
                  <RotateCw className={`w-4 h-4 text-[#0f766e] ${isFetching ? "animate-spin" : ""}`} />
                  <span className="hidden sm:inline">{isFetching ? "Updating..." : "Refresh"}</span>
                </button>
              </div>

              {rangePreset === "custom" && (
                <div className="flex flex-wrap items-center gap-2 bg-white/90 border border-[#ddd7c8] rounded-xl p-2">
                  <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                    From
                    <input
                      type="date"
                      value={customStart}
                      onChange={(e) => setCustomStart(e.target.value)}
                      className="px-2 py-1 text-xs rounded-lg border border-[#ddd7c8] bg-[#faf8f2]"
                    />
                  </label>
                  <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                    To
                    <input
                      type="date"
                      value={customEnd}
                      onChange={(e) => setCustomEnd(e.target.value)}
                      className="px-2 py-1 text-xs rounded-lg border border-[#ddd7c8] bg-[#faf8f2]"
                    />
                  </label>
                  {customDateError && (
                    <span className="text-[11px] font-bold text-rose-600 px-1">{customDateError}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Actionable Real-Data KPI Cards (4 Core Metrics) */}
        <section aria-label="Key platform metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
          <Link
            to="/volunteers"
            className="bg-[#fffdf8] p-5 sm:p-6 rounded-2xl border border-[#e5e1d7] shadow-[0_6px_20px_rgba(16,42,42,0.03)] hover:border-[#0f766e]/40 hover:-translate-y-0.5 transition-all flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Total Volunteers</p>
                <h2 className="text-3xl font-black text-[#102a2a] mt-2">{totalVolunteers}</h2>
              </div>
              <span className="w-11 h-11 rounded-xl bg-[#e8f5ee] text-[#0f766e] grid place-items-center shrink-0">
                <Users className="w-5 h-5" />
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500 mt-4">Registered volunteer accounts</p>
          </Link>

          <Link
            to="/admin/events"
            className="bg-[#fffdf8] p-5 sm:p-6 rounded-2xl border border-[#e5e1d7] shadow-[0_6px_20px_rgba(16,42,42,0.03)] hover:border-[#0f766e]/40 hover:-translate-y-0.5 transition-all flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Open Events</p>
                <h2 className="text-3xl font-black text-[#102a2a] mt-2">{openEvents}</h2>
              </div>
              <span className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 grid place-items-center shrink-0">
                <Calendar className="w-5 h-5" />
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500 mt-4">
              {totalEvents} total campaigns ({closedEvents} closed)
            </p>
          </Link>

          <Link
            to="/admin/applications?status=pending"
            className={`bg-[#fffdf8] p-5 sm:p-6 rounded-2xl border shadow-[0_6px_20px_rgba(16,42,42,0.03)] hover:-translate-y-0.5 transition-all flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] ${
              pendingApplications > 0
                ? "border-amber-200 hover:border-amber-400"
                : "border-[#e5e1d7] hover:border-[#0f766e]/40"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Pending Applications</p>
                <h2 className={`text-3xl font-black mt-2 ${pendingApplications > 0 ? "text-amber-700" : "text-[#102a2a]"}`}>
                  {pendingApplications}
                </h2>
              </div>
              <span
                className={`w-11 h-11 rounded-xl grid place-items-center shrink-0 ${
                  pendingApplications > 0 ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-700"
                }`}
              >
                <Clock className="w-5 h-5" />
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500 mt-4 flex items-center justify-between">
              <span>{pendingApplications > 0 ? "Awaiting admin review" : "Review queue is clear"}</span>
              <ArrowRight className="w-3.5 h-3.5 text-amber-600" />
            </p>
          </Link>

          <Link
            to="/admin/applications"
            className="bg-[#fffdf8] p-5 sm:p-6 rounded-2xl border border-[#e5e1d7] shadow-[0_6px_20px_rgba(16,42,42,0.03)] hover:border-[#0f766e]/40 hover:-translate-y-0.5 transition-all flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Total Applications</p>
                <h2 className="text-3xl font-black text-[#102a2a] mt-2">{totalApplications}</h2>
              </div>
              <span className="w-11 h-11 rounded-xl bg-[#faf3e4] text-amber-700 grid place-items-center shrink-0">
                <FileText className="w-5 h-5" />
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500 mt-4">
              {rangePreset === "all"
                ? `${approvedApplications} of ${totalApplications} approved (${approvalRate}%)`
                : `In ${activeRangeLabel.toLowerCase()} (${allTimeApplications} all-time)`}
            </p>
          </Link>
        </section>

        {/* Prominent Pending Applications Review Queue (Sorted by Longest Wait) */}
        <section
          aria-labelledby="pending-queue-heading"
          className="bg-[#fffdf8] rounded-2xl border border-[#e5e1d7] shadow-[0_6px_20px_rgba(16,42,42,0.03)] overflow-hidden"
        >
          <div className="px-5 sm:px-6 py-5 border-b border-[#e5e1d7] bg-[#faf7ee] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-700 grid place-items-center shrink-0">
                <ClipboardList className="w-5 h-5" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id="pending-queue-heading" className="text-base sm:text-lg font-extrabold text-[#102a2a]">
                    Pending Review Queue
                  </h2>
                  {pendingApplications > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                      {pendingApplications} awaiting review
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sorted by longest waiting submission first so aging requests are never missed.
                </p>
              </div>
            </div>

            <Link
              to="/admin/applications?status=pending"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0f766e] hover:text-[#0b625c] self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] rounded-lg px-2 py-1"
            >
              Review all pending
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {pendingQueue.length === 0 ? (
            <div className="p-8 text-center flex flex-col items-center justify-center gap-2">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 grid place-items-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">All caught up!</p>
              <p className="text-xs text-slate-500 max-w-md">
                There are no pending volunteer applications awaiting your review right now.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#efece2]">
              {pendingQueue.map((item) => {
                const ev = item.event;
                const oldestRef = item.oldestSubmittedAt || item.latestSubmittedAt;
                const waitStats = getWaitStats(oldestRef);
                const reviewUrl = `/admin/applications?status=pending&eventId=${ev?._id}&event=${encodeURIComponent(
                  ev?.title || ""
                )}`;
                return (
                  <div
                    key={ev?._id}
                    className={`px-5 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#faf8f2] transition-colors ${
                      waitStats.isOverdue
                        ? "border-l-4 border-l-amber-500 bg-amber-50/20"
                        : waitStats.isAging
                        ? "border-l-4 border-l-amber-300"
                        : ""
                    }`}
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-800 text-sm sm:text-base truncate">
                          {ev?.title || "Untitled Event"}
                        </h3>
                        {ev?.category && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#e8f5ee] text-[#0f766e]">
                            {ev.category}
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            waitStats.isOverdue
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : waitStats.isAging
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : "bg-[#faf8f2] text-slate-600 border-[#e5e1d7]"
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          {waitStats.label}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="w-3.5 h-3.5 text-slate-400" />
                          Latest submission: {formatShortDate(item.latestSubmittedAt)} ({formatTimeAgo(item.latestSubmittedAt)})
                        </span>
                        {ev?.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {ev.location}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200/90">
                        {item.pendingCount} pending
                      </span>
                      <Link
                        to={reviewUrl}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#0f4c3a] hover:bg-[#0b3a2c] text-white shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] focus-visible:ring-offset-2"
                      >
                        Review Applications
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Charts Row: Monthly Application Submissions & Status Distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          <div className="lg:col-span-2 bg-[#fffdf8] p-5 sm:p-6 rounded-2xl border border-[#e5e1d7] shadow-[0_6px_20px_rgba(16,42,42,0.03)] flex flex-col">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-6">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#102a2a]">Monthly Application Submissions</h2>
                <p className="text-slate-500 text-xs mt-0.5">
                  Application volume over time{rangePreset !== "all" ? ` (${activeRangeLabel})` : ""}.
                </p>
              </div>

              {/* Accurate Period Growth Indicator (Never misleading -100% or 100%) */}
              <div className="self-start">
                {monthlyGrowthMeta.status === "month_in_progress" ? (
                  <span
                    title={`0 submissions so far in ${monthlyGrowthMeta.currentPeriodLabel || "current month"} compared to ${monthlyGrowthMeta.previousCount} in ${monthlyGrowthMeta.previousPeriodLabel || "last month"}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#faf8f2] text-slate-700 border border-[#e5e1d7]"
                  >
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    0 in {monthlyGrowthMeta.currentPeriodLabel || "this month"} so far ({monthlyGrowthMeta.previousCount} in{" "}
                    {monthlyGrowthMeta.previousPeriodLabel || "prev mo"})
                  </span>
                ) : monthlyGrowthMeta.status === "new_baseline" ? (
                  <span
                    title="Previous period had 0 applications, so percentage change is undefined"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    {monthlyGrowthMeta.currentCount} in period (0 prior)
                  </span>
                ) : monthlyGrowthMeta.status === "comparable" ? (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                      monthlyGrowthMeta.percentage >= 0
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-rose-50 text-rose-700 border-rose-200"
                    }`}
                  >
                    {monthlyGrowthMeta.percentage >= 0 ? (
                      <TrendingUp className="w-3.5 h-3.5" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5" />
                    )}
                    {monthlyGrowthMeta.percentage >= 0 ? "+" : ""}
                    {monthlyGrowthMeta.percentage}% {monthlyGrowthMeta.comparisonLabel || "vs prev period"}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#faf8f2] text-slate-500 border border-[#e5e1d7]">
                    No submissions in comparison window
                  </span>
                )}
              </div>
            </div>

            <div className="h-[290px] w-full flex-1">
              {monthlyApplications.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 text-sm bg-[#faf8f2] rounded-xl border border-dashed border-[#e5e1d7]">
                  <BarChart3 className="w-8 h-8 text-slate-300 mb-2" />
                  <p className="font-semibold text-slate-500">No application trend data in this range</p>
                  <p className="text-xs text-slate-400 mt-0.5">Try expanding your date filter or check back after new signups.</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyApplications} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="vhApplicationsFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0f766e" stopOpacity={0.24} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ece8dd" vertical={false} />
                    <XAxis dataKey="month" stroke="#6b7f7f" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis allowDecimals={false} stroke="#6b7f7f" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#102a2a",
                        border: "none",
                        borderRadius: "12px",
                        boxShadow: "0 10px 15px -3px rgba(16, 42, 42, 0.2)",
                        color: "#fff",
                      }}
                      itemStyle={{ color: "#a7f3d0" }}
                      labelStyle={{ fontWeight: "bold", color: "#fff", marginBottom: "4px" }}
                    />
                    <Area
                      type="monotone"
                      dataKey="applications"
                      name="Applications"
                      stroke="#0f766e"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#vhApplicationsFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Status Distribution & Verified Approval Rate */}
          <div className="bg-[#fffdf8] p-5 sm:p-6 rounded-2xl border border-[#e5e1d7] shadow-[0_6px_20px_rgba(16,42,42,0.03)] flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#102a2a]">Status Distribution</h2>
                  <p className="text-slate-500 text-xs mt-0.5">Decisions breakdown in selected range.</p>
                </div>
                <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-[#e8f5ee] text-[#0f766e] shrink-0">
                  {approvalRate}% approved
                </span>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-[11px] font-bold text-slate-500 mb-1.5">
                  <span>Approval Rate</span>
                  <span className="text-[#0f766e]">
                    {approvedApplications}/{totalApplications} ({approvalRate}%)
                  </span>
                </div>
                <div className="h-2 w-full bg-[#efece2] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0f766e] rounded-full transition-all duration-500"
                    style={{ width: `${approvalRate}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="h-[200px] w-full flex items-center justify-center relative my-3">
              {applicationStatus.length === 0 ? (
                <div className="text-slate-400 text-sm text-center">No application status data in range</div>
              ) : (
                <>
                  <div className="absolute flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-2xl font-black text-[#102a2a]">{totalApplications}</span>
                    <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">In Range</span>
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={applicationStatus}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={80}
                        paddingAngle={4}
                      >
                        {applicationStatus.map((entry, index) => (
                          <Cell
                            key={`cell-${entry.name}-${index}`}
                            fill={STATUS_COLORS[entry.name] || "#0f766e"}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#102a2a",
                          border: "none",
                          borderRadius: "12px",
                          color: "#fff",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              {["Approved", "Pending", "Rejected"].map((label) => {
                const match = applicationStatus.find((s) => s.name === label);
                const value = match?.value ?? 0;
                const color = STATUS_COLORS[label];
                return (
                  <div
                    key={label}
                    className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-[#faf8f2] border border-[#ece8dd]"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                      <span className="text-[11px] font-bold text-slate-600">{label}</span>
                    </div>
                    <span className="text-sm font-black text-[#102a2a] mt-0.5">{value}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Categories, Event Performance & Top Applicants */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {/* Dynamic Event Categories */}
          <div className="bg-[#fffdf8] p-5 sm:p-6 rounded-2xl border border-[#e5e1d7] shadow-[0_6px_20px_rgba(16,42,42,0.03)] flex flex-col">
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 bg-[#e8f5ee] rounded-lg text-[#0f766e]">
                <Layers className="w-4 h-4" />
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-[#102a2a]">Event Categories</h2>
            </div>
            <p className="text-slate-500 text-xs mb-6">
              Dynamic category breakdown across events and applications.
            </p>

            <div className="space-y-4 flex-1">
              {categoryStats.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-sm">No event categories found yet.</div>
              ) : (
                categoryStats.map((cat, idx) => {
                  const pct = Math.round(((cat.applicationsCount || 0) / maxCategoryApps) * 100);
                  const barColor = CATEGORY_BAR_CLASSES[idx % CATEGORY_BAR_CLASSES.length];

                  return (
                    <div key={cat.category} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-bold text-slate-700">{cat.category}</span>
                        <div className="text-xs text-slate-500">
                          <span className="font-bold text-[#102a2a]">{cat.applicationsCount}</span> apps
                          <span className="mx-1.5">•</span>
                          <span className="font-bold text-[#102a2a]">{cat.eventCount}</span> events
                        </div>
                      </div>
                      <div className="h-2 w-full bg-[#efece2] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barColor} transition-all duration-500`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Event Performance with Safe Thumbnail Fallback */}
          <div className="bg-[#fffdf8] p-5 sm:p-6 rounded-2xl border border-[#e5e1d7] shadow-[0_6px_20px_rgba(16,42,42,0.03)] flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-amber-50 rounded-lg text-amber-700">
                  <Award className="w-4 h-4" />
                </span>
                <h2 className="text-base sm:text-lg font-extrabold text-[#102a2a]">Event Performance</h2>
              </div>
              <Link
                to="/admin/events"
                className="text-xs font-bold text-[#0f766e] hover:text-[#0b625c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] rounded"
              >
                All events
              </Link>
            </div>
            <p className="text-slate-500 text-xs mb-5">Events with the highest application volume.</p>

            <div className="divide-y divide-[#efece2] flex-1">
              {topEvents.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-sm">No event applications in this period.</div>
              ) : (
                topEvents.map((item) => {
                  const e = item.event;
                  return (
                    <Link
                      key={e?._id}
                      to={`/events/${e?._id}`}
                      className="py-3.5 flex items-center justify-between gap-3 group hover:bg-[#faf8f2] -mx-2 px-2 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <SafeThumbnail
                          src={e?.image}
                          alt={e?.title}
                          fallbackText={e?.title || "E"}
                          className="w-10 h-10 text-xs"
                          roundedClass="rounded-xl"
                        />
                        <div className="min-w-0">
                          <h3 className="font-bold text-slate-800 text-sm truncate group-hover:text-[#0f766e] transition-colors">
                            {e?.title || "Event"}
                          </h3>
                          <span className="text-xs text-slate-500 block truncate mt-0.5">
                            {e?.category} • {formatShortDate(e?.eventDate)}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold bg-[#faf8f2] text-slate-700 border border-[#e5e1d7]">
                          {item.applicationCount} apps
                        </span>
                        <span className="block text-[10px] font-bold text-emerald-700 mt-0.5">
                          {item.approvedCount} approved
                        </span>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </div>

          {/* Top Applicants (Grouped by unique user ID + links to Volunteer Profile modal) */}
          <div className="bg-[#fffdf8] p-5 sm:p-6 rounded-2xl border border-[#e5e1d7] shadow-[0_6px_20px_rgba(16,42,42,0.03)] flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-emerald-50 rounded-lg text-emerald-700">
                  <UserCheck className="w-4 h-4" />
                </span>
                <h2 className="text-base sm:text-lg font-extrabold text-[#102a2a]">Top Applicants</h2>
              </div>
              <Link
                to="/volunteers"
                className="text-xs font-bold text-[#0f766e] hover:text-[#0b625c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] rounded"
              >
                Directory
              </Link>
            </div>
            <p className="text-slate-500 text-xs mb-5">Unique volunteers ranked by application submissions.</p>

            <div className="divide-y divide-[#efece2] flex-1">
              {activeVolunteers.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-sm">
                  No volunteer application records in range.
                </div>
              ) : (
                activeVolunteers.map((item) => {
                  const u = item.user;
                  const approvalPct = item.applicationCount
                    ? Math.round((item.approvedCount / item.applicationCount) * 100)
                    : 0;

                  return (
                    <Link
                      key={u?._id}
                      to={`/volunteers?volunteerId=${u?._id}`}
                      className="py-3.5 flex items-center justify-between gap-3 group hover:bg-[#faf8f2] -mx-2 px-2 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <SafeThumbnail
                          src={u?.profileImage}
                          alt={u?.name}
                          fallbackText={u?.name || "V"}
                          className="w-10 h-10 text-xs"
                          roundedClass="rounded-full"
                        />
                        <div className="min-w-0">
                          <h3 className="font-bold text-slate-800 text-sm truncate group-hover:text-[#0f766e] transition-colors">
                            {u?.name || "Volunteer"}
                          </h3>
                          <span className="text-[11px] text-slate-400 block truncate">{u?.email}</span>
                          <span className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                            {u?.city && (
                              <>
                                <MapPin className="w-3 h-3 shrink-0" />
                                <span className="truncate">{u.city}</span> •{" "}
                              </>
                            )}
                            {item.applicationCount} submitted
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                            approvalPct >= 70
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : approvalPct >= 40
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-[#faf8f2] text-slate-600 border-[#e5e1d7]"
                          }`}
                        >
                          {approvalPct}% approved
                        </span>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Recent Application Activity (No horizontal clipping) & Quick Actions */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
          <div className="xl:col-span-2 bg-[#fffdf8] p-5 sm:p-6 rounded-2xl border border-[#e5e1d7] shadow-[0_6px_20px_rgba(16,42,42,0.03)] flex flex-col min-w-0">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="p-1.5 bg-[#e8f5ee] rounded-lg text-[#0f766e] shrink-0">
                  <Activity className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#102a2a] truncate">
                    Recent Application Activity
                  </h2>
                  <p className="text-xs text-slate-500 truncate">Latest volunteer submissions across campaigns.</p>
                </div>
              </div>
              <Link
                to="/admin/applications"
                className="text-[#0f766e] hover:text-[#0b625c] text-xs font-bold flex items-center gap-1 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] rounded"
              >
                Manage applications
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {recentApplications.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-sm bg-[#faf8f2] rounded-xl border border-dashed border-[#e5e1d7]">
                No application activity found in this period.
              </div>
            ) : (
              <>
                {/* Mobile Stacked Cards */}
                <div className="md:hidden space-y-3">
                  {recentApplications.map((app) => (
                    <div
                      key={app._id}
                      className="p-4 rounded-xl bg-[#faf8f2] border border-[#e5e1d7] space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          to={`/volunteers?volunteerId=${app.volunteer?._id}`}
                          className="flex items-center gap-2.5 min-w-0 hover:opacity-80"
                        >
                          <SafeThumbnail
                            src={app.volunteer?.profileImage}
                            alt={app.volunteer?.name}
                            fallbackText={app.volunteer?.name || "V"}
                            className="w-8 h-8 text-xs"
                            roundedClass="rounded-full"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-slate-800 truncate">
                              {app.volunteer?.name || "Volunteer"}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">{app.volunteer?.email}</p>
                          </div>
                        </Link>
                        <StatusBadge status={app.status} />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-600 pt-1.5 border-t border-[#e5e1d7]">
                        <span className="font-semibold truncate">{app.event?.title || "Event"}</span>
                        <span className="text-slate-400 shrink-0">{formatTimeAgo(app.appliedAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table with Fixed Column Proportions (Zero Horizontal Clipping) */}
                <div className="hidden md:block w-full overflow-hidden">
                  <table className="w-full table-fixed text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#e5e1d7] text-slate-500 text-xs font-bold uppercase tracking-wider">
                        <th className="py-3 pr-3 w-[36%]">Volunteer</th>
                        <th className="py-3 px-3 w-[32%]">Event</th>
                        <th className="py-3 px-3 w-[15%]">Submitted</th>
                        <th className="py-3 pl-3 w-[17%] text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#efece2] text-sm">
                      {recentApplications.map((app) => (
                        <tr key={app._id} className="hover:bg-[#faf8f2] transition-colors">
                          <td className="py-3 pr-3 min-w-0">
                            <Link
                              to={`/volunteers?volunteerId=${app.volunteer?._id}`}
                              className="flex items-center gap-2.5 min-w-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] rounded-lg"
                            >
                              <SafeThumbnail
                                src={app.volunteer?.profileImage}
                                alt={app.volunteer?.name}
                                fallbackText={app.volunteer?.name || "V"}
                                className="w-8 h-8 text-[11px]"
                                roundedClass="rounded-full"
                              />
                              <div className="min-w-0">
                                <span className="font-bold text-slate-800 group-hover:text-[#0f766e] block truncate transition-colors">
                                  {app.volunteer?.name || "Volunteer"}
                                </span>
                                <span className="text-[11px] text-slate-400 block truncate">
                                  {app.volunteer?.email}
                                </span>
                              </div>
                            </Link>
                          </td>
                          <td className="py-3 px-3 font-semibold text-slate-700 min-w-0">
                            <span className="block truncate" title={app.event?.title}>
                              {app.event?.title || "Event"}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-slate-500 text-xs whitespace-nowrap">
                            {formatTimeAgo(app.appliedAt)}
                          </td>
                          <td className="py-3 pl-3 text-right whitespace-nowrap">
                            <StatusBadge status={app.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {/* Quick Actions Panel */}
          <div className="bg-[#fffdf8] p-5 sm:p-6 rounded-2xl border border-[#e5e1d7] shadow-[0_6px_20px_rgba(16,42,42,0.03)] flex flex-col justify-between">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#102a2a] mb-1">Quick Actions</h2>
              <p className="text-slate-500 text-xs mb-6">Jump directly to common administration workflows.</p>

              <div className="grid grid-cols-2 gap-3.5">
                <Link
                  to="/admin/events/create"
                  className="p-4 rounded-2xl bg-[#faf8f2] border border-[#e5e1d7] hover:border-[#0f766e]/40 hover:bg-[#e8f5ee]/60 flex flex-col items-center justify-center gap-2 group transition-all text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                >
                  <span className="w-10 h-10 rounded-xl bg-[#0f4c3a] text-white grid place-items-center group-hover:scale-105 transition-transform">
                    <Plus className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-bold text-slate-800">Create Event</span>
                </Link>

                <Link
                  to="/admin/applications"
                  className="p-4 rounded-2xl bg-[#faf8f2] border border-[#e5e1d7] hover:border-amber-400/60 hover:bg-amber-50/70 flex flex-col items-center justify-center gap-2 group transition-all text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                >
                  <span className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 grid place-items-center group-hover:scale-105 transition-transform">
                    <ClipboardList className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-bold text-slate-800">Review Applications</span>
                </Link>

                <Link
                  to="/volunteers"
                  className="p-4 rounded-2xl bg-[#faf8f2] border border-[#e5e1d7] hover:border-emerald-400/60 hover:bg-emerald-50/70 flex flex-col items-center justify-center gap-2 group transition-all text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                >
                  <span className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 grid place-items-center group-hover:scale-105 transition-transform">
                    <UserCheck className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-bold text-slate-800">Manage Volunteers</span>
                </Link>

                <Link
                  to="/admin/reports"
                  className="p-4 rounded-2xl bg-[#faf8f2] border border-[#e5e1d7] hover:border-[#0f766e]/40 hover:bg-[#e8f5ee]/60 flex flex-col items-center justify-center gap-2 group transition-all text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                >
                  <span className="w-10 h-10 rounded-xl bg-[#e8f5ee] text-[#0f766e] grid place-items-center group-hover:scale-105 transition-transform">
                    <BarChart3 className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-bold text-slate-800">View Reports</span>
                </Link>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#e5e1d7] flex items-center justify-between text-xs text-slate-500">
              <Link
                to="/admin/admins"
                className="font-semibold hover:text-[#0f766e] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] rounded"
              >
                Manage Admins
              </Link>
              <Link
                to="/"
                className="flex items-center gap-1 font-semibold hover:text-[#0f766e] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] rounded"
              >
                Public Site
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
