import { Link } from "react-router-dom";
import { ArrowRight, Check, HeartHandshake, Sparkles, Users, CalendarDays, BarChart3, MapPin, ChevronRight } from "lucide-react";

const events = [
  { title: "Tree Plantation Drive", meta: "Ahmedabad · Dec 15", tag: "Environment", score: "92% match", image: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=900&q=80" },
  { title: "Teaching for All", meta: "Gandhinagar · Dec 18", tag: "Education", score: "85% match", image: "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=900&q=80" },
  { title: "Community Food Drive", meta: "Ahmedabad · Dec 20", tag: "Community", score: "78% match", image: "https://images.unsplash.com/photo-1593113630400-ea4288922497?auto=format&fit=crop&w=900&q=80" },
];

const Landing = () => (
  <div className="min-h-screen bg-[#fbfcfa] text-slate-900 overflow-x-hidden">
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-[#fbfcfa]/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 font-extrabold tracking-tight">
          <span className="w-9 h-9 rounded-xl bg-[#0f766e] text-white grid place-items-center shadow-lg shadow-teal-900/10"><HeartHandshake className="w-5 h-5" /></span>
          <span className="text-lg">Volunteer<span className="text-[#0f766e]">Hub</span></span>
        </Link>
        <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
          <a href="#how" className="hover:text-[#0f766e]">How it works</a>
          <a href="#events" className="hover:text-[#0f766e]">Opportunities</a>
          <a href="#impact" className="hover:text-[#0f766e]">Impact</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/login" className="hidden sm:inline-flex px-4 py-2 rounded-xl text-sm font-bold text-slate-700 hover:bg-white">Log in</Link>
          <Link to="/register" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0f766e] text-white text-sm font-bold shadow-lg shadow-teal-900/10 hover:bg-[#0b625c]">Get started <ArrowRight className="w-4 h-4" /></Link>
        </div>
      </div>
    </header>

    <main>
      <section className="relative pt-12 sm:pt-20 pb-16 px-5 sm:px-8">
        <div className="absolute -top-20 -right-24 w-80 h-80 rounded-full bg-emerald-100/60 blur-3xl pointer-events-none" />
        <div className="max-w-7xl mx-auto grid lg:grid-cols-[1.02fr_.98fr] gap-12 items-center">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-100 text-[#0f766e] text-xs font-extrabold tracking-wide">
              <Sparkles className="w-3.5 h-3.5" /> VOLUNTEERING, SIMPLIFIED
            </div>
            <h1 className="mt-6 text-5xl sm:text-6xl lg:text-7xl font-black tracking-[-0.055em] leading-[.98] max-w-3xl">
              Turn your time into <span className="text-[#0f766e]">real impact.</span>
            </h1>
            <p className="mt-6 text-lg leading-8 text-slate-600 max-w-2xl">Discover meaningful opportunities, match your skills to causes you care about, and manage every application from one calm, focused workspace.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#0f766e] text-white font-extrabold shadow-xl shadow-teal-900/15 hover:-translate-y-0.5 transition-transform">Start volunteering <ArrowRight className="w-4 h-4" /></Link>
              <Link to="/login" className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white border border-slate-200 text-slate-800 font-extrabold hover:border-emerald-200 hover:bg-emerald-50/30">Open workspace</Link>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-500">
              {['Skill-based matching', 'Application tracking', 'Admin analytics'].map(item => <span key={item} className="inline-flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-emerald-100 text-[#0f766e] grid place-items-center"><Check className="w-3 h-3" /></span>{item}</span>)}
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-5 bg-gradient-to-br from-emerald-100 via-transparent to-amber-100 rounded-[2.5rem] blur-2xl opacity-80" />
            <div className="relative rounded-[2rem] bg-white border border-slate-200 shadow-2xl shadow-slate-900/10 overflow-hidden">
              <img src="https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=1200&q=85" alt="Volunteers working together" className="w-full h-[430px] object-cover" />
              <div className="absolute left-5 right-5 bottom-5 grid sm:grid-cols-3 gap-3">
                {[
                  ['2,500+', 'Volunteers'],
                  ['120+', 'Opportunities'],
                  ['10K+', 'Lives impacted'],
                ].map(([v,l]) => <div key={l} className="bg-white/95 backdrop-blur-md border border-white rounded-2xl px-4 py-3 shadow-xl"><p className="text-xl font-black">{v}</p><p className="text-xs text-slate-500 font-semibold mt-0.5">{l}</p></div>)}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="impact" className="py-14 border-y border-slate-200/70 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[['120+', 'Events created', CalendarDays], ['2,500+', 'Active volunteers', Users], ['50+', 'Organizations', HeartHandshake], ['10K+', 'Lives impacted', Sparkles]].map(([value,label,Icon]) => <div key={label} className="flex items-center gap-4"><div className="w-11 h-11 rounded-2xl bg-emerald-50 text-[#0f766e] grid place-items-center"><Icon className="w-5 h-5" /></div><div><p className="text-2xl font-black tracking-tight">{value}</p><p className="text-xs text-slate-500 font-semibold mt-0.5">{label}</p></div></div>)}
        </div>
      </section>

      <section id="events" className="py-20 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-8">
            <div><p className="eyebrow">Explore opportunities</p><h2 className="section-title">Find something worth showing up for.</h2><p className="section-copy">Search by location, category, or skill and apply in a few clicks.</p></div>
            <Link to="/register" className="inline-flex items-center gap-1 text-sm font-extrabold text-[#0f766e]">Explore all <ChevronRight className="w-4 h-4" /></Link>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {events.map(event => <article key={event.title} className="group rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden hover:-translate-y-1 hover:shadow-xl transition-all"><div className="relative"><img src={event.image} alt={event.title} className="w-full h-52 object-cover group-hover:scale-[1.02] transition-transform duration-500" /><span className="absolute top-4 left-4 px-2.5 py-1 rounded-full bg-white/95 text-xs font-bold text-slate-700">{event.tag}</span></div><div className="p-5"><h3 className="font-black text-lg tracking-tight">{event.title}</h3><p className="text-sm text-slate-500 mt-2 inline-flex items-center gap-1.5"><MapPin className="w-4 h-4" />{event.meta}</p><div className="mt-5 flex items-center justify-between"><span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#0f766e] text-xs font-extrabold">{event.score}</span><Link to="/register" className="text-sm font-extrabold text-slate-800">View details →</Link></div></div></article>)}
          </div>
        </div>
      </section>

      <section id="how" className="py-20 px-5 sm:px-8 bg-[#f3f7f4] border-y border-slate-200/60">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl"><p className="eyebrow">One simple workflow</p><h2 className="section-title">Everything from discovery to impact, in one workspace.</h2></div>
          <div className="grid md:grid-cols-3 gap-5 mt-10">
            {[['01','Discover','Search opportunities using skills, category, location, and date.'],['02','Participate','Apply, track status, receive updates, and keep your volunteer profile current.'],['03','Measure impact','Admins review applications, manage events, and turn activity into actionable analytics.']].map(([n,t,d]) => <div key={n} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm"><span className="text-xs font-black text-[#0f766e]">{n}</span><h3 className="text-xl font-black mt-5">{t}</h3><p className="text-sm leading-6 text-slate-500 mt-2">{d}</p></div>)}
          </div>
        </div>
      </section>

      <section className="py-20 px-5 sm:px-8"><div className="max-w-5xl mx-auto rounded-[2rem] bg-[#102a2a] text-white p-8 sm:p-12 text-center relative overflow-hidden"><div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-400/20 blur-3xl"/><div className="relative"><BarChart3 className="w-9 h-9 mx-auto text-emerald-300"/><h2 className="text-3xl sm:text-4xl font-black mt-5 tracking-tight">Built for volunteers. Powerful for organizations.</h2><p className="text-slate-300 mt-4 max-w-2xl mx-auto leading-7">A focused SaaS workspace that keeps the human mission visible while making the operational work easier.</p><Link to="/register" className="mt-7 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-[#102a2a] font-extrabold hover:bg-emerald-50">Create your workspace <ArrowRight className="w-4 h-4" /></Link></div></div></section>
    </main>

    <footer className="border-t border-slate-200 bg-white"><div className="max-w-7xl mx-auto px-5 sm:px-8 py-7 flex flex-col sm:flex-row gap-3 items-center justify-between"><div className="flex items-center gap-2 font-black"><span className="w-8 h-8 rounded-lg bg-[#0f766e] text-white grid place-items-center"><HeartHandshake className="w-4 h-4"/></span>VolunteerHub</div><p className="text-xs text-slate-500">A modern volunteer management workspace.</p></div></footer>
  </div>
);

export default Landing;
