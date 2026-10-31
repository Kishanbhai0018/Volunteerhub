import { Link } from "react-router-dom";
import { CalendarDays, MapPin, Users } from "lucide-react";
import MatchBadge from "./MatchBadge";

const EventCard = ({ event }) => {
  const required = Number(event.requiredVolunteers || 0);
  const registered = Number(event.registeredCount || 0);
  const fill = required ? Math.min(100, Math.round((registered / required) * 100)) : 0;
  return (
    <article className="group bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden hover:-translate-y-1 hover:shadow-xl transition-all duration-300 text-left">
      <div className="relative overflow-hidden">
        <img src={event.image || "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=900&q=80"} alt={event.title} className="w-full h-48 object-cover group-hover:scale-[1.025] transition-transform duration-500" />
        <span className="absolute top-4 left-4 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur text-xs font-extrabold text-slate-700 shadow-sm">{event.category}</span>
        {event.matchScore !== undefined && <div className="absolute top-4 right-4"><MatchBadge score={event.matchScore} /></div>}
      </div>
      <div className="p-5">
        <h2 className="font-black text-lg tracking-tight text-slate-800 line-clamp-1">{event.title}</h2>
        <div className="mt-3 space-y-2 text-xs font-semibold text-slate-500">
          <span className="flex items-center gap-2"><MapPin className="w-4 h-4 text-[#0f766e]" />{event.location}</span>
          <span className="flex items-center gap-2"><CalendarDays className="w-4 h-4 text-[#0f766e]" />{new Date(event.eventDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
        <p className="text-sm text-slate-500 mt-3 line-clamp-2 leading-6">{event.description}</p>
        {event.matchedSkills?.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{event.matchedSkills.slice(0, 3).map(skill => <span key={skill} className="px-2 py-1 rounded-lg bg-emerald-50 text-[#0f766e] border border-emerald-100 text-[11px] font-bold">{skill}</span>)}</div>}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500"><span className="flex items-center gap-1.5"><Users className="w-4 h-4" />{registered}/{required || '—'} volunteers</span><span>{Math.max(0, required - registered)} spots left</span></div>
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2"><div className="h-full bg-[#0f766e] rounded-full" style={{ width: `${fill}%` }} /></div>
          <Link to={`/events/${event._id}`} className="mt-4 w-full inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-[#0f766e] hover:bg-[#0b625c] text-white text-sm font-extrabold shadow-sm transition-colors">View details</Link>
        </div>
      </div>
    </article>
  );
};
export default EventCard;
