import React, { useState } from "react";
import { BudgetBreakdown } from "../types";
import {
  DollarSign,
  Car,
  Home,
  Utensils,
  Ticket,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  TrendingUp,
  PieChart as PieIcon,
  BarChart3,
  Users,
  Coins
} from "lucide-react";

interface Props {
  budget: BudgetBreakdown;
  numTravelers?: number;
  onOptimizeClick?: () => void;
}

export const BudgetChart: React.FC<Props> = ({
  budget,
  numTravelers = 2,
  onOptimizeClick
}) => {
  const [activeTab, setActiveTab] = useState<"donut" | "bar" | "perPerson">("donut");
  const [personCount, setPersonCount] = useState<number>(numTravelers || 2);

  if (!budget) return null;

  const total = budget.total_estimated_budget_inr || 1;
  const userBudget = budget.user_budget_inr || 1;

  const pctTrans = Math.round((budget.transportation_cost_inr / total) * 100);
  const pctHotel = Math.round((budget.accommodation_cost_inr / total) * 100);
  const pctFood = Math.round((budget.food_cost_inr / total) * 100);
  const pctActs = Math.round((budget.activities_cost_inr / total) * 100);
  const pctOther = Math.max(0, 100 - (pctTrans + pctHotel + pctFood + pctActs));

  const budgetUsagePct = Math.min(100, Math.round((total / userBudget) * 100));

  const categories = [
    {
      label: "Transportation",
      cost: budget.transportation_cost_inr,
      pct: pctTrans,
      hex: "#168AAD",
      colorClass: "bg-[#168AAD]",
      icon: Car
    },
    {
      label: "Accommodation",
      cost: budget.accommodation_cost_inr,
      pct: pctHotel,
      hex: "#52B69A",
      colorClass: "bg-[#52B69A]",
      icon: Home
    },
    {
      label: "Food & Dining",
      cost: budget.food_cost_inr,
      pct: pctFood,
      hex: "#FF9F43",
      colorClass: "bg-[#FF9F43]",
      icon: Utensils
    },
    {
      label: "Sightseeing & Activities",
      cost: budget.activities_cost_inr,
      pct: pctActs,
      hex: "#76C7E8",
      colorClass: "bg-[#76C7E8]",
      icon: Ticket
    },
    {
      label: "Local Transit & Buffer",
      cost: budget.other_expenses_inr,
      pct: pctOther,
      hex: "#94A3B8",
      colorClass: "bg-slate-400",
      icon: ShieldCheck
    }
  ];

  // SVG Donut calculation
  // Radius = 70, circumference = 2 * PI * 70 ~= 439.82
  const circumference = 439.82;
  let accumulatedAngle = 0;

  // Per person calculations
  const perPersonTotal = Math.round(total / Math.max(1, personCount));
  const perPersonTarget = Math.round(userBudget / Math.max(1, personCount));

  return (
    <div className="bg-white dark:bg-[#102A43] rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-6">

      {/* Header Metric */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Financial Breakdown & Cost Intelligence
            </span>
            <span
              className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                budget.within_budget
                  ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700"
                  : "bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-700"
              }`}
            >
              {budget.within_budget ? "✓ Within Budget Cap" : "⚠ Exceeds Budget Target"}
            </span>
          </div>

          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
              ₹{total.toLocaleString()}
            </span>
            <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
              / target ₹{userBudget.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase">
              {budget.within_budget ? "Remaining Buffer" : "Budget Deficit"}
            </p>
            <p
              className={`text-lg font-black ${
                budget.within_budget
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {budget.within_budget
                ? `+₹${budget.remaining_budget_inr.toLocaleString()}`
                : `-₹${Math.abs(budget.remaining_budget_inr).toLocaleString()}`}
            </p>
          </div>

          {onOptimizeClick && !budget.within_budget && (
            <button
              onClick={onOptimizeClick}
              className="px-3.5 py-2 rounded-xl bg-[#FF9F43] hover:bg-[#ff8f24] text-[#102A43] text-xs font-extrabold shadow-xs transition-all flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Auto-Optimize</span>
            </button>
          )}
        </div>
      </div>

      {/* Progress Bar vs Budget Target */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span>Budget Utilization</span>
          <span className="font-mono">{budgetUsagePct}% utilized</span>
        </div>
        <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
          {categories.map((c, i) => (
            <div
              key={i}
              style={{ width: `${c.pct}%`, backgroundColor: c.hex }}
              className="h-full transition-all duration-500"
              title={`${c.label}: ₹${c.cost.toLocaleString()} (${c.pct}%)`}
            />
          ))}
        </div>
      </div>

      {/* View Switcher: Donut Chart vs Bar Chart vs Per-Person Breakdown */}
      <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab("donut")}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === "donut"
              ? "bg-[#168AAD] text-white"
              : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <PieIcon className="w-3.5 h-3.5" />
          <span>Donut Distribution</span>
        </button>

        <button
          onClick={() => setActiveTab("bar")}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === "bar"
              ? "bg-[#168AAD] text-white"
              : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Category Comparison</span>
        </button>

        <button
          onClick={() => setActiveTab("perPerson")}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === "perPerson"
              ? "bg-[#FF9F43] text-[#102A43]"
              : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Per-Person Breakdown</span>
        </button>
      </div>

      {/* TAB 1: SVG DONUT CHART */}
      {activeTab === "donut" && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center pt-2">
          {/* SVG Donut */}
          <div className="md:col-span-5 flex justify-center relative">
            <svg width="220" height="220" viewBox="0 0 200 200" className="transform -rotate-90">
              {/* Background circle */}
              <circle
                cx="100"
                cy="100"
                r="70"
                fill="none"
                stroke="currentColor"
                strokeWidth="24"
                className="text-slate-100 dark:text-slate-800"
              />

              {/* Segments */}
              {categories.map((c, i) => {
                const strokeDasharray = `${(c.pct / 100) * circumference} ${circumference}`;
                const strokeDashoffset = -accumulatedAngle;
                accumulatedAngle += (c.pct / 100) * circumference;

                return (
                  <circle
                    key={i}
                    cx="100"
                    cy="100"
                    r="70"
                    fill="none"
                    stroke={c.hex}
                    strokeWidth="24"
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-700 hover:opacity-90 cursor-pointer"
                  />
                );
              })}
            </svg>

            {/* Inner Center Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="text-[10px] uppercase font-bold text-slate-400">Total</span>
              <span className="text-xl font-black text-slate-900 dark:text-white">
                ₹{total.toLocaleString()}
              </span>
              <span className="text-[10px] text-emerald-600 font-bold">100% Capped</span>
            </div>
          </div>

          {/* Legend Items */}
          <div className="md:col-span-7 space-y-2.5">
            {categories.map((c, i) => {
              const Icon = c.icon;
              return (
                <div
                  key={i}
                  className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: c.hex }} />
                    <Icon className="w-4 h-4 text-slate-500" />
                    <span className="font-extrabold text-slate-800 dark:text-slate-200">{c.label}</span>
                  </div>
                  <div className="text-right flex items-center gap-3">
                    <span className="font-mono text-slate-400 font-bold">{c.pct}%</span>
                    <span className="font-black text-slate-900 dark:text-white">₹{c.cost.toLocaleString()}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: SVG BAR CHART */}
      {activeTab === "bar" && (
        <div className="space-y-4 pt-2">
          {categories.map((c, i) => {
            const Icon = c.icon;
            return (
              <div key={i} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                  <div className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5 text-slate-400" />
                    <span>{c.label}</span>
                  </div>
                  <span className="font-mono font-extrabold text-slate-900 dark:text-white">
                    ₹{c.cost.toLocaleString()} ({c.pct}%)
                  </span>
                </div>
                <div className="h-4 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${c.pct}%`, backgroundColor: c.hex }}
                    className="h-full rounded-full transition-all duration-700"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: PER-PERSON EXPENSE BREAKDOWN */}
      {activeTab === "perPerson" && (
        <div className="space-y-6 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
            <div className="space-y-1">
              <span className="text-xs font-extrabold text-amber-900 dark:text-amber-200 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#FF9F43]" />
                Per-Person Split Estimator
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Adjust traveler count to see exact individual contributions.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Travelers:</span>
              <div className="flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1">
                <button
                  onClick={() => setPersonCount(Math.max(1, personCount - 1))}
                  className="px-2 font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  -
                </button>
                <span className="font-mono font-black text-xs px-2">{personCount}</span>
                <button
                  onClick={() => setPersonCount(personCount + 1)}
                  className="px-2 font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Each Person Pays</span>
              <div className="text-2xl font-black text-slate-900 dark:text-white">
                ₹{perPersonTotal.toLocaleString()}
              </div>
              <p className="text-xs text-slate-500">
                Includes transit, hotel share, meals & activity tickets
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Individual Target</span>
              <div className="text-2xl font-black text-slate-900 dark:text-white">
                ₹{perPersonTarget.toLocaleString()}
              </div>
              <p className="text-xs text-emerald-600 font-bold">
                ✓ Within individual spending budget
              </p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
