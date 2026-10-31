const StatCard = ({ title, value, icon, color = "teal", trend }) => {
  const accents = {
    teal: "border-[#0f766e] bg-emerald-50 text-[#0f766e]",
    blue: "border-[#0f766e] bg-emerald-50 text-[#0f766e]",
    emerald: "border-emerald-500 bg-emerald-50 text-emerald-700",
    amber: "border-amber-500 bg-amber-50 text-amber-700",
    rose: "border-rose-500 bg-rose-50 text-rose-700",
  };
  const accent = accents[color] || accents.teal;
  return (
    <div className="group bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 text-left relative overflow-hidden">
      <div className="absolute top-0 right-0 w-20 h-20 rounded-bl-full bg-slate-50/80 group-hover:scale-110 transition-transform" />
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <h3 className="text-[11px] font-extrabold text-slate-400 uppercase tracking-[.11em]">{title}</h3>
          <p className="text-3xl font-black tracking-tight text-slate-800 mt-2">{value ?? 0}</p>
          {trend && <p className="text-xs font-bold text-emerald-600 mt-2">{trend}</p>}
        </div>
        {icon && <div className={`w-11 h-11 rounded-2xl border-l-4 grid place-items-center shrink-0 ${accent}`}>{icon}</div>}
      </div>
    </div>
  );
};
export default StatCard;
