import React, { useState } from 'react';
import { Box, Sparkles, Navigation, Mountain, Layers, Eye, RefreshCw, ArrowRight, Compass, Map } from 'lucide-react';
import { useTrip } from '../context/TripContext';
import { DigitalTwinExplorer } from '../components/DigitalTwinExplorer';
import { WhatIfSimulator } from '../components/WhatIfSimulator';
import { InteractiveMap } from '../components/InteractiveMap';

export const DigitalTwinView: React.FC = () => {
  const { currentPlan, generatePlan, setActiveTab } = useTrip();
  const [viewMode, setViewMode] = useState<"3D" | "2D">("3D");

  if (!currentPlan) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-[#168AAD]/15 text-[#168AAD] flex items-center justify-center mx-auto border border-[#168AAD]/30 shadow-soft">
          <Box className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            3D Destination Digital Twin
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Experience spatial WebGL terrain modeling, real-time elevation markers, and simulated time-of-day lighting.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={() => setActiveTab("planner")}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#168AAD] to-[#52B69A] text-white font-bold text-sm shadow-premium hover:from-[#1a9dc5] hover:to-[#5fc4a8] transition-all flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Plan a Trip with 3D Digital Twin</span>
          </button>
          <button
            onClick={() => setActiveTab("planner")}
            className="px-6 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm hover:bg-slate-200 transition cursor-pointer"
          >
            Open Planner
          </button>
        </div>
      </div>
    );
  }

  const dtData = currentPlan.digital_twin_data;

  // Fallback if destination digital twin is not loaded
  const allActivities = currentPlan.itinerary.flatMap(d => [
    ...d.morning_activities,
    ...d.afternoon_activities,
    ...d.evening_activities
  ]);

  const defaultDtData = {
    destination_id: currentPlan.selected_destination.id,
    destination_name: `${currentPlan.selected_destination.name} 3D Digital Twin`,
    center_latitude: currentPlan.selected_destination.latitude,
    center_longitude: currentPlan.selected_destination.longitude,
    base_elevation_m: 1080,
    peak_elevation_m: 1439,
    weather_preset: 'sunny',
    waypoints: allActivities.map((a, i) => ({
      id: a.id,
      name: a.title,
      category: a.category,
      x: ((i % 3) - 1) * 25,
      y: 1.5 + (i * 0.4),
      z: (Math.floor(i / 3) - 1) * 25,
      latitude: a.latitude,
      longitude: a.longitude,
      elevation_m: 1200 + i * 50,
      landmark_type: a.category.toLowerCase().includes('waterfall') ? 'waterfall' : a.category.toLowerCase().includes('fort') ? 'fortress' : 'viewpoint',
      description: a.description,
      photo_url: '',
      weather_impact: a.is_outdoor ? 'Optimal in sunny weather' : 'All-weather indoor friendly',
      day_number: (i % 3) + 1
    })),
    daily_routes: [],
    terrain_features: ['Sahyadri mountain valleys', 'Elevated plateau ridges']
  };

  const activeDtData = dtData || defaultDtData;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#102A43] via-[#0b1928] to-[#102A43] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-white">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-950/80 border border-indigo-500/40 text-indigo-300 text-xs font-bold">
            <Box className="w-3.5 h-3.5 text-indigo-400" />
            <span>WebGL 3D Digital Twin & Terrain Sim</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Virtual 3D Destination Explorer: {currentPlan.selected_destination.name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Rotate, zoom, and simulate route elevations. Test time-of-day lighting (Dawn, Noon, Sunset, Night) and examine how steepness affects walking speeds.
          </p>
        </div>

        {/* View Mode Toggle (3D vs 2D) */}
        <div className="flex items-center gap-2 bg-slate-900/90 p-1.5 rounded-2xl border border-slate-800">
          <button
            onClick={() => setViewMode("3D")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              viewMode === "3D"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>3D Digital Twin</span>
          </button>
          <button
            onClick={() => setViewMode("2D")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              viewMode === "2D"
                ? "bg-[#168AAD] text-white shadow-xs"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Map className="w-3.5 h-3.5" />
            <span>2D Map View</span>
          </button>
        </div>
      </div>

      {/* Main View: 3D Scene or 2D Map */}
      <section>
        {viewMode === "3D" ? (
          <DigitalTwinExplorer data={activeDtData} environmentalData={currentPlan.environmental_data} />
        ) : (
          <div className="bg-white dark:bg-[#102A43] rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-soft h-[600px]">
            <InteractiveMap plan={currentPlan} />
          </div>
        )}
      </section>

      {/* Dynamic What-If Travel Simulator */}
      <section className="pt-4">
        <WhatIfSimulator currentPlan={currentPlan} />
      </section>
    </div>
  );
};
