import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  Calendar, 
  Users, 
  FileText, 
  Award,
  RefreshCw, 
  Download 
} from "lucide-react";
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell 
} from "recharts";
import toast from "react-hot-toast";

import DashboardLayout from "../../layouts/DashboardLayout";
import StatCard from "../../components/StatCard";
import Loader from "../../components/Loader";
import { getSummaryReport, exportCSV, exportPDF } from "../../services/reportService";

const Reports = () => {
  const [statusFilter, setStatusFilter] = useState("");
  const [startDateFilter, setStartDateFilter] = useState("");
  const [endDateFilter, setEndDateFilter] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingPDF, setIsExportingPDF] = useState(false);

  const queryParams = {
    status: statusFilter && statusFilter !== "all" ? statusFilter : undefined,
    startDate: startDateFilter || undefined,
    endDate: endDateFilter || undefined,
  };

  const { data: report, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ["summaryReport", queryParams],
    queryFn: () => getSummaryReport(queryParams),
  });

  const validateDates = () => {
    if (startDateFilter && endDateFilter && new Date(startDateFilter) > new Date(endDateFilter)) {
      toast.error("Start date cannot be after end date.");
      return false;
    }
    return true;
  };

  const handleExportCSV = async () => {
    if (!validateDates()) return;
    let url;
    try {
      setIsExporting(true);
      const blob = await exportCSV(queryParams);
      url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download", 
        `applications-report-${statusFilter || "all"}-${new Date().toISOString().split("T")[0]}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("CSV export downloaded successfully");
    } catch (err) {
      console.error("CSV Export failed", err);
      toast.error(err.response?.data?.message || "Failed to export CSV report");
    } finally {
      if (url) window.URL.revokeObjectURL(url);
      setIsExporting(false);
    }
  };

  const handleExportPDF = async () => {
    if (!validateDates()) return;
    let url;
    try {
      setIsExportingPDF(true);
      const blob = await exportPDF(queryParams);
      url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `VolunteerHub-Report-${new Date().toISOString().split("T")[0]}.pdf`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Executive PDF report downloaded successfully");
    } catch (err) {
      console.error("PDF Export failed", err);
      toast.error(err.response?.data?.message || "Failed to export PDF report");
    } finally {
      if (url) window.URL.revokeObjectURL(url);
      setIsExportingPDF(false);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-[80vh] items-center justify-center">
          <Loader />
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="p-6 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-left">
          <h2 className="font-bold text-lg">Error Loading Reports</h2>
          <p>{error.message || "An unexpected error occurred while fetching reports."}</p>
        </div>
      </DashboardLayout>
    );
  }

  // Monthly trends data transformation
  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun", 
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];
  const trendChartData = (report?.monthlyApplications || []).map(item => {
    const monthIndex = item._id?.month - 1;
    const monthLabel = monthIndex >= 0 && monthIndex < 12 ? monthNames[monthIndex] : `Month ${item._id?.month}`;
    return {
      name: `${monthLabel} ${item._id?.year || ""}`,
      Applications: item.total
    };
  });

  // Application status data transformation
  const statusChartData = [
    { name: "Approved", value: report?.approvedApplications || 0, color: "#10b981" },
    { name: "Pending", value: report?.pendingApplications || 0, color: "#f59e0b" },
    { name: "Rejected", value: report?.rejectedApplications || 0, color: "#ef4444" }
  ].filter(item => item.value > 0);

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-8 text-left">
        {/* Print Styles */}
        <style dangerouslySetInnerHTML={{__html: `
          @media print {
            aside, nav, .print-hide, button, .no-print, .hidden, .md\\:block {
              display: none !important;
            }
            .flex-1 {
              padding: 0 !important;
              margin: 0 !important;
              background: white !important;
            }
            body {
              background: white !important;
              color: black !important;
            }
            .shadow-sm, .shadow-md {
              box-shadow: none !important;
              border: 1px solid #e2e8f0 !important;
            }
          }
        `}} />

        {/* Header Block with Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/80 pb-6 print-hide">
          <div>
            <span className="px-2.5 py-1 text-xs font-bold text-[#0f766e] bg-emerald-50 border border-emerald-100 rounded-full inline-flex items-center gap-1">
              Analytics Engine
            </span>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-2">Reports & Analytics</h1>
            <p className="text-slate-500 mt-1">Platform performance summaries, enrollment metrics, and official audit exports.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => refetch()}
              disabled={isRefetching}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-bold bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isRefetching ? "animate-spin text-[#0f766e]" : ""}`} />
              Refresh
            </button>
            <button
              onClick={handleExportCSV}
              disabled={isExporting}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-bold bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4 text-[#0f766e]" />
              {isExporting ? "Exporting CSV..." : "Export CSV"}
            </button>
            <button
              onClick={handleExportPDF}
              disabled={isExportingPDF}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold bg-[#0f766e] hover:bg-[#0b625c] text-white rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50"
            >
              <FileText className="w-4 h-4" />
              {isExportingPDF ? "Generating PDF..." : "Export PDF Report"}
            </button>
          </div>
        </div>

        {/* Global Filter Toolbar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3 print-hide">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Status Filter</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:bg-white cursor-pointer"
            >
              <option value="">All Applications</option>
              <option value="approved">Approved Only</option>
              <option value="pending">Pending Only</option>
              <option value="rejected">Rejected Only</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Start Date</label>
            <input
              type="date"
              value={startDateFilter}
              onChange={(e) => setStartDateFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">End Date</label>
            <input
              type="date"
              value={endDateFilter}
              onChange={(e) => setEndDateFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:bg-white"
            />
          </div>
        </div>

        {/* KPI Metrics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Events"
            value={report?.totalEvents || 0}
            icon={Calendar}
            color="blue"
          />
          <StatCard
            title="Total Volunteers"
            value={report?.totalVolunteers || 0}
            icon={Users}
            color="emerald"
          />
          <StatCard
            title="Filtered Applications"
            value={report?.totalApplications || 0}
            icon={FileText}
            color="amber"
          />
          <StatCard
            title="Approval Rate"
            value={`${report?.approvalRate || 0}%`}
            icon={Award}
            color="purple"
          />
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Monthly Trends */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
            <h2 className="text-base font-bold text-slate-800 mb-4">Application Trends Over Time</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendChartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #e2e8f0" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Applications"
                    stroke="#0f766e"
                    strokeWidth={3}
                    dot={{ fill: "#0f766e", r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Status Breakdown Pie */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
            <h2 className="text-base font-bold text-slate-800 mb-4">Application Breakdown</h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {statusChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-4 mt-2">
              {statusChartData.map((s) => (
                <div key={s.name} className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }}></span>
                  {s.name}: {s.value}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Top Events Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-slate-800 text-base">Top Performing Events in Range</h2>
            <span className="text-xs text-slate-400 font-semibold">Ranked by volume</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase font-bold text-slate-400">
                <tr>
                  <th className="px-6 py-3">Event Campaign</th>
                  <th className="px-6 py-3 text-right">Submissions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(report?.topEvents || []).map((ev, idx) => (
                  <tr key={ev._id?._id || idx} className="hover:bg-slate-50/50">
                    <td className="px-6 py-3.5 font-semibold text-slate-700">
                      {ev._id?.title || "Unknown Event"}
                    </td>
                    <td className="px-6 py-3.5 text-right font-bold text-[#0f766e]">
                      {ev.totalApplications}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Reports;
