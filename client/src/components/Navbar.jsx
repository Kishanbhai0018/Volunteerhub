import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Menu,
  Search,
  Bell,
  ChevronDown,
  X,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  LayoutDashboard,
  CalendarDays,
  Settings,
  Plus,
  FileText,
  Users,
  BarChart3,
  ShieldCheck,
  UserPlus,
  UserRound
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getAnalytics } from "../services/adminService";
import { getMyApplications } from "../services/applicationService";

const titleMap = {
  "/dashboard": ["Overview", "Your volunteering workspace"],
  "/events": ["Discover events", "Find opportunities that match your skills"],
  "/applications": ["My applications", "Track every application in one place"],
  "/profile": ["Profile & settings", "Keep your account up to date"],
  "/admin/dashboard": ["Admin overview", "Monitor activity, people, and impact"],
  "/admin/events": ["Manage events", "Audit, edit, and manage campaign listings"],
  "/admin/events/create": ["Create event", "Publish a new volunteering opportunity"],
  "/admin/applications": ["Applications", "Review and manage volunteer submissions"],
  "/volunteers": ["Volunteer directory", "Browse volunteers and application history"],
  "/admin/reports": ["Analytics & reports", "Turn platform activity into decisions"],
  "/admin/security-logs": ["Security logs", "Audit authentication and access events"],
  "/admin/requests": ["Admin requests", "Review pending administrator approvals"],
};

const getPageHeading = (pathname) => {
  if (titleMap[pathname]) return titleMap[pathname];
  if (pathname.startsWith("/admin/events/edit/")) {
    return ["Edit event", "Update campaign details and volunteer capacity"];
  }
  if (pathname.startsWith("/events/")) {
    return ["Event details", "View campaign schedule, skills, and capacity"];
  }
  return ["Workspace", "VolunteerHub"];
};

const Navbar = ({ onMenuClick }) => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [title, subtitle] = getPageHeading(location.pathname);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  const searchInputRef = useRef(null);
  const notifRef = useRef(null);

  const isAdmin = user?.role === "admin";

  // Reuse real cached analytics / applications data for the notification drawer
  const { data: adminAnalytics } = useQuery({
    queryKey: ["adminAnalytics", { range: "all" }],
    queryFn: () => getAnalytics({ range: "all" }),
    enabled: Boolean(user && isAdmin),
    staleTime: 60 * 1000,
  });

  const { data: myApplications = [] } = useQuery({
    queryKey: ["recentApplications", user?._id],
    queryFn: getMyApplications,
    enabled: Boolean(user && !isAdmin),
    staleTime: 60 * 1000,
  });

  const pendingQueue = adminAnalytics?.pendingQueue || [];
  const pendingCount = adminAnalytics?.pendingApplications || 0;
  const recentVolunteerApps = useMemo(() => myApplications.slice(0, 4), [myApplications]);

  const workspaceShortcuts = useMemo(() => {
    const common = [
      { label: "Browse Events", sub: "Discover open volunteer campaigns", path: "/events", icon: CalendarDays },
      { label: "Profile & Settings", sub: "Manage personal info & security", path: "/profile", icon: UserRound },
    ];

    if (isAdmin) {
      return [
        { label: "Admin Overview", sub: "KPIs, review queue & trends", path: "/admin/dashboard", icon: LayoutDashboard },
        { label: "Manage Events", sub: "Edit, close, or archive campaigns", path: "/admin/events", icon: Settings },
        { label: "Create Event", sub: "Launch a new campaign", path: "/admin/events/create", icon: Plus },
        { label: "Review Applications", sub: "Approve or reject pending applicants", path: "/admin/applications", icon: FileText },
        { label: "Volunteer Directory", sub: "Search volunteers by city & skills", path: "/volunteers", icon: Users },
        { label: "Analytics & Reports", sub: "Filter summaries & export CSV/PDF", path: "/admin/reports", icon: BarChart3 },
        { label: "Security Logs", sub: "Inspect auth & access audit trail", path: "/admin/security-logs", icon: ShieldCheck },
        { label: "Admin Requests", sub: "Approve pending admin signups", path: "/admin/requests", icon: UserPlus },
        ...common,
      ];
    }

    return [
      { label: "Volunteer Dashboard", sub: "Stats and recommended events", path: "/dashboard", icon: LayoutDashboard },
      { label: "My Applications", sub: "Check application statuses", path: "/applications", icon: FileText },
      ...common,
    ];
  }, [isAdmin]);

  const filteredShortcuts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return workspaceShortcuts;
    return workspaceShortcuts.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.sub.toLowerCase().includes(q) ||
        item.path.toLowerCase().includes(q)
    );
  }, [searchTerm, workspaceShortcuts]);

  // Global Cmd/Ctrl+K shortcut and Escape handling
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
        setIsNotificationsOpen(false);
      } else if (e.key === "Escape") {
        setIsSearchOpen(false);
        setIsNotificationsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 10);
    }
  }, [isSearchOpen]);

  // Close notification popover on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotificationsOpen(false);
      }
    };
    if (isNotificationsOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isNotificationsOpen]);

  const handleShortcutSelect = (path) => {
    setIsSearchOpen(false);
    setSearchTerm("");
    navigate(path);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (filteredShortcuts.length > 0) {
      handleShortcutSelect(filteredShortcuts[0].path);
    } else if (searchTerm.trim()) {
      handleShortcutSelect(`/events?search=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  const hasUnreadIndicator = isAdmin ? pendingCount > 0 : recentVolunteerApps.some((a) => a.status === "pending");

  return (
    <>
      <header className="min-h-[72px] bg-[#fffdf8]/95 backdrop-blur-xl border-b border-[#e5e1d7] sticky top-0 z-20 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onMenuClick}
            className="md:hidden w-10 h-10 rounded-xl hover:bg-emerald-50 grid place-items-center text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] cursor-pointer"
            aria-label="Open navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <p className="font-black text-slate-800 truncate">{title}</p>
            <p className="hidden sm:block text-xs text-slate-400 font-semibold mt-0.5 truncate">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Functional Workspace Quick Search Trigger */}
          <button
            type="button"
            onClick={() => {
              setIsSearchOpen(true);
              setIsNotificationsOpen(false);
            }}
            aria-label="Search workspace"
            className="hidden lg:flex items-center gap-2 px-3 h-10 w-64 rounded-xl bg-[#faf8f2] hover:bg-white border border-[#e5e1d7] hover:border-[#0f766e]/40 text-slate-500 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            <Search className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-semibold">Search workspace...</span>
            <kbd className="ml-auto text-[10px] font-bold text-slate-500 bg-white border border-[#e5e1d7] rounded px-1.5 py-0.5">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsSearchOpen(true);
              setIsNotificationsOpen(false);
            }}
            aria-label="Quick search"
            className="lg:hidden w-10 h-10 rounded-xl hover:bg-emerald-50 grid place-items-center text-slate-600 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            <Search className="w-4.5 h-4.5" />
          </button>

          {/* Functional Notifications Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setIsNotificationsOpen((prev) => !prev)}
              aria-expanded={isNotificationsOpen}
              aria-label={
                isAdmin
                  ? `Notifications (${pendingCount} pending applications)`
                  : "Notifications"
              }
              className="relative w-10 h-10 rounded-xl hover:bg-emerald-50 grid place-items-center text-slate-600 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
            >
              <Bell className="w-4.5 h-4.5" />
              {hasUnreadIndicator && (
                <span
                  className="absolute top-2 right-2 w-2 h-2 bg-amber-500 rounded-full ring-2 ring-white"
                  aria-hidden="true"
                />
              )}
            </button>

            {isNotificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#fffdf8] border border-[#e5e1d7] rounded-2xl shadow-xl overflow-hidden z-40 text-left">
                <div className="px-4 py-3 border-b border-[#e5e1d7] flex items-center justify-between bg-[#faf8f2]">
                  <div>
                    <p className="text-sm font-extrabold text-slate-800">
                      {isAdmin ? "Pending Review Alerts" : "Recent Applications"}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {isAdmin
                        ? `${pendingCount} pending ${pendingCount === 1 ? "application" : "applications"} awaiting review`
                        : "Latest updates on your submissions"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsNotificationsOpen(false)}
                    aria-label="Close notifications"
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-[#efece2]">
                  {isAdmin ? (
                    pendingQueue.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto mb-2" />
                        All caught up! No pending applications to review.
                      </div>
                    ) : (
                      pendingQueue.map((item) => (
                        <Link
                          key={item.event?._id}
                          to={`/admin/applications?status=pending&eventId=${item.event?._id}&event=${encodeURIComponent(item.event?.title || "")}`}
                          onClick={() => setIsNotificationsOpen(false)}
                          className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#faf8f2] transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate">
                              {item.event?.title || "Event Campaign"}
                            </p>
                            <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3 text-amber-600" />
                              Latest{" "}
                              {item.latestSubmittedAt
                                ? new Date(item.latestSubmittedAt).toLocaleDateString("en-US", {
                                    month: "short",
                                    day: "numeric"
                                  })
                                : "recently"}
                            </p>
                          </div>
                          <span className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200/80">
                            {item.pendingCount} pending
                          </span>
                        </Link>
                      ))
                    )
                  ) : recentVolunteerApps.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      <AlertCircle className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                      No application updates yet.
                    </div>
                  ) : (
                    recentVolunteerApps.map((app) => (
                      <Link
                        key={app._id}
                        to="/applications"
                        onClick={() => setIsNotificationsOpen(false)}
                        className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#faf8f2] transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">
                            {app.eventId?.title || "Volunteer Event"}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Applied {new Date(app.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold capitalize border ${
                            app.status === "approved"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : app.status === "rejected"
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          {app.status}
                        </span>
                      </Link>
                    ))
                  )}
                </div>

                <div className="px-4 py-2.5 border-t border-[#e5e1d7] bg-[#faf8f2]">
                  <Link
                    to={isAdmin ? "/admin/applications?status=pending" : "/applications"}
                    onClick={() => setIsNotificationsOpen(false)}
                    className="text-xs font-bold text-[#0f766e] hover:text-[#0b625c] flex items-center justify-center gap-1"
                  >
                    {isAdmin ? "Open Application Review Queue" : "View All My Applications"}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          <Link
            to="/profile"
            className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-emerald-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            {user?.profileImage ? (
              <img src={user.profileImage} alt={user.name} className="w-9 h-9 rounded-full object-cover" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-[#0f766e] text-white grid place-items-center font-black text-sm">
                {user?.name?.charAt(0) || "U"}
              </div>
            )}
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-sm font-extrabold text-slate-700">{user?.name || "User"}</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{user?.role || "volunteer"}</p>
            </div>
            <ChevronDown className="hidden sm:block w-4 h-4 text-slate-400" />
          </Link>
        </div>
      </header>

      {/* Functional Quick Search / Navigation Modal */}
      {isSearchOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#102a2a]/45 backdrop-blur-sm flex items-start justify-center pt-20 px-4"
          onClick={() => setIsSearchOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Quick workspace search"
        >
          <div
            className="w-full max-w-lg bg-[#fffdf8] border border-[#e5e1d7] rounded-2xl shadow-2xl overflow-hidden text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-3 px-4 py-3.5 border-b border-[#e5e1d7]">
              <Search className="w-4.5 h-4.5 text-[#0f766e] shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Jump to page or press Enter to search events..."
                className="flex-1 bg-transparent text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none !shadow-none !border-none"
              />
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                aria-label="Close search"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-[#faf8f2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>

            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {filteredShortcuts.length === 0 ? (
                <button
                  type="button"
                  onClick={() => handleShortcutSelect("/events")}
                  className="w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-emerald-50 text-left transition-colors cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-800">Browse Events Directory</p>
                    <p className="text-xs text-slate-500">No shortcut matched &ldquo;{searchTerm}&rdquo; — open Events to search listings</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#0f766e]" />
                </button>
              ) : (
                filteredShortcuts.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => handleShortcutSelect(item.path)}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-emerald-50/80 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-[#e8f5ee] text-[#0f766e] grid place-items-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-800 truncate">{item.label}</p>
                          <p className="text-xs text-slate-500 truncate">{item.sub}</p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
