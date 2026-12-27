import React, { useState } from "react";
import { useTrip } from "../context/TripContext";
import { useLanguage } from "../context/LanguageContext";
import { AgentControlCenter } from "../components/AgentControlCenter";
import {
  Sparkles,
  MapPin,
  Calendar,
  DollarSign,
  Users,
  Car,
  Home,
  Heart,
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Bot,
  Cpu,
  Box,
  Sliders,
  Receipt,
  Sun,
  CloudRain,
  ShieldAlert,
  CheckCircle2,
  TrendingUp,
  Bookmark,
  Plane,
  Clock,
  Compass,
  Zap,
  Activity,
  Search
} from "lucide-react";
import { GroupMember } from "../types";

export const PlannerDashboard: React.FC = () => {
  const { generatePlan, loading, activeAgentName, currentPlan, savedTrips, setActiveTab, setNotification } = useTrip();
  const { t } = useLanguage();

  // Mode: "dashboard" vs "wizard"
  const [activeViewMode, setActiveViewMode] = useState<"dashboard" | "wizard">(
    currentPlan ? "dashboard" : "wizard"
  );

  // Wizard Step: 1 = Destination, 2 = Dates & Travelers, 3 = Budget & Stays, 4 = Interests & AI Prompt
  const [wizardStep, setWizardStep] = useState<number>(1);

  // Form states
  const [naturalPrompt, setNaturalPrompt] = useState<string>("");
  const [startingLocation, setStartingLocation] = useState<string>("");
  const [destinationChoice, setDestinationChoice] = useState<string>("");
  const [customDestination, setCustomDestination] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("2026-12-10");
  const [endDate, setEndDate] = useState<string>("2026-12-14");
  const [budget, setBudget] = useState<number>(20000);
  const [travellers, setTravellers] = useState<number>(2);
  const [travelType, setTravelType] = useState<string>("Couple");
  const [transport, setTransport] = useState<string>("Any");
  const [accommodation, setAccommodation] = useState<string>("Mid-range");
  const [interests, setInterests] = useState<string[]>([
    "Nature",
    "Mountains",
    "Photography"
  ]);
  const [additionalNotes, setAdditionalNotes] = useState<string>("");

  // Group Travel
  const [groupMembers, setGroupMembers] = useState<GroupMember[]>([]);
  const [newMemberName, setNewMemberName] = useState<string>("");
  const [newMemberInterests, setNewMemberInterests] = useState<string[]>(["Adventure"]);
  const [newMemberBudget, setNewMemberBudget] = useState<string>("");

  const destinationCards = [
    {
      name: "Mahabaleshwar",
      state: "Maharashtra",
      image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=500&q=80",
      tag: "Hill Station",
      cost: "₹18,000 - ₹22,000"
    },
    {
      name: "Goa",
      state: "West Coast",
      image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=500&q=80",
      tag: "Coastal Vibe",
      cost: "₹20,000 - ₹26,000"
    },
    {
      name: "Manali",
      state: "Himachal Pradesh",
      image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=500&q=80",
      tag: "Himalayan Adventures",
      cost: "₹18,000 - ₹24,000"
    },
    {
      name: "Jaipur",
      state: "Rajasthan",
      image: "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=500&q=80",
      tag: "Heritage & Forts",
      cost: "₹16,000 - ₹20,000"
    },
    {
      name: "Kerala",
      state: "Munnar & Alleppey",
      image: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=500&q=80",
      tag: "Tea Hills & Waters",
      cost: "₹24,000 - ₹30,000"
    },
    {
      name: "custom",
      nameLabel: "Suggest / Custom Location",
      state: "Let AI recommend best match",
      image: "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=500&q=80",
      tag: "AI Open Recommendation",
      cost: "Adaptive Budget"
    }
  ];

  const travelTypes = ["Solo", "Couple", "Family", "Friends Group", "Business"];
  const transportModes = ["Any", "Cab / Self-Drive", "Train", "Flight", "Bus"];
  const accommodationTiers = ["Budget", "Mid-range", "Luxury / Resort"];
  const allInterests = [
    "Nature",
    "Mountains",
    "Beaches",
    "Adventure",
    "Historical Places",
    "Food",
    "Shopping",
    "Photography",
    "Culture",
    "Wellness & Spa"
  ];

  const handleInterestToggle = (item: string) => {
    if (interests.includes(item)) {
      setInterests(interests.filter((i) => i !== item));
    } else {
      setInterests([...interests, item]);
    }
  };

  const handleAddGroupMember = () => {
    if (!newMemberName.trim()) return;
    const member: GroupMember = {
      name: newMemberName.trim(),
      interests: newMemberInterests,
      budget_preference: newMemberBudget ? parseInt(newMemberBudget) : undefined
    };
    setGroupMembers([...groupMembers, member]);
    setNewMemberName("");
    setNewMemberBudget("");
    setTravellers(groupMembers.length + 2);
    setTravelType("Friends Group");
  };

  const handleRemoveGroupMember = (index: number) => {
    const updated = groupMembers.filter((_, i) => i !== index);
    setGroupMembers(updated);
    setTravellers(Math.max(1, updated.length + 1));
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (loading) return;

    if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
      setNotification("Error: Return date must be on or after departure date.");
      return;
    }

    const safeBudget = Number.isFinite(budget) && budget >= 0 ? budget : 20000;
    const safeTravellers = Number.isFinite(travellers) && travellers >= 1 ? Math.floor(travellers) : 2;

    const dest = destinationChoice === "custom"
      ? (customDestination.trim() || undefined)
      : (destinationChoice.trim() || undefined);

    const payload = {
      raw_prompt: naturalPrompt.trim() || undefined,
      user_requirements: {
        starting_location: startingLocation.trim() || undefined,
        preferred_destination: dest,
        start_date: startDate,
        end_date: endDate,
        total_budget: safeBudget,
        num_travellers: safeTravellers,
        travel_type: travelType,
        preferred_transport: transport !== "Any" ? transport : undefined,
        interests: interests,
        accommodation_preference: accommodation,
        group_members: groupMembers.length > 0 ? groupMembers : undefined,
        additional_notes: additionalNotes.trim() || undefined
      }
    };

    generatePlan(payload);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

      {/* Mode Switcher Banner (Dashboard vs AI Wizard) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#168AAD]/10 text-[#168AAD] dark:text-[#76C7E8] text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Travel Control Suite</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {activeViewMode === "dashboard" ? "Personalized Travel Dashboard" : "Interactive AI Trip Planner"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {activeViewMode === "dashboard"
              ? "Monitor active trips, real-time weather alerts, budget surpluses, and agent trace metrics."
              : "Step-by-step guided trip creation wizard powered by 8 specialized LangGraph agents."}
          </p>
        </div>

        {/* View Toggle Tabs */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setActiveViewMode("dashboard")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeViewMode === "dashboard"
                ? "bg-[#168AAD] text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Overview Dashboard</span>
          </button>

          <button
            onClick={() => setActiveViewMode("wizard")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeViewMode === "wizard"
                ? "bg-[#FF9F43] text-[#102A43] shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Plan a New Trip</span>
          </button>

          <button
            onClick={() => setActiveTab("build-journey")}
            className="px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 bg-gradient-to-r from-[#168AAD] to-[#52B69A] text-white shadow-xs hover:scale-105"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Build My Journey</span>
          </button>

          <button
            onClick={() => setActiveTab("command-center")}
            className="px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs hover:scale-105"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Command Center</span>
          </button>
        </div>
      </div>

      {/* Polished Loading Overlay with Active Agent Highlight */}
      {loading && (
        <div className="fixed inset-0 z-50 bg-[#102A43]/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 rounded-3xl p-8 max-w-lg w-full text-center space-y-6 shadow-floating">
            <div className="w-16 h-16 rounded-2xl bg-[#168AAD]/15 text-[#168AAD] flex items-center justify-center mx-auto">
              <Cpu className="w-8 h-8 animate-spin" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                LangGraph Agents Are Orchestrating...
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeAgentName
                  ? `Active: ${activeAgentName}`
                  : "Resolving constraints, checking weather forecasts & optimizing routes..."}
              </p>
            </div>

            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
              <div className="bg-gradient-to-r from-[#168AAD] via-[#76C7E8] to-[#FF9F43] h-full w-full animate-pulse" />
            </div>

            <div className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
              Balancing 100% budget cap • Reconciling outdoor rainfall contingencies
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* SECTION 3: MODERN DASHBOARD VIEW                             */}
      {/* ============================================================ */}
      {activeViewMode === "dashboard" && (
        <div className="space-y-8">

          {/* 1. Personalized Welcome & Quick Search */}
          <div className="bg-gradient-to-r from-[#102A43] via-[#168AAD] to-[#102A43] rounded-3xl p-6 sm:p-8 text-white shadow-premium flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2">
              <span className="text-xs uppercase font-extrabold tracking-wider text-[#FF9F43]">
                Welcome Back, Traveler
              </span>
              <h2 className="text-2xl sm:text-3xl font-black">
                Ready for your next journey?
              </h2>
              <p className="text-xs sm:text-sm text-cyan-100/90 max-w-xl">
                Your AI agent mesh is running in the background. Check your current active trip, budget surplus, or launch a quick search.
              </p>
            </div>

            <button
              onClick={() => setActiveViewMode("wizard")}
              className="px-6 py-3 rounded-2xl bg-[#FF9F43] hover:bg-[#ff8f24] text-[#102A43] font-black text-xs uppercase tracking-wider shadow-glow-orange transition-all hover:scale-105 cursor-pointer shrink-0"
            >
              + Create New Trip
            </button>
          </div>

          {/* Quick Search Strip */}
          <div className="glass-panel dark:bg-[#102A43]/90 rounded-2xl p-4 shadow-soft border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row items-center gap-3">
            <Search className="w-4 h-4 text-[#168AAD] shrink-0 hidden sm:block" />
            <input
              type="text"
              placeholder="Ask anything or enter a destination (e.g. '3-day trek in Mahabaleshwar with ₹20,000 budget')..."
              value={naturalPrompt}
              onChange={(e) => setNaturalPrompt(e.target.value)}
              className="flex-1 w-full bg-transparent text-xs font-semibold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
            />
            <button
              disabled={loading}
              onClick={() => {
                if (naturalPrompt.trim()) {
                  generatePlan({ raw_prompt: naturalPrompt });
                } else {
                  setActiveViewMode("wizard");
                }
              }}
              className="w-full sm:w-auto px-5 py-2 rounded-xl bg-[#168AAD] text-white text-xs font-bold hover:bg-[#102A43] transition cursor-pointer disabled:opacity-60"
            >
              Generate AI Plan
            </button>
          </div>

          {/* 2. Active / Upcoming Trip Card (If Available) */}
          {currentPlan ? (
            <div className="bg-white dark:bg-[#102A43] rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-xs font-bold mb-1 border border-emerald-300 dark:border-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Active Synchronized Itinerary</span>
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                    {currentPlan.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {currentPlan.selected_destination.name} • {currentPlan.itinerary.length} Days • {currentPlan.user_requirements.num_travellers} Travelers
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setActiveTab("itinerary")}
                    className="px-4 py-2 rounded-xl bg-[#168AAD] hover:bg-[#102A43] text-white text-xs font-bold transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Full Itinerary</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setActiveTab("digital-twin")}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>3D Digital Twin</span>
                    <Box className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setActiveTab("budget")}
                    className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Budget & What-If</span>
                  </button>
                </div>
              </div>

              {/* 3 Metric Summary Cards in Active Trip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Budget Status */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Budget Status</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-black text-slate-900 dark:text-white">
                      ₹{currentPlan.budget_breakdown.total_estimated_budget_inr.toLocaleString()}
                    </span>
                    <span className="text-xs text-slate-500">
                      / ₹{currentPlan.budget_breakdown.user_budget_inr.toLocaleString()}
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    ✓ Surplus buffer: ₹{currentPlan.budget_breakdown.remaining_budget_inr.toLocaleString()}
                  </p>
                </div>

                {/* Weather Forecast */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Weather Overview</span>
                  <div className="flex items-center gap-2">
                    <Sun className="w-5 h-5 text-amber-500" />
                    <span className="text-base font-bold text-slate-900 dark:text-white">
                      {currentPlan.weather_forecasts?.[0]?.condition || "Clear & Sunny"} ({currentPlan.weather_forecasts?.[0]?.temp_c || 22}°C)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Rain probability: {currentPlan.weather_forecasts?.[0]?.precipitation_chance_pct || 10}% • {currentPlan.weather_forecasts?.[0]?.disruption_risk || "Low"} risk
                  </p>
                </div>

                {/* Accommodation & Transit */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Stay & Transit</span>
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    🏨 {currentPlan.selected_hotel?.name || "Curated Hotel"}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    🚗 {currentPlan.selected_transport ? `${currentPlan.selected_transport.mode} (${currentPlan.selected_transport.provider})` : "Private Cab"}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#102A43] rounded-3xl p-8 border border-slate-200/80 dark:border-slate-800 shadow-soft text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#168AAD]/10 text-[#168AAD] flex items-center justify-center mx-auto">
                <Calendar className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                No Active Trip Generated Yet
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Use the interactive AI wizard to plan your personalized itinerary powered by real-time agentic reasoning.
              </p>
              <div className="flex justify-center gap-3">
                <button
                  onClick={() => setActiveViewMode("wizard")}
                  className="px-6 py-2.5 rounded-xl bg-[#168AAD] text-white text-xs font-bold shadow-xs hover:bg-[#102A43] transition cursor-pointer"
                >
                  Start Trip Wizard
                </button>
              </div>
            </div>
          )}

          {/* 3. Recommended & Recently Explored Destinations */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Recommended Destinations For You
              </h3>
              <button
                onClick={() => setActiveTab("destinations")}
                className="text-xs font-bold text-[#168AAD] hover:underline"
              >
                Explore All →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {destinationCards.slice(0, 4).map((d) => (
                <div
                  key={d.name}
                  onClick={() => {
                    setDestinationChoice(d.name);
                    setActiveViewMode("wizard");
                  }}
                  className="bg-white dark:bg-[#102A43] rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 shadow-soft hover:shadow-premium transition cursor-pointer group"
                >
                  <div className="relative h-36 overflow-hidden">
                    <img
                      src={d.image}
                      alt={d.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 to-transparent" />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/90 text-[10px] font-bold text-slate-900 dark:text-white">
                      {d.tag}
                    </span>
                    <div className="absolute bottom-2 left-2 text-white">
                      <h4 className="font-bold text-sm">{d.name}</h4>
                      <p className="text-[10px] text-slate-300">{d.state}</p>
                    </div>
                  </div>
                  <div className="p-3 flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">Est. Cost</span>
                    <span className="font-bold text-slate-900 dark:text-white">{d.cost}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Recent AI Activity Control Center Showcase */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Cpu className="w-5 h-5 text-[#168AAD]" />
                <span>Multi-Agent AI Control Center</span>
              </h3>
              <span className="text-xs text-slate-400 font-mono">
                {currentPlan ? "Synced with active plan" : "Idle"}
              </span>
            </div>
            <AgentControlCenter compact />
          </div>

        </div>
      )}

      {/* ============================================================ */}
      {/* SECTION 4: INTERACTIVE MULTI-STEP AI TRIP PLANNER WIZARD     */}
      {/* ============================================================ */}
      {activeViewMode === "wizard" && (
        <div className="space-y-8">

          {/* Wizard Step Progress Indicator */}
          <div className="bg-white dark:bg-[#102A43] rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-soft">
            <div className="flex items-center justify-between max-w-3xl mx-auto">
              {[
                { step: 1, label: "Destination" },
                { step: 2, label: "Dates & Travelers" },
                { step: 3, label: "Budget & Stays" },
                { step: 4, label: "Interests & AI Prompt" }
              ].map((s, idx) => {
                const isCurrent = wizardStep === s.step;
                const isPassed = wizardStep > s.step;
                return (
                  <React.Fragment key={s.step}>
                    <div
                      onClick={() => setWizardStep(s.step)}
                      className="flex flex-col items-center gap-1.5 cursor-pointer group"
                    >
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                          isCurrent
                            ? "bg-[#168AAD] text-white ring-4 ring-[#168AAD]/20 scale-105"
                            : isPassed
                            ? "bg-emerald-500 text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                        }`}
                      >
                        {isPassed ? "✓" : s.step}
                      </div>
                      <span
                        className={`text-[11px] font-bold ${
                          isCurrent
                            ? "text-[#168AAD] dark:text-[#76C7E8]"
                            : isPassed
                            ? "text-slate-800 dark:text-slate-200"
                            : "text-slate-400"
                        }`}
                      >
                        {s.label}
                      </span>
                    </div>

                    {idx < 3 && (
                      <div
                        className={`flex-1 h-1 mx-2 rounded-full transition-all ${
                          wizardStep > idx + 1
                            ? "bg-emerald-500"
                            : "bg-slate-200 dark:bg-slate-800"
                        }`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Wizard Form Container */}
          <div className="bg-white dark:bg-[#102A43] rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-8">

            {/* STEP 1: Destination Selection Cards */}
            {wizardStep === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">
                    Step 1: Choose Your Destination & Starting Point
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Select a popular destination or enter a custom city anywhere in India.
                  </p>
                </div>

                {/* Starting Location Input */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Plane className="w-4 h-4 text-[#168AAD]" />
                    Where are you starting your journey from?
                  </label>
                  <input
                    type="text"
                    value={startingLocation}
                    onChange={(e) => setStartingLocation(e.target.value)}
                    placeholder="e.g. Mumbai, Pune, New Delhi, Bengaluru"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#168AAD]"
                  />
                </div>

                {/* Destination Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {destinationCards.map((d) => {
                    const isSelected = destinationChoice === d.name;
                    return (
                      <div
                        key={d.name}
                        onClick={() => setDestinationChoice(d.name)}
                        className={`rounded-2xl overflow-hidden border-2 transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? "border-[#168AAD] shadow-glow-teal ring-2 ring-[#168AAD]/30 scale-[1.02]"
                            : "border-slate-200 dark:border-slate-800 hover:border-slate-300 opacity-90"
                        }`}
                      >
                        <div className="relative h-40 overflow-hidden">
                          <img
                            src={d.image}
                            alt={d.name}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent" />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/90 text-[10px] font-extrabold text-slate-900 dark:text-white">
                            {d.tag}
                          </span>
                          {isSelected && (
                            <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#168AAD] text-white text-[10px] font-extrabold flex items-center gap-1">
                              ✓ Selected
                            </span>
                          )}
                          <div className="absolute bottom-2 left-3 text-white">
                            <h4 className="font-extrabold text-base">{d.nameLabel || d.name}</h4>
                            <p className="text-[11px] text-slate-200">{d.state}</p>
                          </div>
                        </div>

                        <div className="p-3 bg-slate-50 dark:bg-slate-900 flex items-center justify-between text-xs">
                          <span className="text-slate-500">{d.cost}</span>
                          <span className="font-bold text-[#168AAD]">
                            {isSelected ? "Active" : "Select"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Custom Destination Input if custom chosen */}
                {destinationChoice === "custom" && (
                  <div className="p-4 rounded-2xl bg-cyan-50/50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800 space-y-2">
                    <label className="text-xs font-bold text-cyan-900 dark:text-cyan-200 uppercase tracking-wider">
                      Specify Custom Destination (or leave blank to let AI recommend)
                    </label>
                    <input
                      type="text"
                      value={customDestination}
                      onChange={(e) => setCustomDestination(e.target.value)}
                      placeholder="e.g. Udaipur, Shimla, Coorg, Hampi"
                      className="w-full px-4 py-2.5 rounded-xl border border-cyan-300 dark:border-cyan-700 bg-white dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                )}
              </div>
            )}

            {/* STEP 2: Dates, Travelers & Travel Style */}
            {wizardStep === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">
                    Step 2: Dates, Travelers & Group Preferences
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Configure dates and group dynamics. TravelMate calculates satisfaction scores for group travel.
                  </p>
                </div>

                {/* Dates & Travelers Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#168AAD]" /> Departure Date
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#168AAD]" /> Return Date
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#168AAD]" /> Total Travelers
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={travellers}
                      onChange={(e) => setTravellers(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                {/* Travel Style Selector */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Travel Group Style
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {travelTypes.map((type) => {
                      const isSelected = travelType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setTravelType(type)}
                          className={`p-3 rounded-2xl border text-xs font-extrabold transition cursor-pointer text-center ${
                            isSelected
                              ? "bg-[#168AAD] text-white border-[#168AAD] shadow-xs"
                              : "bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100"
                          }`}
                        >
                          {type}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Group Travel Consensus Sub-panel */}
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-[#168AAD]" />
                        Group Travel Consensus Members (Optional)
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Add friends to automatically resolve conflicting activity preferences.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      placeholder="Friend's Name"
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                    />
                    <input
                      type="number"
                      placeholder="Budget Max ₹"
                      value={newMemberBudget}
                      onChange={(e) => setNewMemberBudget(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-800 font-semibold text-slate-900 dark:text-white w-28"
                    />
                    <button
                      type="button"
                      onClick={handleAddGroupMember}
                      className="px-3.5 py-1.5 rounded-xl bg-[#168AAD] text-white text-xs font-bold hover:bg-[#102A43] transition cursor-pointer"
                    >
                      + Add Member
                    </button>
                  </div>

                  {groupMembers.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {groupMembers.map((m, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-2 px-3 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200"
                        >
                          <span>{m.name}</span>
                          {m.budget_preference && (
                            <span className="text-[10px] text-[#168AAD]">₹{m.budget_preference}</span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveGroupMember(i)}
                            className="text-rose-500 hover:text-rose-700 cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 3: Budget Slider, Transport & Accommodation */}
            {wizardStep === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">
                    Step 3: Budget Slider & Hospitality Tiers
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Set a strict budget cap. The Optimization Agent automatically enforces this across hotel, transit, and food.
                  </p>
                </div>

                {/* Budget Slider */}
                <div className="p-6 rounded-2xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 border border-amber-300/40 dark:border-amber-700/40 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-extrabold uppercase text-amber-800 dark:text-amber-300 tracking-wider">
                      Total Trip Budget Target
                    </span>
                    <span className="text-2xl font-black text-[#FF9F43]">
                      ₹{budget.toLocaleString()}
                    </span>
                  </div>

                  <input
                    type="range"
                    min={5000}
                    max={120000}
                    step={2500}
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    className="w-full accent-[#FF9F43] cursor-pointer"
                  />

                  <div className="flex justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    <span>₹5,000 (Backpacker)</span>
                    <span>₹20,000 (Comfortable Standard)</span>
                    <span>₹60,000+ (Luxury)</span>
                  </div>
                </div>

                {/* Transport Mode & Accommodation Preference */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Transport */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Car className="w-4 h-4 text-[#168AAD]" />
                      Preferred Transport Mode
                    </label>
                    <div className="space-y-2">
                      {transportModes.map((m) => (
                        <label
                          key={m}
                          className={`flex items-center justify-between p-3 rounded-xl border text-xs font-bold cursor-pointer transition ${
                            transport === m
                              ? "bg-[#168AAD]/10 border-[#168AAD] text-[#168AAD] dark:text-[#76C7E8]"
                              : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          <span>{m}</span>
                          <input
                            type="radio"
                            name="transport"
                            checked={transport === m}
                            onChange={() => setTransport(m)}
                            className="accent-[#168AAD]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Accommodation */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Home className="w-4 h-4 text-[#168AAD]" />
                      Stay / Hotel Preference
                    </label>
                    <div className="space-y-2">
                      {accommodationTiers.map((tier) => (
                        <label
                          key={tier}
                          className={`flex items-center justify-between p-3 rounded-xl border text-xs font-bold cursor-pointer transition ${
                            accommodation === tier
                              ? "bg-[#168AAD]/10 border-[#168AAD] text-[#168AAD] dark:text-[#76C7E8]"
                              : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          <span>{tier}</span>
                          <input
                            type="radio"
                            name="accommodation"
                            checked={accommodation === tier}
                            onChange={() => setAccommodation(tier)}
                            className="accent-[#168AAD]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: Visual Interest Chips & Natural Language Prompt */}
            {wizardStep === 4 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">
                    Step 4: Interests & Natural Language Vision
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Select favorite activities or type freely. The AI extracts implicit preferences automatically.
                  </p>
                </div>

                {/* Interest Chips */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Select Your Travel Interests (Multiple)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {allInterests.map((item) => {
                      const isSelected = interests.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => handleInterestToggle(item)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                            isSelected
                              ? "bg-[#168AAD] text-white shadow-xs"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                          }`}
                        >
                          {isSelected ? `✓ ${item}` : item}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Natural Language Prompt Box */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Bot className="w-4 h-4 text-[#168AAD]" />
                    Conversational AI Prompt Box (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={naturalPrompt}
                    onChange={(e) => setNaturalPrompt(e.target.value)}
                    placeholder="e.g. 'Plan a 3-day romantic trip from Pune to Mahabaleshwar with focus on scenic viewpoints, sunset photography, and authentic strawberry desserts...'"
                    className="w-full p-3.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#168AAD]"
                  />
                </div>

                {/* Additional Notes */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Special Requirements / Dietary Constraints (Optional)
                  </label>
                  <input
                    type="text"
                    value={additionalNotes}
                    onChange={(e) => setAdditionalNotes(e.target.value)}
                    placeholder="e.g. Pure vegetarian food, elder-friendly walking trails, photography stops"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                {/* Prompt Suggestions */}
                <div className="space-y-1.5 pt-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Quick Sample Prompts:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "3-day trip from Pune to Mahabaleshwar for 5 friends with ₹20k budget",
                      "4-day romantic beach & sunset getaway in Goa under ₹25k",
                      "Budget mountain hiking trip in Manali with snow activities"
                    ].map((p, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setNaturalPrompt(p)}
                        className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        ⚡ "{p}"
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Wizard Navigation Footer */}
            <div className="flex items-center justify-between pt-6 border-t border-slate-100 dark:border-slate-800">
              {wizardStep > 1 ? (
                <button
                  type="button"
                  onClick={() => setWizardStep(wizardStep - 1)}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              ) : (
                <div />
              )}

              {wizardStep < 4 ? (
                <button
                  type="button"
                  onClick={() => setWizardStep(wizardStep + 1)}
                  className="px-6 py-2.5 rounded-xl bg-[#168AAD] hover:bg-[#102A43] text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <span>Next Step</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleSubmit()}
                  className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-[#FF9F43] to-[#ff8f24] hover:from-[#ff8f24] hover:to-[#e67e15] text-[#102A43] font-black text-xs uppercase tracking-wider shadow-glow-orange transition-all hover:scale-105 flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4 text-[#102A43]" />
                  <span>Generate My AI Travel Plan</span>
                </button>
              )}
            </div>

          </div>

        </div>
      )}

    </div>
  );
};
