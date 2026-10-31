import { useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LayoutDashboard, CalendarDays, FileText, Plus, UserRound } from "lucide-react";

const DashboardLayout = ({ children }) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();
  const navItems = user?.role === "admin" ? [
    { label: "Home", path: "/admin/dashboard", icon: LayoutDashboard },
    { label: "Events", path: "/events", icon: CalendarDays },
    { label: "Create", path: "/admin/events/create", icon: Plus },
    { label: "Apps", path: "/admin/applications", icon: FileText },
    { label: "Profile", path: "/profile", icon: UserRound },
  ] : [
    { label: "Home", path: "/dashboard", icon: LayoutDashboard },
    { label: "Events", path: "/events", icon: CalendarDays },
    { label: "Apps", path: "/applications", icon: FileText },
    { label: "Profile", path: "/profile", icon: UserRound },
  ];
  return (
    <div className="flex h-screen w-screen bg-[#f6f3ea] overflow-hidden">
      <Sidebar className="hidden md:flex" />
      {isMobileOpen && <div className="fixed inset-0 z-50 md:hidden"><div className="absolute inset-0 bg-[#102a2a]/50 backdrop-blur-sm" onClick={() => setIsMobileOpen(false)}/><div className="relative w-[280px] h-full shadow-2xl"><Sidebar onClose={() => setIsMobileOpen(false)} /></div></div>}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        <Navbar onMenuClick={() => setIsMobileOpen(true)} />
        <main className="p-4 sm:p-6 lg:p-8 flex-1 w-full overflow-y-auto min-w-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,.08),transparent_32%),radial-gradient(circle_at_bottom_left,rgba(245,158,11,.06),transparent_28%)]"><div className="max-w-[1400px] mx-auto">{children}</div></main>
        <div className="md:hidden border-t border-slate-200 bg-white/95 backdrop-blur-xl pb-safe flex items-center justify-around py-2 px-2 relative z-30 shadow-[0_-8px_24px_rgba(16,42,42,.05)]">
          {navItems.map(({label,path,icon:Icon}) => { const active = location.pathname === path; return <Link key={path} to={path} className={`flex flex-col items-center gap-1 py-1.5 px-4 rounded-xl text-[10px] font-bold ${active ? "text-[#0f766e] bg-emerald-50" : "text-slate-400"}`}><Icon size={18}/>{label}</Link>; })}
        </div>
      </div>
    </div>
  );
};
export default DashboardLayout;
