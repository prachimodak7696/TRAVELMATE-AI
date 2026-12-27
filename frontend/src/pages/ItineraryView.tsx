import React, { useState } from "react";
import { useTrip } from "../context/TripContext";
import { ActivityItem } from "../types";
import { generateDynamicDayPlaces } from "../services/api";
import { AgentControlCenter } from "../components/AgentControlCenter";
import {
  Calendar,
  Clock,
  MapPin,
  DollarSign,
  Sun,
  CloudRain,
  Sparkles,
  Navigation,
  Edit3,
  Trash2,
  Check,
  Bookmark,
  RefreshCw,
  AlertTriangle,
  Hotel,
  Car,
  Box,
  Plus,
  AlertCircle,
  ArrowRight,
  Info,
  Utensils,
  Share2,
  Download,
  Route,
  ChevronRight,
  Coffee
} from "lucide-react";

export const ItineraryView: React.FC = () => {
  const {
    currentPlan,
    setActiveTab,
    saveCurrentTrip,
    setReplanModalOpen,
    replanCurrentTrip,
    updateItineraryActivities,
    setNotification
  } = useTrip();

  const [activeDayIndex, setActiveDayIndex] = useState<number>(0);
  const [aiPlacesLoading, setAiPlacesLoading] = useState<boolean>(false);
  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState<string>("");
  const [editCost, setEditCost] = useState<number>(0);
  const [editDuration, setEditDuration] = useState<number>(1.5);

  // Add activity state
  const [addModalOpen, setAddModalOpen] = useState<boolean>(false);
  const [addSlot, setAddSlot] = useState<"morning" | "afternoon" | "evening">("morning");
  const [newTitle, setNewTitle] = useState<string>("");
  const [newLocation, setNewLocation] = useState<string>("");
  const [newCategory, setNewCategory] = useState<string>("Sightseeing");
  const [newCost, setNewCost] = useState<number>(0);
  const [newDuration, setNewDuration] = useState<number>(1.5);
  const [newDesc, setNewDesc] = useState<string>("");

  if (!currentPlan) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-[#168AAD]/15 text-[#168AAD] flex items-center justify-center mx-auto border border-[#168AAD]/30 shadow-soft">
          <Calendar className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            No Active Travel Plan Yet
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Generate an AI itinerary first to explore day-wise activity cards, weather alerts, and 3D terrain routes.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={() => setActiveTab("planner")}
            className="px-6 py-3 rounded-2xl bg-[#168AAD] text-white font-bold text-sm shadow-premium hover:bg-[#102A43] transition-all cursor-pointer"
          >
            Open Trip Planner
          </button>
          <button
            onClick={() => setActiveTab("companion")}
            className="px-6 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm hover:bg-slate-200 transition cursor-pointer"
          >
            Ask AI Travel Companion
          </button>
        </div>
      </div>
    );
  }

  const { selected_destination, selected_hotel, selected_transport, itinerary, budget_breakdown } = currentPlan;
  const currentDay = itinerary[activeDayIndex] || itinerary[0];

  const handleStartEdit = (act: ActivityItem) => {
    setEditingActivityId(act.id);
    setEditTitle(act.title);
    setEditCost(act.estimated_cost_inr);
    setEditDuration(act.duration_hours);
  };

  const handleSaveEdit = (slot: string) => {
    if (!currentDay) return;
    const slotKey = `${slot.toLowerCase()}_activities` as keyof typeof currentDay;
    const activities = (currentDay[slotKey] as ActivityItem[]).map((act) => {
      if (act.id === editingActivityId) {
        return {
          ...act,
          title: editTitle,
          estimated_cost_inr: editCost,
          duration_hours: editDuration
        };
      }
      return act;
    });

    updateItineraryActivities(currentDay.day_number, slot, activities);
    setEditingActivityId(null);
  };

  const handleDeleteActivity = (slot: string, actId: string) => {
    if (!currentDay) return;
    const slotKey = `${slot.toLowerCase()}_activities` as keyof typeof currentDay;
    const activities = (currentDay[slotKey] as ActivityItem[]).filter((act) => act.id !== actId);
    updateItineraryActivities(currentDay.day_number, slot, activities);
  };

  const handleCreateActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentDay || !newTitle.trim()) return;

    const newAct: ActivityItem = {
      id: `custom_${Date.now()}`,
      title: newTitle.trim(),
      time_slot: addSlot === "morning" ? "09:30 AM" : addSlot === "afternoon" ? "02:00 PM" : "06:30 PM",
      description: newDesc.trim() || "Custom user-added activity.",
      category: newCategory,
      estimated_cost_inr: newCost,
      duration_hours: newDuration,
      location_name: newLocation.trim() || selected_destination.name,
      latitude: selected_destination.latitude + (Math.random() - 0.5) * 0.05,
      longitude: selected_destination.longitude + (Math.random() - 0.5) * 0.05,
      opening_hours: "09:00 AM - 07:00 PM",
      is_outdoor: true
    };

    const slotKey = `${addSlot}_activities` as keyof typeof currentDay;
    const existing = (currentDay[slotKey] as ActivityItem[]) || [];
    updateItineraryActivities(currentDay.day_number, addSlot, [...existing, newAct]);

    // Reset modal
    setAddModalOpen(false);
    setNewTitle("");
    setNewLocation("");
    setNewDesc("");
    setNewCost(0);
  };

  // Helper to pick contextual photo for activity
  const getActivityImage = (act: ActivityItem) => {
    const text = (act.title + " " + act.category).toLowerCase();
    if (text.includes("waterfall")) return "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=600&q=80";
    if (text.includes("fort")) return "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=600&q=80";
    if (text.includes("lake") || text.includes("boat")) return "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=600&q=80";
    if (text.includes("garden") || text.includes("strawberry")) return "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=600&q=80";
    if (text.includes("temple")) return "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=600&q=80";
    if (text.includes("sunset") || text.includes("point") || text.includes("view")) return "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80";
    return "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=600&q=80";
  };

  const getFoodSuggestion = (slotName: string) => {
    if (slotName.toLowerCase() === "morning") return "Breakfast: Local fresh poha, artisanal tea & seasonal fruits at town center.";
    if (slotName.toLowerCase() === "afternoon") return "Lunch: Traditional thali or strawberry cream salad at hillside garden restaurant.";
    return "Dinner: Candlelit local dinner with wood-fired cuisine and desserts.";
  };

  const renderSlotCard = (slotName: string, activities: ActivityItem[], slotColor: string) => {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`w-3 h-3 rounded-full ${slotColor}`} />
            <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
              {slotName} Schedule
            </h4>
          </div>

          <button
            onClick={() => {
              setAddSlot(slotName.toLowerCase() as any);
              setAddModalOpen(true);
            }}
            className="text-[11px] font-bold text-[#168AAD] dark:text-[#76C7E8] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Activity</span>
          </button>
        </div>

        {/* Food suggestion pill */}
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200">
          <Utensils className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="text-[11px] font-medium">{getFoodSuggestion(slotName)}</span>
        </div>

        {/* Activities List */}
        <div className="space-y-4">
          {activities.length === 0 ? (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-dashed border-slate-300 dark:border-slate-800 text-center text-xs text-slate-400">
              No activities scheduled for this time slot. Click "Add Activity" to insert one.
            </div>
          ) : (
            activities.map((act) => {
              const isEditing = editingActivityId === act.id;
              const isWeatherReplaced = act.title.includes("[Weather Replacement]");
              const photo = getActivityImage(act);

              return (
                <div
                  key={act.id}
                  className={`rounded-2xl bg-white dark:bg-[#102A43] border overflow-hidden transition-all duration-300 ${isWeatherReplaced
                    ? "border-cyan-300 dark:border-cyan-700 bg-cyan-50/20 dark:bg-cyan-950/20 shadow-glow-teal"
                    : "border-slate-200/80 dark:border-slate-800 shadow-soft hover:shadow-premium"
                    }`}
                >
                  {isEditing ? (
                    <div className="p-5 space-y-3">
                      <label className="text-[11px] font-bold text-slate-400 uppercase">Edit Activity Title</label>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white"
                      />
                      <div className="flex flex-wrap items-center gap-3">
                        <div>
                          <span className="text-xs text-slate-500 block">Cost (₹):</span>
                          <input
                            type="number"
                            value={editCost}
                            onChange={(e) => setEditCost(Number(e.target.value))}
                            className="w-28 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <span className="text-xs text-slate-500 block">Duration (hrs):</span>
                          <input
                            type="number"
                            step={0.5}
                            value={editDuration}
                            onChange={(e) => setEditDuration(Number(e.target.value))}
                            className="w-24 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                        <button
                          onClick={() => handleSaveEdit(slotName)}
                          className="mt-4 px-4 py-2 rounded-xl bg-[#168AAD] text-white text-xs font-bold hover:bg-[#102A43] cursor-pointer"
                        >
                          Save Changes
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                      {/* Photo Thumbnail */}
                      <div className="sm:col-span-4 relative min-h-[140px]">
                        <img
                          src={photo}
                          alt={act.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent sm:hidden" />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-slate-950/80 backdrop-blur-md text-[10px] font-bold text-white">
                          🕒 {act.time_slot || act.opening_hours}
                        </span>
                      </div>

                      {/* Content details */}
                      <div className="sm:col-span-8 p-4 sm:pl-0 flex flex-col justify-between space-y-3">
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              {isWeatherReplaced && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-cyan-800 dark:text-cyan-300 bg-cyan-100/90 dark:bg-cyan-950/90 px-2.5 py-0.5 rounded-md mb-1">
                                  <CloudRain className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                                  Weather-Adaptive Substitute
                                </span>
                              )}
                              <h5 className="font-extrabold text-base text-slate-900 dark:text-white leading-snug">
                                {act.title}
                              </h5>
                              <p className="text-xs text-[#168AAD] dark:text-[#76C7E8] font-bold">
                                {act.location_name} • <span className="text-slate-500 dark:text-slate-400 font-normal">{act.category}</span>
                              </p>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => handleStartEdit(act)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                title="Edit activity"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteActivity(slotName, act.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                title="Remove activity"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {act.description}
                          </p>
                        </div>

                        {/* Footer Metrics */}
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-2">
                          <div className="flex items-center gap-3">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              <span>{act.duration_hours} hrs</span>
                            </span>
                            {act.travel_time_from_prev && (
                              <span className="text-[11px] text-slate-400 italic">
                                🚗 {act.travel_time_from_prev}
                              </span>
                            )}
                          </div>

                          <span className={`font-black ${act.estimated_cost_inr > 0 ? "text-slate-900 dark:text-white" : "text-emerald-600 dark:text-emerald-400"}`}>
                            {act.estimated_cost_inr > 0 ? `₹${act.estimated_cost_inr.toLocaleString()}` : "Free Admission"}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

      {/* Top Banner & Destination Overview */}
      <div className="bg-gradient-to-r from-[#102A43] via-[#168AAD] to-[#102A43] rounded-3xl p-6 sm:p-8 text-white shadow-premium flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-bold text-cyan-200">
            <Sparkles className="w-3.5 h-3.5 text-[#FF9F43]" />
            <span>{currentPlan.title}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            {selected_destination.name} Verified AI Itinerary
          </h1>
          <p className="text-xs sm:text-sm text-cyan-100">
            {currentPlan.user_requirements.start_date} to {currentPlan.user_requirements.end_date} • {currentPlan.user_requirements.num_travellers} Travelers ({currentPlan.user_requirements.travel_type})
          </p>
        </div>

        {/* Global Itinerary Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setActiveTab("digital-twin")}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-soft transition flex items-center gap-1.5 cursor-pointer"
          >
            <Box className="w-3.5 h-3.5" />
            <span>Fly in 3D</span>
          </button>

          <button
            onClick={() => replanCurrentTrip("route_opt", {})}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-soft transition flex items-center gap-1.5 cursor-pointer"
            title="Cluster activities by geographic proximity to cut transit time"
          >
            <Route className="w-3.5 h-3.5" />
            <span>Optimize Route</span>
          </button>

          <button
            onClick={() => setReplanModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs backdrop-blur-md border border-white/20 transition flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Replan Options</span>
          </button>

          <button
            onClick={saveCurrentTrip}
            className="px-4 py-2.5 rounded-xl bg-[#FF9F43] hover:bg-[#ff8f24] text-[#102A43] font-black text-xs transition flex items-center gap-1.5 cursor-pointer"
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Save Trip</span>
          </button>
        </div>
      </div>

      {/* Hotel & Transport Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Selected Hotel */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#102A43] border border-slate-200/80 dark:border-slate-800 shadow-soft flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#168AAD]/15 text-[#168AAD] flex items-center justify-center shrink-0">
              <Hotel className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Curated Hotel</span>
              <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                {selected_hotel?.name || "Recommended Hotel"}
              </h4>
              <p className="text-xs text-slate-500">
                ⭐ {selected_hotel?.rating || 4.5} / 5 • ₹{(selected_hotel?.price_per_night_inr || 2800).toLocaleString()} / night
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-[#168AAD]">
            Total: ₹{(selected_hotel?.total_cost_inr || 8400).toLocaleString()}
          </span>
        </div>

        {/* Selected Transport */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#102A43] border border-slate-200/80 dark:border-slate-800 shadow-soft flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/15 text-indigo-600 flex items-center justify-center shrink-0">
              <Car className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Recommended Transport</span>
              <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                {selected_transport ? `${selected_transport.mode} (${selected_transport.provider})` : "Direct Transport"}
              </h4>
              <p className="text-xs text-slate-500">
                {selected_transport ? `${selected_transport.departure_point} → ${selected_transport.arrival_point}` : "City Center Connection"}
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-indigo-600">
            ₹{(selected_transport?.estimated_cost_inr || 3500).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Day-Wise Tabs with Dates & Weather Preview */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Daily Itinerary Breakdown
          </h3>
          <span className="text-xs font-bold text-slate-400">
            {itinerary.length} Days Planned
          </span>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
          {itinerary.map((day, idx) => {
            const isActive = activeDayIndex === idx;
            return (
              <button
                key={day.day_number}
                onClick={() => setActiveDayIndex(idx)}
                className={`px-5 py-3 rounded-2xl border text-left shrink-0 transition-all cursor-pointer flex flex-col gap-1 min-w-[170px] ${isActive
                  ? "bg-[#168AAD] text-white border-[#168AAD] shadow-glow-teal scale-[1.02]"
                  : "bg-white dark:bg-[#102A43] text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:border-slate-300"
                  }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className={`text-xs font-black uppercase ${isActive ? "text-cyan-200" : "text-[#168AAD]"}`}>
                    Day {day.day_number}
                  </span>
                  <span className="text-[10px] font-mono font-bold opacity-80">
                    {day.date.slice(5)}
                  </span>
                </div>
                <h5 className="font-bold text-xs truncate max-w-[140px]">
                  {day.theme}
                </h5>
                <span className={`text-[10px] flex items-center gap-1 ${isActive ? "text-white" : "text-slate-400"}`}>
                  <Sun className="w-3 h-3" />
                  {day.weather_summary.slice(0, 18)}...
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Day Header with Actions (Regenerate Day, Add Activity, Weather Banner) */}
      <div className="bg-white dark:bg-[#102A43] rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase px-2.5 py-0.5 rounded-full bg-[#168AAD]/10 text-[#168AAD] dark:text-[#76C7E8]">
                Day {currentDay.day_number} Focus
              </span>
              <span className="text-xs text-slate-400 font-semibold">
                {currentDay.date}
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white mt-1">
              {currentDay.theme}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              🌤 {currentDay.weather_summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={aiPlacesLoading}
              onClick={async () => {
                if (!currentPlan || aiPlacesLoading) return;
                setAiPlacesLoading(true);
                try {
                  const allExisting = itinerary.flatMap((d) => [
                    ...d.morning_activities,
                    ...d.afternoon_activities,
                    ...d.evening_activities,
                  ]).map((a) => a.title);
                  const res = await generateDynamicDayPlaces({
                    destination: selected_destination.name,
                    day_number: currentDay.day_number,
                    total_days: itinerary.length,
                    exclude_places: allExisting,
                    interests: currentPlan.user_requirements.interests || [],
                    count: 3,
                  });
                  const generated = res.places || [];
                  if (generated.length === 0) {
                    setNotification(`Groq found no extra distinct spots beyond existing places for ${selected_destination.name}.`);
                    return;
                  }
                  const updatedItinerary = itinerary.map((day, idx) => {
                    if (idx !== activeDayIndex) return day;
                    const m = [...day.morning_activities];
                    const a = [...day.afternoon_activities];
                    const e = [...day.evening_activities];
                    generated.forEach((p: any, i: number) => {
                      const item: ActivityItem = {
                        id: p.id || `groq_${day.day_number}_${Date.now()}_${i}`,
                        title: p.title,
                        time_slot: p.time_slot || "Afternoon",
                        description: p.description || "",
                        category: p.category || "Sightseeing",
                        estimated_cost_inr: Number(p.estimated_cost_inr || 150),
                        duration_hours: Number(p.duration_hours || 2),
                        location_name: p.location_name || selected_destination.name,
                        latitude: Number(p.latitude || selected_destination.latitude),
                        longitude: Number(p.longitude || selected_destination.longitude),
                        opening_hours: "09:00 AM - 06:00 PM",
                        is_outdoor: p.is_outdoor !== false,
                        rain_alternative: p.rain_alternative || "Local Cafe",
                      };
                      const slot = String(item.time_slot).toLowerCase();
                      if (slot.includes("morn")) m.push(item);
                      else if (slot.includes("even")) e.push(item);
                      else a.push(item);
                    });
                    return {
                      ...day,
                      morning_activities: m,
                      afternoon_activities: a,
                      evening_activities: e,
                    };
                  });
                  await replanCurrentTrip("activities", { itinerary: updatedItinerary });
                  setNotification(`Added ${generated.length} fresh Groq AI places for Day ${currentDay.day_number}!`);
                } catch (err: any) {
                  setNotification(`Groq AI Error: ${err?.message || "Failed to generate places"}`);
                } finally {
                  setAiPlacesLoading(false);
                }
              }}
              className="px-3.5 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              title="Use Groq AI to generate unique, non-repeating places specifically for this day"
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>{aiPlacesLoading ? "Generating..." : `AI Places (Day ${currentDay.day_number})`}</span>
            </button>

            <button
              onClick={() => replanCurrentTrip("weather", { day: currentDay.day_number })}
              className="px-3.5 py-2 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800 hover:bg-cyan-100 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              title="Re-query weather and swap outdoor spots for indoor museums/cafes if rain is predicted"
            >
              <CloudRain className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Regenerate Day (Weather)</span>
            </button>

            <button
              onClick={() => setActiveTab("map")}
              className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5 text-[#168AAD]" />
              <span>Map View</span>
            </button>
          </div>
        </div>

        {/* 3 Day Slots: Morning, Afternoon, Evening */}
        <div className="space-y-6 pt-2">
          {renderSlotCard("Morning", currentDay.morning_activities, "bg-amber-400")}
          {renderSlotCard("Afternoon", currentDay.afternoon_activities, "bg-[#168AAD]")}
          {renderSlotCard("Evening", currentDay.evening_activities, "bg-indigo-500")}
        </div>
      </div>

      {/* Add Custom Activity Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setAddModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-floating space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                Add Activity to Day {currentDay.day_number} ({addSlot.toUpperCase()})
              </h3>
              <button
                onClick={() => setAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateActivity} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Activity Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Visit Vintage Car Museum or High Tea"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="Sightseeing">Sightseeing</option>
                    <option value="Adventure">Adventure</option>
                    <option value="Culture & History">Culture & History</option>
                    <option value="Food & Dining">Food & Dining</option>
                    <option value="Nature & Trek">Nature & Trek</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Estimated Cost (₹)</label>
                  <input
                    type="number"
                    value={newCost}
                    onChange={(e) => setNewCost(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Description</label>
                <textarea
                  rows={2}
                  placeholder="Brief notes or advice..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#168AAD] text-white font-bold hover:bg-[#102A43]"
                >
                  Confirm & Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Embedded Agent Execution Trace / Control Center */}
      <div className="space-y-4">
        <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Multi-Agent Trace for This Itinerary
        </h3>
        <AgentControlCenter compact />
      </div>

    </div>
  );
};
