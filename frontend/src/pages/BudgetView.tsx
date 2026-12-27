import React from "react";
import { useTrip } from "../context/TripContext";
import { BudgetChart } from "../components/BudgetChart";
import { WhatIfSimulator } from "../components/WhatIfSimulator";
import {
  DollarSign,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  Layers
} from "lucide-react";

export const BudgetView: React.FC = () => {
  const { currentPlan, setActiveTab, setReplanModalOpen, replanCurrentTrip } = useTrip();

  if (!currentPlan) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-teal-50 dark:bg-teal-950/80 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto border border-teal-200 dark:border-teal-700/60">
          <DollarSign className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          No Budget Active
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Generate an itinerary first to see a full financial breakdown and AI optimization options.
        </p>
        <button
          onClick={() => setActiveTab("planner")}
          className="px-6 py-3 rounded-2xl bg-teal-600 text-white font-bold text-sm shadow-md hover:bg-teal-700 transition-all cursor-pointer"
        >
          Plan a Trip
        </button>
      </div>
    );
  }

  const { budget_breakdown, optimizer_verdict, selected_destination, selected_hotel, selected_transport } = currentPlan;

  const handleApplyCheaperHotel = () => {
    replanCurrentTrip("budget", {
      accommodation_preference: "Budget"
    });
  };

  const handleApplyTrain = () => {
    replanCurrentTrip("budget", {
      preferred_transport: "Train"
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/80 border border-teal-200 dark:border-teal-700/60 text-teal-800 dark:text-teal-300 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>Budget Estimation & Optimizer Agent</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Financial Breakdown & Cost Intelligence
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl mt-1">
            Complete itemized accounting for {selected_destination.name} with real-time budget capping.
          </p>
        </div>

        <button
          onClick={() => setReplanModalOpen(true)}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-teal-700 dark:bg-slate-800 dark:hover:bg-teal-600 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer border border-slate-700"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Adjust Budget Target</span>
        </button>
      </div>

      {/* Interactive Expense Chart */}
      <BudgetChart
        budget={budget_breakdown}
        numTravelers={currentPlan.user_requirements.num_travellers}
        onOptimizeClick={() => setReplanModalOpen(true)}
      />

      {/* Optimizer Decisions & Explainable Rationale */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/80 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
              Optimizer Agent Verdict: {optimizer_verdict.status}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cross-reconciles transport, hotel tiers, and activities to enforce spending limits.
            </p>
          </div>
        </div>

        {/* Explainable Reasoning Bullets */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
            Explainable Optimization Logic:
          </h4>
          <div className="space-y-2">
            {optimizer_verdict.explainable_notes?.map((note, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{note}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Cost Savings & Conflicts */}
        {optimizer_verdict.cost_saved_inr > 0 && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200 flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                Optimizer Savings Achieved
              </span>
              <p className="text-xs text-emerald-700 dark:text-emerald-300">
                Reduced initial estimates by re-matching accommodation and transit options.
              </p>
            </div>
            <span className="text-lg font-black text-emerald-800 dark:text-emerald-400">
              ₹{optimizer_verdict.cost_saved_inr.toLocaleString()} Saved
            </span>
          </div>
        )}

        {/* Quick Trade-Off Action Buttons */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Recommended Trade-off Adjustments:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={handleApplyCheaperHotel}
              className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 hover:bg-teal-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 hover:border-teal-300 text-left transition-all flex items-center justify-between group cursor-pointer"
            >
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-teal-900 dark:group-hover:text-teal-300">
                  Switch to Budget Accommodation
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Save ₹3,000 – ₹6,000 by selecting top-rated verified homestays
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-600 shrink-0" />
            </button>

            <button
              onClick={handleApplyTrain}
              className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 hover:bg-teal-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 hover:border-teal-300 text-left transition-all flex items-center justify-between group cursor-pointer"
            >
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-teal-900 dark:group-hover:text-teal-300">
                  Choose Vande Bharat / Superfast Express
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Save up to 45% compared to peak airfares
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-600 shrink-0" />
            </button>
          </div>
        </div>

      </div>

      {/* Dynamic What-If Travel Simulator */}
      <WhatIfSimulator currentPlan={currentPlan} />

    </div>
  );
};
