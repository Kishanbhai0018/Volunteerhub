import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Sparkles } from "lucide-react";
import { getEventById, updateEvent } from "../services/eventService";
import EventForm from "../components/EventForm";
import DashboardLayout from "../layouts/DashboardLayout";
import Loader from "../components/Loader";

const EditEvent = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const data = await getEventById(id);
        // Format eventDate to YYYY-MM-DD for form input if needed
        const formattedDate = data.eventDate ? new Date(data.eventDate).toISOString().split("T")[0] : "";
        setEvent({
          ...data,
          eventDate: formattedDate
        });
      } catch (err) {
        console.error("Failed to load event for editing:", err);
        setError(err.response?.data?.message || "Failed to load event");
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [id]);

  const handleUpdate = async (formData) => {
    setSaving(true);
    try {
      await updateEvent(id, formData);
      toast.success("Event updated successfully!");
      navigate("/admin/events");
    } catch (err) {
      console.error("Error updating event:", err);
      toast.error(err.response?.data?.message || "Failed to update event");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6 pb-12 text-left animate-in fade-in duration-300">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center gap-3">
          <Link
            to="/admin/events"
            className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-sm text-slate-600 hover:text-slate-800 flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">
            Admin / Manage Events / Edit Event
          </span>
        </div>

        {/* Header Block */}
        <div className="border-b border-slate-200/80 pb-6">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 text-xs font-bold text-[#0f766e] bg-emerald-50 border border-emerald-100 rounded-full flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Event Editor
            </span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 mt-2">Edit Event Campaign</h1>
          <p className="text-slate-500 mt-1">Update event details, requirements, capacity, or information.</p>
        </div>

        {/* Form Body or Loading */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
            <Loader />
            <p className="text-slate-500 font-medium mt-3">Loading event details...</p>
          </div>
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center text-rose-700">
            <h2 className="font-bold text-lg">Unable to load event</h2>
            <p className="text-sm mt-1">{error}</p>
            <Link
              to="/admin/events"
              className="inline-block mt-4 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-xl text-sm font-bold shadow-sm"
            >
              Back to Events
            </Link>
          </div>
        ) : (
          <EventForm
            initialData={event}
            onSubmit={handleUpdate}
            isLoading={saving}
            submitButtonText={saving ? "Saving Changes..." : "Save Changes"}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

export default EditEvent;

