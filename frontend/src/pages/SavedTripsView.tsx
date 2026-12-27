import React from "react";
import { useTrip } from "../context/TripContext";
import {
  Bookmark,
  MapPin,
  Calendar,
  DollarSign,
  Copy,
  Trash2,
  ArrowRight,
  Database,
  Download,
  Lock
} from "lucide-react";

export const SavedTripsView: React.FC = () => {
  const {
    savedTrips,
    loadSavedTrip,
    deleteTrip,
    duplicateTrip,
    setActiveTab,
    health,
    authUser,
    setAuthModalOpen
  } = useTrip();

  const handleExportJson = (trip: any) => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(trip, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${trip.title.replace(/\s+/g, "_")}_travelmate.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/80 border border-teal-200 dark:border-teal-700/60 text-teal-800 dark:text-teal-300 text-xs font-bold mb-2">
            <Bookmark className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>Trip Vault & Database</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Saved Travel Library
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl mt-1">
            Persisted trips synced with {health?.database.mode === 'mongodb' ? 'MongoDB Cluster' : 'Persistent Local Storage'}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Database className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>Store: {health?.database.mode === 'mongodb' ? 'MongoDB' : 'Local JSON File'}</span>
          </div>
        </div>
      </div>

      {/* Trips Grid or Sign-In Prompt */}
      {!authUser ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-14 text-center border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto border border-teal-200 dark:border-teal-800">
            <Lock className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Sign In to Access Your Saved Library
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Saved trips are protected per account so only you can view, duplicate, or remove your itineraries.
          </p>
          <button
            onClick={() => setAuthModalOpen(true)}
            className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
          >
            Sign In or Create Account
          </button>
        </div>
      ) : savedTrips.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-16 text-center border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-slate-50 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto border border-slate-200 dark:border-slate-700">
            <Bookmark className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
            No Saved Trips Yet
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Once you generate or optimize a journey in TRAVELMATE AI, click "Save to Library" on the itinerary page to preserve it here.
          </p>
          <button
            onClick={() => setActiveTab("planner")}
            className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
          >
            Create Your First Itinerary
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedTrips.map((trip) => {
            const dest = trip.selected_destination;
            const budget = trip.budget_breakdown;
            const daysCount = trip.itinerary?.length || 4;

            return (
              <div
                key={trip.id}
                className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800 shadow-soft hover:shadow-floating transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="relative h-44 overflow-hidden">
                    <img
                      src={dest.image_url}
                      alt={dest.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                    <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full text-white text-[10px] font-bold">
                      {daysCount} Days
                    </div>
                    <div className="absolute bottom-3 left-4 right-4 text-white">
                      <h3 className="text-lg font-extrabold truncate">{trip.title}</h3>
                      <p className="text-xs text-slate-200">{dest.name}, {dest.state_or_country}</p>
                    </div>
                  </div>

                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <DollarSign className="w-3.5 h-3.5 text-teal-500" />
                        Estimated Budget
                      </span>
                      <span className="font-extrabold text-teal-700 dark:text-teal-400">₹{budget.total_estimated_budget_inr.toLocaleString()}</span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        Dates
                      </span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">{trip.user_requirements.start_date.slice(5)} to {trip.user_requirements.end_date.slice(5)}</span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        Travelers
                      </span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">{trip.user_requirements.num_travellers} ({trip.user_requirements.travel_type})</span>
                    </div>
                  </div>
                </div>

                {/* Card Action Controls */}
                <div className="p-5 pt-0 space-y-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => loadSavedTrip(trip)}
                    className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-3"
                  >
                    <span>View & Edit Itinerary</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => duplicateTrip(trip.id)}
                      className="flex-1 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                      title="Duplicate trip"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Duplicate</span>
                    </button>

                    <button
                      onClick={() => handleExportJson(trip)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs transition-colors cursor-pointer"
                      title="Export JSON"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => deleteTrip(trip.id)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-slate-400 hover:text-rose-600 text-xs transition-colors cursor-pointer"
                      title="Delete trip"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
