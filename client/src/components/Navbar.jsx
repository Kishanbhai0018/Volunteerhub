import { Link, useLocation } from "react-router-dom";
import { Menu, Search, Bell, ChevronDown } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const titleMap = {
  "/dashboard": ["Overview", "Your volunteering workspace"],
  "/events": ["Discover events", "Find opportunities that match your skills"],
  "/applications": ["My applications", "Track every application in one place"],
  "/profile": ["Profile & settings", "Keep your volunteer profile up to date"],
  "/admin/dashboard": ["Admin overview", "Monitor activity, people, and impact"],
  "/admin/applications": ["Applications", "Review and manage volunteer submissions"],
  "/admin/reports": ["Analytics & reports", "Turn platform activity into decisions"],
  "/admin/events/create": ["Create event", "Publish a new volunteering opportunity"],
};

const Navbar = ({ onMenuClick }) => {
  const { user } = useAuth();
  const location = useLocation();
  const [title, subtitle] = titleMap[location.pathname] || ["Workspace", "VolunteerHub"];
  return (
    <header className="min-h-[72px] bg-[#fffdf8]/95 backdrop-blur-xl border-b border-slate-200/80 sticky top-0 z-20 px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button onClick={onMenuClick} className="md:hidden w-10 h-10 rounded-xl hover:bg-emerald-50 grid place-items-center text-slate-600" aria-label="Open navigation"><Menu className="w-5 h-5"/></button>
        <div className="min-w-0"><p className="font-black text-slate-800 truncate">{title}</p><p className="hidden sm:block text-xs text-slate-400 font-semibold mt-0.5 truncate">{subtitle}</p></div>
      </div>
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="hidden lg:flex items-center gap-2 px-3 h-10 w-64 rounded-xl bg-slate-50 border border-slate-200 text-slate-400"><Search className="w-4 h-4"/><span className="text-xs font-semibold">Search workspace...</span><kbd className="ml-auto text-[10px] border border-slate-200 rounded px-1.5 py-0.5">⌘K</kbd></div>
        <button className="relative w-10 h-10 rounded-xl hover:bg-emerald-50 grid place-items-center text-slate-500" aria-label="Notifications"><Bell className="w-4.5 h-4.5"/><span className="absolute top-2 right-2 w-1.5 h-1.5 bg-amber-500 rounded-full ring-2 ring-white"/></button>
        <Link to="/profile" className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-emerald-50/60">
          {user?.profileImage ? <img src={user.profileImage} alt={user.name} className="w-9 h-9 rounded-full object-cover"/> : <div className="w-9 h-9 rounded-full bg-[#0f766e] text-white grid place-items-center font-black text-sm">{user?.name?.charAt(0) || "U"}</div>}
          <div className="hidden sm:block text-left leading-tight"><p className="text-sm font-extrabold text-slate-700">{user?.name || "User"}</p><p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{user?.role || "volunteer"}</p></div>
          <ChevronDown className="hidden sm:block w-4 h-4 text-slate-400"/>
        </Link>
      </div>
    </header>
  );
};
export default Navbar;
