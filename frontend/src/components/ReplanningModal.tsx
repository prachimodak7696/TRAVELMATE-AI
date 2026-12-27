import React, { useState, useEffect } from "react";
import { useTrip } from "../context/TripContext";
import {
  X,
  RefreshCw,
  DollarSign,
  CloudRain,
  ArrowRight
} from "lucide-react";

export const ReplanningModal: React.FC = () => {
  const {
    currentPlan,
    replanModalOpen,
    setReplanModalOpen,
    replanCurrentTrip,
    loading
  } = useTrip();

  const [budget, setBudget] = useState<number>(currentPlan?.user_requirements?.total_budget || 25000);
  const [simulateRain, setSimulateRain] = useState<boolean>(false);

  useEffect(() => {
    if (currentPlan?.user_requirements?.total_budget) {
      setBudget(currentPlan.user_requirements.total_budget);
    }
  }, [currentPlan?.user_requirements?.total_budget]);

  if (!replanModalOpen || !currentPlan) return null;

  const userReqs = currentPlan.user_requirements;

  const handleApplyBudgetReplan = async () => {
    await replanCurrentTrip("budget", { total_budget: budget });
    setReplanModalOpen(false);
  };

  const handleApplyWeatherReplan = async () => {
    await replanCurrentTrip("weather", {
      weather_override: simulateRain ? "Heavy Rain Showers" : "Clear Sky"
    });
    setReplanModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 shadow-floating border border-slate-100 dark:border-slate-800 relative">

        {/* Close Button */}
        <button
          onClick={() => setReplanModalOpen(false)}
          className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/80 text-teal-600 dark:text-teal-400 flex items-center justify-center border border-teal-200 dark:border-teal-700/60">
            <RefreshCw className="w-5 h-5 animate-spin-slow" />
          </div>
          <div>
            <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
              Dynamic Trip Replanner
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Selective agent execution without full recalculation
            </p>
          </div>
        </div>

        <div className="space-y-6">

          {/* Quick Adjustment 1: Budget Tuning */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                Adjust Target Budget
              </span>
              <span className="text-sm font-extrabold text-teal-700 dark:text-teal-400">
                ₹{budget.toLocaleString()}
              </span>
            </div>

            <input
              type="range"
              min={10000}
              max={100000}
              step={2000}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-teal-600"
            />

            <div className="flex justify-between items-center pt-1">
              <span className="text-[10px] text-slate-400 dark:text-slate-400">
                Agents: Budget ➔ Hotel ➔ Transport ➔ Optimizer
              </span>
              <button
                disabled={loading}
                onClick={handleApplyBudgetReplan}
                className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <span>Re-optimize Budget</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Quick Adjustment 2: Weather Contingency Toggle */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <CloudRain className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                Weather Contingency Protocol
              </span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={simulateRain}
                  onChange={(e) => setSimulateRain(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-600"></div>
              </label>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Toggle to test Weather Agent rain detection: outdoor beach activities or high-altitude treks will be automatically swapped with indoor museums and covered cultural spots.
            </p>
            <div className="flex justify-between items-center pt-1">
              <span className="text-[10px] text-slate-400 dark:text-slate-400">
                Agents: Weather ➔ Itinerary ➔ Optimizer
              </span>
              <button
                disabled={loading}
                onClick={handleApplyWeatherReplan}
                className="px-3 py-1.5 rounded-lg bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <span>Apply Weather Replan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
