import React from "react";
import { useTrip } from "../context/TripContext";
import { InteractiveMap } from "../components/InteractiveMap";
import {
  Navigation,
  MapPin,
  Sparkles,
  Hotel,
  Clock,
  ExternalLink,
  Info,
  Box
} from "lucide-react";

export const MapView: React.FC = () => {
  const { currentPlan, setActiveTab } = useTrip();

  if (!currentPlan) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-teal-50 dark:bg-teal-950/80 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto border border-teal-200 dark:border-teal-700/60">
          <Navigation className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          No Route Available
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Generate an itinerary first to explore interactive geographical routes, hotel coordinates, and daily attractions.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={() => setActiveTab("journey-studio")}
            className="px-6 py-3 rounded-2xl bg-[#168AAD] text-white font-bold text-sm shadow-premium hover:bg-[#102A43] transition-all cursor-pointer"
          >
            Design Custom Journey (Choose Places & Stays)
          </button>
          <button
            onClick={() => setActiveTab("planner")}
            className="px-6 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm hover:bg-slate-200 transition cursor-pointer"
          >
            AI Planner
          </button>
        </div>
      </div>
    );
  }

  const { selected_destination, selected_hotel, itinerary } = currentPlan;

  // Flatten all attractions
  const allAttractions = itinerary.flatMap((d) =>
    [...d.morning_activities, ...d.afternoon_activities, ...d.evening_activities].map(a => ({
      ...a,
      day_number: d.day_number
    }))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/80 border border-teal-200 dark:border-teal-700/60 text-teal-800 dark:text-teal-300 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>Interactive Route & Map Explorer</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {selected_destination.name} Navigation & Locations
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl mt-1">
            Explore geographical distances between your hotel and daily attractions
            organized to avoid unnecessary travel and traffic bottlenecks.
          </p>
        </div>

        <button
          onClick={() => setActiveTab("digital-twin")}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow transition flex items-center gap-2 cursor-pointer shrink-0"
        >
          <Box className="w-4 h-4" />
          <span>Switch to 3D Digital Twin</span>
        </button>
      </div>

      {/* Main Map Container */}
      <InteractiveMap plan={currentPlan} />

      {/* Attractions Geographic List */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* Hotel Location Card */}
        {selected_hotel && (
          <div className="p-5 rounded-3xl bg-blue-50/70 dark:bg-slate-900 border border-blue-200/80 dark:border-blue-900/60 shadow-soft space-y-3">
            <div className="flex items-center gap-2 text-blue-900 dark:text-blue-300 font-extrabold text-xs uppercase tracking-wider">
              <Hotel className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Base Accommodation Pin</span>
            </div>
            <div>
              <h4 className="font-extrabold text-base text-slate-900 dark:text-white">{selected_hotel.name}</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{selected_hotel.address}</p>
            </div>
            <div className="pt-2 border-t border-blue-200/60 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-blue-800 dark:text-blue-400">
              <span>{selected_hotel.rating}★ Rating</span>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selected_hotel.name + " " + selected_destination.name)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 hover:underline"
              >
                <span>Navigate</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        )}

        {/* Geographic Optimization Info */}
        <div className="p-5 rounded-3xl bg-teal-50/70 dark:bg-slate-900 border border-teal-200/80 dark:border-teal-900/60 shadow-soft space-y-3 md:col-span-2">
          <div className="flex items-center gap-2 text-teal-900 dark:text-teal-300 font-extrabold text-xs uppercase tracking-wider">
            <Info className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <span>Itinerary Clustering Agent Logic</span>
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            The Itinerary Planning Agent clusters tourist spots by quadrant to prevent excessive intra-city commute.
            For example, morning and afternoon sights are matched within a 15–25 minute driving perimeter,
            reserving sunset points and evening dining near central waterfronts or lively night bazaars.
          </p>
          <div className="pt-2 border-t border-teal-200/60 dark:border-slate-800 flex items-center gap-4 text-xs font-bold text-teal-800 dark:text-teal-300">
            <span>✓ {allAttractions.length} Geocoded Pins</span>
            <span>✓ Zero Backtracking Guaranteed</span>
          </div>
        </div>

      </div>

    </div>
  );
};
