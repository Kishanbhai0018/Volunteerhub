import { useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getEventById, deleteEvent, updateEvent } from "../services/eventService";
import { applyEvent, getMyApplications } from "../services/applicationService";
import { toast } from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import DashboardLayout from "../layouts/DashboardLayout";
import ConfirmModal from "../components/ConfirmModal";
import { 
  CalendarDays, 
  MapPin, 
  Tag, 
  Edit3, 
  Trash2, 
  ToggleLeft, 
  ToggleRight, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  ArrowLeft
} from "lucide-react";
import calculateSkillMatch from "../utils/skillMatch";

const EventDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [applying, setApplying] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Confirm",
    cancelText: "Cancel",
    onConfirm: () => {},
    type: "info"
  });

  const { data: event, isLoading: eventLoading } = useQuery({
    queryKey: ["event", id],
    queryFn: () => getEventById(id),
  });

  const { data: myApplications = [] } = useQuery({
    queryKey: ["myApplications"],
    queryFn: getMyApplications,
    enabled: !!user && user.role !== "admin",
  });

  const userApplication = useMemo(() => {
    return (
      myApplications.find(
        (app) => (app.eventId?._id || app.eventId) === id
      ) || null
    );
  }, [myApplications, id]);

  const skillMatch = useMemo(() => {
    if (!user || user.role === "admin" || !event) {
      return { score: 0, matchedSkills: [] };
    }
    return calculateSkillMatch(user.skills || [], event.requiredSkills || []);
  }, [user, event]);

  const handleApply = () => {
    setConfirmConfig({
      isOpen: true,
      title: "Apply to Volunteer",
      message: `Are you sure you want to volunteer for "${event?.title}"? Your application will be sent to the administrators for review.`,
      confirmText: "Submit Application",
      cancelText: "Cancel",
      type: "info",
      onConfirm: async () => {
        setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
        setApplying(true);
        try {
          await applyEvent(event._id);
          toast.success("Application submitted successfully!");
          queryClient.invalidateQueries({ queryKey: ["event", id] });
          queryClient.invalidateQueries({ queryKey: ["myApplications"] });
        } catch (error) {
          toast.error(error.response?.data?.message || "Failed to submit application");
        } finally {
          setApplying(false);
        }
      }
    });
  };

  const handleToggleStatus = () => {
    const isClosing = event.status === "open";
    const newStatus = isClosing ? "closed" : "open";

    setConfirmConfig({
      isOpen: true,
      title: isClosing ? "Close Event Campaign" : "Reopen Event Campaign",
      message: isClosing 
        ? "Are you sure you want to close this event? Volunteers will no longer be able to submit applications."
        : "Are you sure you want to reopen this event to accept applications?",
      confirmText: isClosing ? "Close Event" : "Reopen Event",
      cancelText: "Cancel",
      type: isClosing ? "warning" : "success",
      onConfirm: async () => {
        setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
        try {
          await updateEvent(event._id, { status: newStatus });
          queryClient.invalidateQueries({ queryKey: ["event", id] });
          queryClient.invalidateQueries({ queryKey: ["manageEvents"] });
          toast.success(`Event successfully ${newStatus === "open" ? "reopened" : "closed"}`);
        } catch (error) {
          toast.error(error.response?.data?.message || "Failed to update event status");
        }
      }
    });
  };

  const handleDelete = () => {
    setConfirmConfig({
      isOpen: true,
      title: "Delete or Archive Event",
      message: "Are you sure you want to delete this event? If volunteer applications exist, it will be safely closed/archived instead.",
      confirmText: "Delete / Archive",
      cancelText: "Cancel",
      type: "danger",
      onConfirm: async () => {
        setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
        try {
          const res = await deleteEvent(event._id);
          if (res?.archived) {
            toast.success("Event has applications and was safely archived/closed");
            queryClient.invalidateQueries({ queryKey: ["event", id] });
            queryClient.invalidateQueries({ queryKey: ["manageEvents"] });
          } else {
            toast.success("Event deleted successfully");
            navigate("/events");
          }
        } catch (error) {
          toast.error(error.response?.data?.message || "Failed to delete event");
        }
      }
    });
  };

  if (eventLoading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col gap-6 max-w-6xl mx-auto text-left">
          <div className="h-96 bg-slate-200 animate-pulse rounded-2xl w-full"></div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="animate-pulse h-6 bg-slate-200 rounded w-24"></div>
              <div className="animate-pulse h-10 bg-slate-200 rounded w-3/4"></div>
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/80 space-y-4">
                <div className="animate-pulse h-6 bg-slate-200 rounded w-1/4"></div>
                <div className="animate-pulse h-4 bg-slate-200 rounded w-full"></div>
              </div>
            </div>
            <div className="lg:col-span-1">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/80 space-y-4">
                <div className="animate-pulse h-6 bg-slate-200 rounded w-1/2"></div>
                <div className="animate-pulse h-10 bg-slate-200 rounded w-full"></div>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!event) {
    return (
      <DashboardLayout>
        <div className="text-center py-20 bg-white border border-slate-200/80 rounded-2xl p-10 shadow-sm max-w-md mx-auto">
          <h1 className="text-2xl font-bold text-slate-800">Event Not Found</h1>
          <p className="text-slate-500 mt-2">The event you are looking for does not exist or has been removed.</p>
          <button
            onClick={() => navigate("/events")}
            className="mt-6 bg-[#0f766e] hover:bg-[#0b625c] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow transition-all duration-200 cursor-pointer"
          >
            Back to Events
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const required = Number(event.requiredVolunteers || 0);
  const registered = Number(event.registeredCount || 0);
  const availableSeats = Math.max(0, required - registered);
  const fillPercent = required ? Math.min(100, Math.round((registered / required) * 100)) : 0;
  const isEventClosed = event.status === "closed";
  const isEventFull = availableSeats <= 0;

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-6 pb-12">
        {/* Navigation & Header Controls */}
        <div className="flex items-center justify-between text-left">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-all shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>

          {user?.role === "admin" && (
            <div className="flex items-center gap-2">
              <Link
                to={`/admin/events/edit/${event._id}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl shadow-sm transition-colors cursor-pointer"
              >
                <Edit3 className="w-4 h-4 text-[#0f766e]" /> Edit Event
              </Link>
              <button
                type="button"
                onClick={handleToggleStatus}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl shadow-sm transition-colors cursor-pointer"
              >
                {isEventClosed ? (
                  <>
                    <ToggleLeft className="w-4 h-4 text-slate-400" /> Reopen Event
                  </>
                ) : (
                  <>
                    <ToggleRight className="w-4 h-4 text-emerald-600" /> Close Event
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-bold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-xl shadow-sm transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" /> Delete / Archive
              </button>
            </div>
          )}
        </div>

        {/* Hero Banner */}
        <div className="relative w-full h-80 sm:h-96 rounded-3xl overflow-hidden shadow-sm border border-slate-200/80">
          <img
            src={
              event.image ||
              "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1200&q=80"
            }
            alt={event.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-4 left-4 flex gap-2">
            <span className="bg-white/95 backdrop-blur text-slate-700 text-xs font-black px-3 py-1.5 rounded-full shadow-sm">
              {event.category}
            </span>
            <span
              className={`text-xs font-black px-3 py-1.5 rounded-full shadow-sm ${
                isEventClosed
                  ? "bg-rose-500 text-white"
                  : "bg-emerald-600 text-white"
              }`}
            >
              {isEventClosed ? "Closed" : "Open"}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left">
          {/* Main Details */}
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                {event.title}
              </h1>
            </div>

            <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200/80 space-y-4">
              <h2 className="text-xl font-bold text-slate-800">About this Opportunity</h2>
              <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">
                {event.description}
              </p>
            </div>

            {event.requiredSkills && event.requiredSkills.length > 0 && (
              <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200/80">
                <h2 className="text-xl font-bold text-slate-800 mb-4">Required Skills</h2>
                <div className="flex flex-wrap gap-2">
                  {event.requiredSkills.map((skill) => (
                    <span
                      key={skill}
                      className="bg-emerald-50 text-[#0f766e] text-xs font-bold px-3.5 py-1.5 rounded-xl border border-emerald-100"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar Card */}
          <div className="lg:col-span-1">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/80 sticky top-6 space-y-6">
              <h3 className="text-lg font-black text-slate-800 border-b border-slate-100 pb-3">Event Summary</h3>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#0f766e] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs text-slate-400 block font-bold uppercase tracking-wider">Location</span>
                    <span className="font-semibold text-slate-700">{event.location}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CalendarDays className="w-5 h-5 text-[#0f766e] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs text-slate-400 block font-bold uppercase tracking-wider">Date</span>
                    <span className="font-semibold text-slate-700">
                      {new Date(event.eventDate).toLocaleDateString(undefined, {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric"
                      })}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Tag className="w-5 h-5 text-[#0f766e] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs text-slate-400 block font-bold uppercase tracking-wider">Category</span>
                    <span className="font-semibold text-slate-700">{event.category}</span>
                  </div>
                </div>
              </div>

              {/* Skill Match for Volunteers */}
              {user?.role !== "admin" && (
                <div className="border-t border-slate-100 pt-4">
                  <div className="flex justify-between items-center text-sm font-semibold mb-2">
                    <span className="text-slate-500">Skill Compatibility</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                      skillMatch.score >= 70 ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                      skillMatch.score >= 40 ? "bg-sky-50 text-sky-700 border-sky-200" :
                      skillMatch.score > 0 ? "bg-amber-50 text-amber-700 border-amber-200" :
                      "bg-slate-100 text-slate-700 border-slate-200"
                    }`}>
                      {skillMatch.score}% Match
                    </span>
                  </div>
                  {skillMatch.matchedSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {skillMatch.matchedSkills.map((skill) => (
                        <span key={skill} className="bg-emerald-50 text-[#0f766e] border border-emerald-100 text-[10px] px-2 py-0.5 rounded-md font-bold">
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400 italic">No exact skill matches with your profile.</span>
                  )}
                </div>
              )}

              {/* Capacity Progress */}
              <div className="border-t border-slate-100 pt-4">
                <div className="flex justify-between items-center text-sm font-bold mb-2">
                  <span className="text-slate-500">Capacity</span>
                  <span className="text-slate-800">{registered} / {required} Filled</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      fillPercent >= 100 ? "bg-rose-500" : "bg-[#0f766e]"
                    }`}
                    style={{ width: `${fillPercent}%` }}
                  />
                </div>
                <span className="text-xs text-slate-400 mt-2 block font-medium">
                  {availableSeats > 0 ? `${availableSeats} seats remaining` : "No seats remaining"}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="border-t border-slate-100 pt-4">
                {user?.role === "admin" ? (
                  <div className="space-y-2">
                    <Link
                      to={`/admin/events/edit/${event._id}`}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0f766e] hover:bg-[#0b625c] text-white font-extrabold text-sm shadow-sm transition-colors"
                    >
                      <Edit3 className="w-4 h-4" /> Edit Event Campaign
                    </Link>
                  </div>
                ) : userApplication ? (
                  <div className="space-y-2 text-center">
                    {userApplication.status === "pending" && (
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 flex items-center justify-center gap-2 font-bold text-sm">
                        <Clock className="w-4 h-4 text-amber-600" />
                        Application Submitted (Pending Review)
                      </div>
                    )}
                    {userApplication.status === "approved" && (
                      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 flex items-center justify-center gap-2 font-bold text-sm">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Application Approved!
                      </div>
                    )}
                    {userApplication.status === "rejected" && (
                      <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-center justify-center gap-2 font-bold text-sm">
                        <XCircle className="w-4 h-4 text-rose-600" />
                        Application Not Accepted
                      </div>
                    )}
                    <p className="text-xs text-slate-400">
                      Track status updates in your <Link to="/applications" className="text-[#0f766e] underline">Applications dashboard</Link>.
                    </p>
                  </div>
                ) : isEventClosed ? (
                  <button
                    disabled
                    className="w-full py-3.5 px-4 rounded-xl bg-slate-100 text-slate-400 font-bold text-sm cursor-not-allowed border border-slate-200"
                  >
                    Event Campaign Closed
                  </button>
                ) : isEventFull ? (
                  <button
                    disabled
                    className="w-full py-3.5 px-4 rounded-xl bg-slate-100 text-slate-400 font-bold text-sm cursor-not-allowed border border-slate-200"
                  >
                    Event is at Full Capacity
                  </button>
                ) : (
                  <button
                    disabled={applying}
                    onClick={handleApply}
                    className="w-full py-3.5 px-4 rounded-xl bg-[#0f766e] hover:bg-[#0b625c] active:bg-[#084b47] text-white font-extrabold text-sm shadow-md transition-all cursor-pointer disabled:opacity-50"
                  >
                    {applying ? "Submitting..." : "Apply to Volunteer"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        confirmText={confirmConfig.confirmText}
        cancelText={confirmConfig.cancelText}
        type={confirmConfig.type}
        onConfirm={confirmConfig.onConfirm}
        onCancel={() => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))}
      />
    </DashboardLayout>
  );
};

export default EventDetails;
