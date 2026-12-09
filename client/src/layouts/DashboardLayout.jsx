import { useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LayoutDashboard, CalendarDays, FileText, BarChart3, Menu, UserRound } from "lucide-react";

const DashboardLayout = ({ children }) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();
  const isAdmin = user?.role === "admin";

  const navItems = isAdmin
    ? [
        { label: "Overview", path: "/admin/dashboard", icon: LayoutDashboard },
        { label: "Events", path: "/admin/events", icon: CalendarDays },
        { label: "Apps", path: "/admin/applications", icon: FileText },
        { label: "Reports", path: "/admin/reports", icon: BarChart3 },
      ]
    : [
        { label: "Home", path: "/dashboard", icon: LayoutDashboard },
        { label: "Events", path: "/events", icon: CalendarDays },
        { label: "Apps", path: "/applications", icon: FileText },
        { label: "Profile", path: "/profile", icon: UserRound },
      ];

  return (
    <div className="flex h-screen w-screen bg-[#f6f3ea] overflow-hidden">
      <Sidebar className="hidden md:flex" />
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          <div
            className="absolute inset-0 bg-[#102a2a]/50 backdrop-blur-sm"
            onClick={() => setIsMobileOpen(false)}
          />
          <div className="relative w-[280px] h-full shadow-2xl">
            <Sidebar onClose={() => setIsMobileOpen(false)} />
          </div>
        </div>
      )}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        <Navbar onMenuClick={() => setIsMobileOpen(true)} />
        <main className="p-4 sm:p-6 lg:p-8 flex-1 w-full overflow-y-auto min-w-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,.08),transparent_32%),radial-gradient(circle_at_bottom_left,rgba(245,158,11,.06),transparent_28%)]">
          <div className="max-w-[1400px] mx-auto">{children}</div>
        </main>

        {/* Responsive Mobile Bottom Navigation */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#e5e1d7] bg-[#fffdf8]/95 backdrop-blur-xl pb-safe flex items-center justify-around py-1.5 px-1 relative z-30 shadow-[0_-8px_24px_rgba(16,42,42,.05)]"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              location.pathname === item.path ||
              (item.path !== "/admin/dashboard" &&
                item.path !== "/dashboard" &&
                location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center gap-0.5 py-1.5 px-2.5 rounded-xl text-[10px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] ${
                  active ? "text-[#0f766e] bg-emerald-50" : "text-slate-500 hover:text-[#0f766e]"
                }`}
              >
                <Icon size={18} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setIsMobileOpen(true)}
              className="flex flex-col items-center gap-0.5 py-1.5 px-2.5 rounded-xl text-[10px] font-bold text-slate-500 hover:text-[#0f766e] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
              aria-label="Open full admin menu"
            >
              <Menu size={18} />
              <span>More</span>
            </button>
          )}
        </nav>
      </div>
    </div>
  );
};

export default DashboardLayout;
