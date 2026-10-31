import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { 
  CalendarDays, 
  MapPin, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  Eye, 
  ToggleLeft, 
  ToggleRight, 
  Sparkles,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import toast from "react-hot-toast";
import DashboardLayout from "../layouts/DashboardLayout";
import ConfirmModal from "../components/ConfirmModal";
import Loader from "../components/Loader";
import { getEvents, updateEvent, deleteEvent } from "../services/eventService";
import useDebounce from "../hooks/useDebounce";

const ManageEvents = () => {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 400);

  const [confirmConfig, setConfirmConfig] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Confirm",
    cancelText: "Cancel",
    onConfirm: () => {},
    type: "info"
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: ["manageEvents", { search: debouncedSearch, category, status, page }],
    queryFn: () => getEvents({
      search: debouncedSearch || undefined,
      category: category !== "all" ? category : undefined,
      status: status !== "all" ? status : undefined,
      page,
      limit: 10
    })
  });

  const events = data?.events || [];
  const totalPages = data?.totalPages || 1;

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, newStatus }) => updateEvent(id, { status: newStatus }),
    onSuccess: (_, variables) => {
      toast.success(`Event successfully ${variables.newStatus === "open" ? "reopened" : "closed"}`);
      queryClient.invalidateQueries({ queryKey: ["manageEvents"] });
      queryClient.invalidateQueries({ queryKey: ["adminAnalytics"] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to update event status");
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteEvent(id),
    onSuccess: (res) => {
      if (res?.archived) {
        toast.success("Event has applications and was safely closed/archived");
      } else {
        toast.success("Event campaign deleted successfully");
      }
      queryClient.invalidateQueries({ queryKey: ["manageEvents"] });
      queryClient.invalidateQueries({ queryKey: ["adminAnalytics"] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to delete event");
    }
  });

  const handleToggleStatus = (event) => {
    const isClosing = event.status === "open";
    const newStatus = isClosing ? "closed" : "open";

    setConfirmConfig({
      isOpen: true,
      title: isClosing ? "Close Event Campaign" : "Reopen Event Campaign",
      message: isClosing 
        ? `Are you sure you want to close "${event.title}"? Volunteers will no longer be able to submit applications.`
        : `Are you sure you want to reopen "${event.title}" to accept volunteer applications?`,
      confirmText: isClosing ? "Close Event" : "Reopen Event",
      cancelText: "Cancel",
      type: isClosing ? "warning" : "success",
      onConfirm: () => {
        setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
        toggleStatusMutation.mutate({ id: event._id, newStatus });
      }
    });
  };

  const handleDelete = (event) => {
    setConfirmConfig({
      isOpen: true,
      title: "Delete or Archive Event",
      message: `Are you sure you want to delete "${event.title}"? If applications reference this event, it will be safely closed/archived instead.`,
      confirmText: "Delete / Archive",
      cancelText: "Cancel",
      type: "danger",
      onConfirm: () => {
        setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
        deleteMutation.mutate(event._id);
      }
    });
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-6 pb-12 text-left">
        {/* Header Block */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
          <div>
            <span className="px-2.5 py-1 text-xs font-bold text-[#0f766e] bg-emerald-50 border border-emerald-100 rounded-full inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Event Administration
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 mt-2">Manage Events</h1>
            <p className="text-slate-500 mt-1">Audit, edit, close/reopen, and manage all volunteer campaign listings.</p>
          </div>
          <Link
            to="/admin/events/create"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0f766e] hover:bg-[#0b625c] text-white text-sm font-extrabold shadow-sm transition-colors self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create New Event
          </Link>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search events by title..."
              className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:bg-white"
            />
          </div>

          <div>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:bg-white"
            >
              <option value="all">All Categories</option>
              <option value="Education">Education</option>
              <option value="Healthcare">Healthcare</option>
              <option value="Environment">Environment</option>
              <option value="Community">Community</option>
              <option value="Sports">Sports</option>
            </select>
          </div>

          <div>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e] focus:bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open Only</option>
              <option value="closed">Closed Only</option>
            </select>
          </div>
        </div>

        {/* Content List */}
        {isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
            <Loader />
            <p className="text-slate-500 font-medium mt-3">Loading event listings...</p>
          </div>
        ) : isError ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-rose-700">
            <h2 className="font-bold">Error loading events</h2>
            <p className="text-sm mt-1">Failed to fetch event data. Please refresh or check database connectivity.</p>
          </div>
        ) : events.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center max-w-lg mx-auto">
            <CalendarDays className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-800">No events found</h2>
            <p className="text-slate-500 text-sm mt-1">No events match your current filter criteria or none have been published yet.</p>
            <Link
              to="/admin/events/create"
              className="inline-flex items-center gap-2 px-4 py-2 mt-4 rounded-xl bg-[#0f766e] text-white text-sm font-bold shadow-sm"
            >
              <Plus className="w-4 h-4" /> Create First Event
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200/80 text-xs font-black uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Event</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4">Date & Location</th>
                    <th className="px-6 py-4">Capacity</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {events.map((event) => {
                    const required = Number(event.requiredVolunteers || 0);
                    const registered = Number(event.registeredCount || 0);
                    const fillPercent = required ? Math.min(100, Math.round((registered / required) * 100)) : 0;
                    const isOpen = event.status === "open";

                    return (
                      <tr key={event._id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={event.image || "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=120&q=80"}
                              alt={event.title}
                              className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                            />
                            <div>
                              <Link
                                to={`/events/${event._id}`}
                                className="font-bold text-slate-800 hover:text-[#0f766e] transition-colors line-clamp-1"
                              >
                                {event.title}
                              </Link>
                              <span className="text-xs text-slate-400">ID: {event._id.slice(-6)}</span>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-slate-100 text-slate-700">
                            {event.category}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <div className="space-y-1 text-xs text-slate-600">
                            <div className="flex items-center gap-1 font-semibold">
                              <CalendarDays className="w-3.5 h-3.5 text-[#0f766e]" />
                              {new Date(event.eventDate).toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                                year: "numeric"
                              })}
                            </div>
                            <div className="flex items-center gap-1 text-slate-400">
                              <MapPin className="w-3.5 h-3.5" />
                              <span className="truncate max-w-[150px]">{event.location}</span>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="space-y-1.5 min-w-[120px]">
                            <div className="flex justify-between text-xs font-bold">
                              <span className="text-slate-700">{registered}/{required}</span>
                              <span className="text-slate-400">{Math.max(0, required - registered)} spots</span>
                            </div>
                            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  fillPercent >= 100 ? "bg-rose-500" : "bg-[#0f766e]"
                                }`}
                                style={{ width: `${fillPercent}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`px-2.5 py-1 text-xs font-bold rounded-full border ${
                              isOpen
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-rose-50 text-rose-700 border-rose-200"
                            }`}
                          >
                            {isOpen ? "Open" : "Closed"}
                          </span>
                        </td>

                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              to={`/events/${event._id}`}
                              title="View Event Details"
                              className="p-2 text-slate-400 hover:text-[#0f766e] hover:bg-emerald-50 rounded-lg transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                            </Link>

                            <Link
                              to={`/admin/events/edit/${event._id}`}
                              title="Edit Event"
                              className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            >
                              <Edit3 className="w-4 h-4" />
                            </Link>

                            <button
                              type="button"
                              onClick={() => handleToggleStatus(event)}
                              title={isOpen ? "Close Event" : "Reopen Event"}
                              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                isOpen
                                  ? "text-slate-400 hover:text-amber-600 hover:bg-amber-50"
                                  : "text-slate-400 hover:text-emerald-600 hover:bg-emerald-50"
                              }`}
                            >
                              {isOpen ? <ToggleRight className="w-4 h-4 text-emerald-600" /> : <ToggleLeft className="w-4 h-4 text-slate-400" />}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDelete(event)}
                              title="Delete / Archive Event"
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50/50">
                <span className="text-xs text-slate-500 font-medium">
                  Page {page} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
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

export default ManageEvents;
