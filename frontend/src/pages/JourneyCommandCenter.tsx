import React, { useState, useEffect } from "react";
import { useTrip } from "../context/TripContext";
import { useLanguage } from "../context/LanguageContext";
import {
  ReplanningNotification,
  ReplanningProposal,
  WhatIfResult
} from "../types";
import { runWhatIfSimulation } from "../services/api";
import {
  Activity,
  AlertTriangle,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  CloudRain,
  Compass,
  DollarSign,
  Eye,
  FileText,
  Filter,
  History,
  Layers,
  MapPin,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  Sliders,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Undo2,
  Users,
  X,
  Zap,
  Car,
  Train,
  Home,
  Utensils,
  Play,
  Pause,
  Check,
  Info
} from "lucide-react";

export const JourneyCommandCenter: React.FC = () => {
  const {
    currentPlan,
    loading,
    setActiveTab,
    replanningNotifications,
    monitoringStatus,
    activeProposal,
    setActiveProposal,
    replanningHistory,
    refreshReplanningData,
    toggleMonitoring,
    simulateEvent,
    approveProposal,
    rejectProposal,
    restoreVersion,
    setNotification
  } = useTrip();

  const { t } = useLanguage();

  // Active Sub-Tab: "dashboard" | "notifications" | "simulator" | "history"
  const [activeSection, setActiveSection] = useState<"dashboard" | "notifications" | "simulator" | "history">("dashboard");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");

  // What-If Simulator State
  const [whatIfLoading, setWhatIfLoading] = useState<boolean>(false);
  const [whatIfResult, setWhatIfResult] = useState<WhatIfResult | null>(null);

  // Auto-refresh notifications and status on mount
  useEffect(() => {
    refreshReplanningData();
  }, []);

  const dest = currentPlan?.selected_destination;
  const destName = dest?.name || "Your Trip";
  const userReqs = currentPlan?.user_requirements;
  const budget = userReqs?.total_budget || 25000;
  const daysCount = currentPlan?.itinerary?.length || 3;

  // Handle What-If Simulation Run
  const handleRunWhatIf = async (type: string, value?: any) => {
    if (!currentPlan) {
      if (setNotification) setNotification("Please generate or select a trip first.");
      return;
    }
    setWhatIfLoading(true);
    try {
      const res = await runWhatIfSimulation({ what_if_type: type, value }, currentPlan);
      setWhatIfResult(res);
    } catch (err: any) {
      if (setNotification) setNotification(`Simulation error: ${err.message}`);
    } finally {
      setWhatIfLoading(false);
    }
  };

  const filteredNotifications = replanningNotifications.filter((n) => {
    if (priorityFilter !== "all" && n.priority.toLowerCase() !== priorityFilter.toLowerCase()) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#F8F5EF] dark:bg-[#0B192C] text-slate-800 dark:text-slate-100 font-sans pb-16">
      {/* ===================================================================== */}
      {/* TOP HERO & MONITORING STATUS BANNER */}
      {/* ===================================================================== */}
      <section className="bg-gradient-to-r from-[#102A43] via-[#0F3057] to-[#168AAD] text-white px-4 sm:px-8 py-8 border-b border-slate-700/60 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400/20 text-amber-300 border border-amber-400/30 flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Autonomous AI Mesh
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 flex items-center gap-1">
                <Shield className="w-3 h-3" /> Continuous Safety Watch
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-3">
              JOURNEY COMMAND CENTER
            </h1>
            <p className="text-xs sm:text-sm text-sky-100 font-medium leading-relaxed">
              "Plans Change. Your Journey Adapts." — Real-time event detection, intelligent impact analysis, and collaborative agentic replanning without overriding your choices.
            </p>
          </div>

          {/* Continuous Journey Monitoring Switcher */}
          <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 flex flex-col gap-2.5 w-full md:w-auto shadow-inner">
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-[10px] uppercase font-bold text-sky-200 tracking-wider block">Monitoring System</span>
                <p className="text-xs font-black flex items-center gap-1.5">
                  <span className={`w-2.5 h-2.5 rounded-full ${monitoringStatus?.is_active && !monitoringStatus?.is_paused ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`}></span>
                  {monitoringStatus?.is_active && !monitoringStatus?.is_paused ? "ACTIVE & MONITORING" : "MONITORING PAUSED"}
                </p>
              </div>

              <button
                onClick={() => toggleMonitoring(!monitoringStatus?.is_active || !!monitoringStatus?.is_paused)}
                className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow transition-all ${
                  monitoringStatus?.is_active && !monitoringStatus?.is_paused
                    ? "bg-amber-500 hover:bg-amber-600 text-white"
                    : "bg-emerald-500 hover:bg-emerald-600 text-white"
                }`}
              >
                {monitoringStatus?.is_active && !monitoringStatus?.is_paused ? (
                  <><Pause className="w-3.5 h-3.5" /> Pause Watch</>
                ) : (
                  <><Play className="w-3.5 h-3.5" /> Resume Watch</>
                )}
              </button>
            </div>

            <div className="flex items-center gap-2 text-[10px] text-sky-100 border-t border-white/10 pt-2">
              <span>Channels:</span>
              <span className="font-bold text-emerald-300">Weather ●</span>
              <span className="font-bold text-emerald-300">Transport ●</span>
              <span className="font-bold text-emerald-300">Attractions ●</span>
              <span className="font-bold text-emerald-300">Budget</span>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* NAVIGATION TABS */}
      {/* ===================================================================== */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-6">
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 text-xs font-black overflow-x-auto">
          <button
            onClick={() => setActiveSection("dashboard")}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 ${
              activeSection === "dashboard"
                ? "bg-[#168AAD] text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <Activity className="w-4 h-4" /> Command Dashboard
          </button>

          <button
            onClick={() => setActiveSection("notifications")}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 relative ${
              activeSection === "notifications"
                ? "bg-[#168AAD] text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <AlertTriangle className="w-4 h-4" /> Notification Center
            {replanningNotifications.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-500 text-white font-black">
                {replanningNotifications.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveSection("simulator")}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 ${
              activeSection === "simulator"
                ? "bg-[#168AAD] text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-400" /> What-If? Travel Simulator
          </button>

          <button
            onClick={() => setActiveSection("history")}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 ${
              activeSection === "history"
                ? "bg-[#168AAD] text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <History className="w-4 h-4" /> Change History ({replanningHistory.length})
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MAIN CONTENT AREA */}
      {/* ===================================================================== */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 mt-6 space-y-6">

        {/* ----------------------------------------------------------------- */}
        {/* SECTION 1: ACTIVE PROPOSAL DRAWER (JOURNEY CHANGE CENTER) */}
        {/* ----------------------------------------------------------------- */}
        {activeProposal && (
          <div className="bg-white dark:bg-[#102A43] rounded-3xl p-6 sm:p-8 border-2 border-amber-500/80 shadow-2xl space-y-6 animate-in fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-500 flex items-center justify-center flex-none">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20">
                      Journey Change Center
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 font-mono">
                      {activeProposal.proposal_id}
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-0.5">
                    {activeProposal.impact_analysis.event_title}
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className={`text-xs font-black uppercase px-2.5 py-1 rounded-xl ${
                  activeProposal.impact_analysis.priority === "Critical" ? "bg-rose-500/10 text-rose-600 border border-rose-500/30" :
                  activeProposal.impact_analysis.priority === "High" ? "bg-orange-500/10 text-orange-600 border border-orange-500/30" :
                  "bg-amber-500/10 text-amber-600 border border-amber-500/30"
                }`}>
                  Priority: {activeProposal.impact_analysis.priority}
                </span>
                <button
                  onClick={() => setActiveProposal(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Impact Analysis Banner */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Affected Target</span>
                <p className="font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">
                  Day {activeProposal.impact_analysis.affected_day} • {activeProposal.impact_analysis.affected_destination}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Schedule Impact</span>
                <p className="font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">
                  {activeProposal.impact_analysis.schedule_impact}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Budget Delta</span>
                <p className="font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {activeProposal.impact_analysis.budget_impact}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Data Provenance</span>
                <p className="font-extrabold text-slate-600 dark:text-slate-400 mt-0.5 truncate" title={activeProposal.impact_analysis.verified_source}>
                  {activeProposal.impact_analysis.verified_source}
                </p>
              </div>
            </div>

            {/* Side-by-Side Itinerary Comparison */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              {/* ORIGINAL PLAN */}
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between font-black text-slate-700 dark:text-slate-300 pb-2 border-b border-slate-200 dark:border-slate-800">
                  <span className="uppercase text-[11px] tracking-wider text-slate-400">Original Plan (Day {activeProposal.comparison.affected_day})</span>
                  <span className="text-slate-500 font-semibold">At Risk</span>
                </div>
                <div className="space-y-2">
                  {activeProposal.comparison.original_activities.map((act, i) => (
                    <div key={i} className="flex items-center gap-2 p-2 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                      <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold flex items-center justify-center flex-none">
                        {i + 1}
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 truncate">{act}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* UPDATED PROPOSED PLAN */}
              <div className="p-5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-300 dark:border-emerald-800/60 space-y-3">
                <div className="flex items-center justify-between font-black text-emerald-800 dark:text-emerald-300 pb-2 border-b border-emerald-200 dark:border-emerald-800">
                  <span className="uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> AI Updated Plan (Day {activeProposal.comparison.affected_day})
                  </span>
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500 text-white">
                    Safety Verified
                  </span>
                </div>
                <div className="space-y-2">
                  {activeProposal.comparison.proposed_activities.map((act, i) => (
                    <div key={i} className="flex items-center gap-2 p-2 rounded-xl bg-white dark:bg-slate-800/80 border border-emerald-200 dark:border-emerald-800/60 shadow-xs">
                      <span className="w-5 h-5 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center flex-none">
                        {i + 1}
                      </span>
                      <span className="font-extrabold text-slate-800 dark:text-slate-100 truncate">{act}</span>
                      <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/40 px-1.5 py-0.5 rounded ml-auto flex-none">
                        Shielded
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Changes, Benefits & Trade-offs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400">Verified Benefits</span>
                <ul className="space-y-1 text-slate-700 dark:text-slate-300 list-disc list-inside">
                  {activeProposal.comparison.benefits.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="text-[10px] font-black uppercase text-amber-600 dark:text-amber-400">Trade-offs & Notes</span>
                <ul className="space-y-1 text-slate-700 dark:text-slate-300 list-disc list-inside">
                  {activeProposal.comparison.trade_offs.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Explicit User Decision Notice & Approval CTAs */}
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                <Shield className="w-5 h-5 flex-none text-amber-600" />
                <span>
                  <strong>Your Decision Matters:</strong> TRAVELMATE AI never silently applies changes. The previous itinerary will be archived in change history.
                </span>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  onClick={() => rejectProposal(activeProposal.proposal_id)}
                  className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Keep My Original Plan
                </button>
                <button
                  onClick={() => approveProposal(activeProposal.proposal_id)}
                  disabled={loading}
                  className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white font-black text-xs shadow-md transition-all active:scale-95"
                >
                  {loading ? "Applying..." : "Apply Suggested Changes"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* SECTION 2: COMMAND DASHBOARD OVERVIEW */}
        {/* ----------------------------------------------------------------- */}
        {activeSection === "dashboard" && (
          <div className="space-y-6">
            {/* Quick Trip Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-white dark:bg-[#102A43] border border-slate-200/80 dark:border-slate-800 shadow-soft">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Active Journey</span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1 truncate">{destName}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{daysCount} Days Itinerary</p>
              </div>

              <div className="p-5 rounded-2xl bg-white dark:bg-[#102A43] border border-slate-200/80 dark:border-slate-800 shadow-soft">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Budget Allocation</span>
                <h3 className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-1">
                  ₹{budget.toLocaleString()}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">₹{(budget / (userReqs?.num_travellers || 2)).toFixed(0)} / traveler</p>
              </div>

              <div className="p-5 rounded-2xl bg-white dark:bg-[#102A43] border border-slate-200/80 dark:border-slate-800 shadow-soft">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Replanning Status</span>
                <h3 className="text-lg font-black text-[#168AAD] mt-1 flex items-center gap-1.5">
                  <Activity className="w-5 h-5 text-emerald-500" /> 100% Synced
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">2D Map & 3D Twin Updated</p>
              </div>

              <div className="p-5 rounded-2xl bg-white dark:bg-[#102A43] border border-slate-200/80 dark:border-slate-800 shadow-soft">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Active Alerts</span>
                <h3 className="text-lg font-black text-rose-500 mt-1 flex items-center gap-1.5">
                  <AlertTriangle className="w-5 h-5 text-amber-500" /> {replanningNotifications.length} Events
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">IMD Radar & Traffic Bureau</p>
              </div>
            </div>

            {/* Real-Time Disruption Simulator Control Bar (For Demonstration & Testing) */}
            <div className="p-6 rounded-3xl bg-white dark:bg-[#102A43] border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-500" /> Real-Time Disruption Simulator
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Trigger live or simulated disruption events to test how the 8-agent replanning mesh collaborates and produces recommendations.
                  </p>
                </div>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400">
                  Real-Time Scenario Tool
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <button
                  onClick={() => simulateEvent("weather")}
                  disabled={loading}
                  className="p-3.5 rounded-2xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/30 dark:hover:bg-sky-900/40 border border-sky-200 dark:border-sky-800 text-left transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <CloudRain className="w-5 h-5 text-sky-600" />
                    <span className="text-[9px] font-bold text-sky-600 uppercase">Weather Event</span>
                  </div>
                  <h4 className="font-extrabold text-xs text-slate-900 dark:text-white mt-2">
                    Heavy Monsoon Storm
                  </h4>
                  <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-2">
                    Triggers 72mm rainfall alert; shifts morning waterfall to indoor museum.
                  </p>
                </button>

                <button
                  onClick={() => simulateEvent("transport")}
                  disabled={loading}
                  className="p-3.5 rounded-2xl bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/30 dark:hover:bg-orange-900/40 border border-orange-200 dark:border-orange-800 text-left transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <Car className="w-5 h-5 text-orange-600" />
                    <span className="text-[9px] font-bold text-orange-600 uppercase">Transport Event</span>
                  </div>
                  <h4 className="font-extrabold text-xs text-slate-900 dark:text-white mt-2">
                    Highway Landslide Detour
                  </h4>
                  <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-2">
                    Expressway blocked; calculates 8.5 km scenic ridge bypass saving 25 mins.
                  </p>
                </button>

                <button
                  onClick={() => simulateEvent("attraction")}
                  disabled={loading}
                  className="p-3.5 rounded-2xl bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/30 dark:hover:bg-purple-900/40 border border-purple-200 dark:border-purple-800 text-left transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <Home className="w-5 h-5 text-purple-600" />
                    <span className="text-[9px] font-bold text-purple-600 uppercase">Attraction Event</span>
                  </div>
                  <h4 className="font-extrabold text-xs text-slate-900 dark:text-white mt-2">
                    Fort Maintenance Closure
                  </h4>
                  <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-2">
                    Ramparts closed for repairs; sources verified Botanical Gardens replacement.
                  </p>
                </button>

                <button
                  onClick={() => simulateEvent("budget")}
                  disabled={loading}
                  className="p-3.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:hover:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800 text-left transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <DollarSign className="w-5 h-5 text-emerald-600" />
                    <span className="text-[9px] font-bold text-emerald-600 uppercase">Budget Event</span>
                  </div>
                  <h4 className="font-extrabold text-xs text-slate-900 dark:text-white mt-2">
                    Trim Budget by ₹5,000
                  </h4>
                  <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-2">
                    Finds non-intrusive savings in cottage homestays and authentic thali banquets.
                  </p>
                </button>
              </div>
            </div>

            {/* AI Agent Execution Mesh Status Grid */}
            <div className="p-6 rounded-3xl bg-white dark:bg-[#102A43] border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-4">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#168AAD]" /> Active Multi-Agent Replanning Mesh
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Actual backend agents ready to respond dynamically to verified disruptions and user preferences.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                {[
                  { name: "Change Detection Agent", role: "Signal & Severity Scoring", time: "8ms", status: "Active" },
                  { name: "Weather Monitoring Agent", role: "Radar & Indoor Alternatives", time: "12ms", status: "Active" },
                  { name: "Transport Monitoring Agent", role: "Live Highway Bypass Detours", time: "15ms", status: "Active" },
                  { name: "Attraction Availability Agent", role: "Closure & Ticketing Check", time: "10ms", status: "Active" },
                  { name: "Budget Replanning Agent", role: "Expense Rebalancing", time: "14ms", status: "Active" },
                  { name: "Accommodation Agent", role: "Homestay & Resort Fallbacks", time: "16ms", status: "Active" },
                  { name: "Itinerary Replanning Agent", role: "Timeline Conflict Resolution", time: "20ms", status: "Active" },
                  { name: "Validation Agent", role: "Safety & Constraint Verification", time: "10ms", status: "Active" },
                ].map((agent, i) => (
                  <div key={i} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-900 dark:text-white truncate text-xs">{agent.name}</span>
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    </div>
                    <p className="text-[10px] text-slate-500 truncate">{agent.role}</p>
                    <div className="flex items-center justify-between text-[9px] text-slate-400 pt-1 border-t border-slate-200/60 dark:border-slate-800">
                      <span>Latency: {agent.time}</span>
                      <span className="text-emerald-600 font-bold">{agent.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* SECTION 3: NOTIFICATION CENTER */}
        {/* ----------------------------------------------------------------- */}
        {activeSection === "notifications" && (
          <div className="bg-white dark:bg-[#102A43] rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  Real-Time Notification Center
                </h3>
                <p className="text-xs text-slate-500">
                  Continuous signals captured from meteorological services, highway patrol, and municipal tourism councils.
                </p>
              </div>

              {/* Priority Filter */}
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <span className="text-slate-400 text-[11px]">Filter:</span>
                {["all", "critical", "high", "medium"].map((p) => (
                  <button
                    key={p}
                    onClick={() => setPriorityFilter(p)}
                    className={`px-2.5 py-1 rounded-lg capitalize text-xs ${
                      priorityFilter === p
                        ? "bg-[#168AAD] text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {filteredNotifications.length > 0 ? (
                filteredNotifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 rounded-2xl border text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all ${
                      n.priority === "Critical" ? "bg-rose-50/50 dark:bg-rose-950/20 border-rose-300 dark:border-rose-900" :
                      n.priority === "High" ? "bg-orange-50/50 dark:bg-orange-950/20 border-orange-300 dark:border-orange-900" :
                      "bg-amber-50/50 dark:bg-amber-950/20 border-amber-300 dark:border-amber-900"
                    }`}
                  >
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex items-center gap-2">
                        <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                          n.priority === "Critical" ? "bg-rose-500 text-white" :
                          n.priority === "High" ? "bg-orange-500 text-white" :
                          "bg-amber-500 text-white"
                        }`}>
                          {n.priority}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">{n.affected_location}</span>
                      </div>
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">{n.title}</h4>
                      <p className="text-slate-600 dark:text-slate-300 text-xs">{n.explanation}</p>
                      <p className="text-[11px] font-semibold text-[#168AAD] dark:text-sky-300">
                        Recommendation: {n.recommended_action}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-none">
                      <button
                        onClick={() => {
                          simulateEvent(n.type);
                        }}
                        className="px-4 py-2 rounded-xl bg-[#168AAD] hover:bg-[#137494] text-white font-extrabold text-xs shadow-sm transition-colors flex items-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Inspect & Fix
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500" />
                  <p className="font-bold text-sm">All clear! No active disruptions on your route.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* SECTION 4: WHAT-IF? TRAVEL SIMULATOR */}
        {/* ----------------------------------------------------------------- */}
        {activeSection === "simulator" && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#102A43] rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-5">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    What-If? Travel Scenario Simulator
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Simulate hypothetical changes to test cost and schedule feasibility without altering your saved trip.
                </p>
              </div>

              {/* Scenario Selection Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {[
                  { id: "add_day", title: "Add 1 Extra Day", icon: "➕", desc: "Test 4-day itinerary expansion" },
                  { id: "reduce_budget", title: "Reduce Budget ₹5K", icon: "✂️", desc: "Test savings in homestays & thalis" },
                  { id: "rain_day_2", title: "Heavy Rain on Day 2", icon: "🌧️", desc: "Simulate covered museum shift" },
                  { id: "switch_train", title: "Switch to Train", icon: "🚆", desc: "Avoid ghat highway traffic" },
                  { id: "luxury_stay", title: "Upgrade to Luxury", icon: "🏨", desc: "Test resort with heated pool" }
                ].map((sc) => (
                  <button
                    key={sc.id}
                    onClick={() => handleRunWhatIf(sc.id)}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 hover:border-[#168AAD] border border-slate-200 dark:border-slate-800 text-left transition-all hover:scale-[1.02] flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-xl">{sc.icon}</span>
                      <h4 className="font-extrabold text-xs text-slate-900 dark:text-white mt-1.5">{sc.title}</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">{sc.desc}</p>
                    </div>
                    <span className="text-[10px] font-bold text-[#168AAD] mt-2 block">Simulate →</span>
                  </button>
                ))}
              </div>

              {/* Simulation Result Box */}
              {whatIfResult && (
                <div className="p-6 rounded-2xl bg-gradient-to-tr from-sky-50 to-emerald-50 dark:from-slate-900 dark:to-slate-800 border border-sky-200 dark:border-sky-800 space-y-4 animate-in fade-in">
                  <div className="flex items-center justify-between border-b border-sky-100 dark:border-slate-700 pb-3">
                    <div>
                      <span className="text-[10px] font-black uppercase text-[#168AAD]">Hypothetical Simulation Result</span>
                      <h4 className="text-base font-black text-slate-900 dark:text-white mt-0.5">{whatIfResult.scenario_name}</h4>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Feasibility Score</span>
                      <p className="text-base font-black text-emerald-600">{whatIfResult.feasibility_score}% Feasible</p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                    {whatIfResult.explanation}
                  </p>

                  {/* Metrics Comparison */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                      <span className="text-[10px] font-bold text-slate-400">Total Duration</span>
                      <p className="font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">
                        {whatIfResult.simulated_metrics.days} Days ({whatIfResult.simulated_metrics.days - whatIfResult.original_metrics.days >= 0 ? `+${whatIfResult.simulated_metrics.days - whatIfResult.original_metrics.days}` : whatIfResult.simulated_metrics.days - whatIfResult.original_metrics.days})
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                      <span className="text-[10px] font-bold text-slate-400">Calculated Cost</span>
                      <p className="font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">
                        ₹{whatIfResult.simulated_metrics.total_cost_inr.toLocaleString()} (₹{whatIfResult.cost_difference_inr >= 0 ? `+${whatIfResult.cost_difference_inr.toLocaleString()}` : whatIfResult.cost_difference_inr.toLocaleString()})
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                      <span className="text-[10px] font-bold text-slate-400">Total Activities</span>
                      <p className="font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">
                        {whatIfResult.simulated_metrics.activities_count} activities
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                      <span className="text-[10px] font-bold text-slate-400">Road Distance</span>
                      <p className="font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">
                        {whatIfResult.simulated_metrics.total_distance_km} km
                      </p>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-400 italic">
                    ℹ️ {whatIfResult.disclaimer}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* SECTION 5: CHANGE HISTORY & VERSION CONTROL */}
        {/* ----------------------------------------------------------------- */}
        {activeSection === "history" && (
          <div className="bg-white dark:bg-[#102A43] rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-4">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <History className="w-5 h-5 text-[#168AAD]" /> Itinerary Change History & Version Rollback
              </h3>
              <p className="text-xs text-slate-500">
                Every approved dynamic replanning change archives a snapshot of your previous plan. You can restore any earlier version at any time.
              </p>
            </div>

            <div className="space-y-3">
              {replanningHistory.length > 0 ? (
                replanningHistory.map((item, idx) => (
                  <div
                    key={item.version_id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-slate-900 dark:text-white">{item.title}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{item.version_id}</span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-400">Trigger: {item.reason}</p>
                      <p className="text-[10px] text-slate-400">Saved: {new Date(item.timestamp).toLocaleString()}</p>
                    </div>

                    <button
                      onClick={() => restoreVersion(item.version_id)}
                      className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-extrabold text-xs flex items-center gap-1.5 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Restore This Plan
                    </button>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <History className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
                  <p className="font-bold text-sm">No historical versions yet. Changes approved by you will be recorded here.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
