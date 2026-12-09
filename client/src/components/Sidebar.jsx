import { useState } from "react";
import { LayoutDashboard, CalendarDays, FileText, Users, UserRound, LogOut, ShieldCheck, UserPlus, BarChart3, Plus, Settings, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ConfirmModal from "./ConfirmModal";

const Sidebar = ({ className = "", onClose }) => {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const isActive = (path) => location.pathname === path;
  const linkClass = (path) =>
    `group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] ${
      isActive(path)
        ? "bg-emerald-50 text-[#0f766e] shadow-sm border border-emerald-100"
        : "text-slate-600 hover:bg-emerald-50/70 hover:text-[#0f766e]"
    }`;
  const handleLinkClick = () => onClose?.();

  return (
    <aside className={`flex flex-col w-[264px] h-screen bg-[#fffdf8] text-slate-800 border-r border-[#e5e1d7] relative z-30 shrink-0 ${className}`}>
      <div className="h-[72px] px-5 border-b border-[#e5e1d7] flex items-center justify-between">
        <Link
          to={user?.role === "admin" ? "/admin/dashboard" : "/dashboard"}
          onClick={handleLinkClick}
          className="flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
        >
          <span className="w-9 h-9 rounded-xl bg-[#0f4c3a] text-white grid place-items-center shadow-lg shadow-black/10">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div>
            <p className="font-black tracking-tight leading-none">VolunteerHub</p>
            <p className="text-[10px] text-[#0f766e]/70 font-bold uppercase tracking-[.14em] mt-1">Workspace</p>
          </div>
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="md:hidden p-1.5 rounded-lg text-slate-500 hover:bg-emerald-50 hover:text-[#0f766e] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <nav className="px-3 py-5 flex-1 overflow-y-auto space-y-0.5">
        <p className="px-3 mb-2 text-[10px] uppercase tracking-[.16em] text-slate-400 font-black">Workspace</p>
        {user?.role !== "admin" ? (
          <Link to="/dashboard" onClick={handleLinkClick} className={linkClass("/dashboard")}><LayoutDashboard size={17} />Dashboard</Link>
        ) : (
          <Link to="/admin/dashboard" onClick={handleLinkClick} className={linkClass("/admin/dashboard")}><LayoutDashboard size={17} />Overview</Link>
        )}
        <Link to="/events" onClick={handleLinkClick} className={linkClass("/events")}><CalendarDays size={17} />Events</Link>
        {user?.role !== "admin" && <Link to="/applications" onClick={handleLinkClick} className={linkClass("/applications")}><FileText size={17} />My Applications</Link>}

        {user?.role === "admin" && (
          <>
            <p className="px-3 mt-6 mb-2 text-[10px] uppercase tracking-[.16em] text-slate-400 font-black">Administration</p>
            <Link to="/admin/events" onClick={handleLinkClick} className={linkClass("/admin/events")}><Settings size={17} />Manage Events</Link>
            <Link to="/admin/events/create" onClick={handleLinkClick} className={linkClass("/admin/events/create")}><Plus size={17} />Create Event</Link>
            <Link to="/admin/applications" onClick={handleLinkClick} className={linkClass("/admin/applications")}><FileText size={17} />Applications</Link>
            <Link to="/volunteers" onClick={handleLinkClick} className={linkClass("/volunteers")}><Users size={17} />Volunteers</Link>
            <Link to="/admin/reports" onClick={handleLinkClick} className={linkClass("/admin/reports")}><BarChart3 size={17} />Analytics & Reports</Link>
            <Link to="/admin/security-logs" onClick={handleLinkClick} className={linkClass("/admin/security-logs")}><ShieldCheck size={17} />Security Logs</Link>
            <Link to="/admin/requests" onClick={handleLinkClick} className={linkClass("/admin/requests")}><UserPlus size={17} />Admin Requests</Link>
          </>
        )}

        <p className="px-3 mt-6 mb-2 text-[10px] uppercase tracking-[.16em] text-slate-400 font-black">Account</p>
        <Link to="/profile" onClick={handleLinkClick} className={linkClass("/profile")}><UserRound size={17} />Profile & Settings</Link>
      </nav>

      <div className="p-3 border-t border-[#e5e1d7]">
        <div className="flex items-center gap-3 px-2 py-3">
          {user?.profileImage ? (
            <img src={user.profileImage} alt={user.name} className="w-9 h-9 rounded-full object-cover ring-2 ring-emerald-100" />
          ) : (
            <div className="w-9 h-9 rounded-full bg-[#0f4c3a] text-white grid place-items-center font-black text-sm">
              {user?.name?.charAt(0) || "U"}
            </div>
          )}
          <div className="truncate">
            <p className="font-bold text-sm truncate">{user?.name || "User"}</p>
            <p className="text-[11px] text-slate-500 capitalize">{user?.role || "volunteer"}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsConfirmOpen(true)}
          className="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl text-sm font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          <LogOut size={16} />Sign out
        </button>
      </div>
      <ConfirmModal
        isOpen={isConfirmOpen}
        title="Sign Out"
        message="Are you sure you want to sign out of your account?"
        confirmText="Sign Out"
        cancelText="Cancel"
        type="danger"
        onConfirm={() => {
          setIsConfirmOpen(false);
          handleLinkClick();
          logout();
        }}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </aside>
  );
};

export default Sidebar;
