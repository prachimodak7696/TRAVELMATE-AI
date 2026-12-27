import React, { useState } from 'react';
import { 
  Sliders, ArrowRight, Sparkles, TrendingUp, TrendingDown, 
  Users, Calendar, DollarSign, CloudRain, Car, Bus, CheckCircle2, AlertTriangle
} from 'lucide-react';
import { TravelPlan } from '../types';
import { useTrip } from '../context/TripContext';

interface WhatIfSimulatorProps {
  currentPlan: TravelPlan;
}

export const WhatIfSimulator: React.FC<WhatIfSimulatorProps> = ({ currentPlan }) => {
  const { replanCurrentTrip, loading: isReplanning } = useTrip();

  const baseBudget = currentPlan.budget_breakdown.user_budget_inr;
  const baseDays = currentPlan.itinerary.length;
  const basePax = currentPlan.user_requirements.num_travellers || 5;

  const [simBudget, setSimBudget] = useState<number>(baseBudget);
  const [simDays, setSimDays] = useState<number>(baseDays);
  const [simPax, setSimPax] = useState<number>(basePax);
  const [simWeatherRain, setSimWeatherRain] = useState<boolean>(false);
  const [simTransport, setSimTransport] = useState<'Bus' | 'Cab' | 'Self-Drive SUV'>(
    (currentPlan.selected_transport?.mode as any) || 'Bus'
  );
  const [appliedNotification, setAppliedNotification] = useState<string | null>(null);

  // Dynamic Delta Calculations anchored to active currentPlan
  const baseTransportCost = currentPlan.selected_transport?.estimated_cost_inr ?? 1800;
  const baseHotelNight = currentPlan.selected_hotel?.price_per_night_inr ?? 2800;
  const busCostPerPax = Math.max(300, Math.round(baseTransportCost / Math.max(1, basePax)));
  const cabFixedCost = Math.max(2500, Math.round(baseTransportCost * 1.45 * (simPax > 4 ? 1.3 : 1)));
  const suvFixedCost = Math.max(3000, Math.round(baseTransportCost * 1.65 * (simPax > 4 ? 1.3 : 1)));

  const simTransportCost = simTransport === 'Bus'
    ? busCostPerPax * simPax
    : simTransport === 'Cab'
    ? cabFixedCost
    : suvFixedCost;

  const roomsNeeded = simPax >= 4 ? Math.max(1, Math.ceil(simPax / 3)) : Math.max(1, Math.ceil(simPax / 2));
  const nightsNeeded = Math.max(1, simDays - 1);
  const hotelTier = simBudget <= 22000 ? 'Budget' : simBudget <= 35000 ? 'Mid-range' : 'Luxury';
  const pricePerNight = hotelTier === 'Budget'
    ? Math.max(1200, Math.round(baseHotelNight * 0.7))
    : hotelTier === 'Mid-range'
    ? Math.max(2200, Math.round(baseHotelNight))
    : Math.max(5500, Math.round(baseHotelNight * 2.1));
  const simHotelCost = pricePerNight * nightsNeeded * roomsNeeded;

  const baseDailyFoodPerPax = Math.max(
    350,
    Math.round((currentPlan.budget_breakdown?.food_cost_inr ?? 1800) / (Math.max(1, basePax) * Math.max(1, baseDays)))
  );
  const baseDailyActPerPax = Math.max(
    200,
    Math.round((currentPlan.budget_breakdown?.activities_cost_inr ?? 1200) / (Math.max(1, basePax) * Math.max(1, baseDays)))
  );
  const simFoodCost = (hotelTier === 'Luxury' ? Math.round(baseDailyFoodPerPax * 1.4) : baseDailyFoodPerPax) * simPax * simDays;
  const simActivitiesCost = baseDailyActPerPax * simPax * simDays;
  const simOtherCost = Math.round((simTransportCost + simHotelCost + simFoodCost + simActivitiesCost) * 0.05);

  const totalSimulatedCost = simTransportCost + simHotelCost + simFoodCost + simActivitiesCost + simOtherCost;
  const costDiff = totalSimulatedCost - currentPlan.budget_breakdown.total_estimated_budget_inr;
  const isWithinSimBudget = totalSimulatedCost <= simBudget;

  // Consensus score simulation delta
  let simulatedConsensus = 95;
  if (simBudget < 18000) simulatedConsensus -= 6;
  if (simBudget > 25000) simulatedConsensus += 3;
  if (simWeatherRain) simulatedConsensus -= 4;
  if (simTransport === 'Cab') simulatedConsensus += 2;
  simulatedConsensus = Math.min(99, Math.max(78, simulatedConsensus));

  const computeEndDate = (startIso: string | undefined, days: number): string => {
    const parsed = startIso ? new Date(startIso) : new Date();
    const baseDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
    const endObj = new Date(baseDate.getTime() + Math.max(1, days - 1) * 86400000);
    return endObj.toISOString().split('T')[0];
  };

  const handleApplyScenario = async () => {
    try {
      if (simWeatherRain) {
        await replanCurrentTrip('weather', {
          weather_condition: 'Rain Showers',
          disruption_risk: 'High'
        });
        setAppliedNotification('Applied rainy weather substitutions to live itinerary!');
      } else if (simBudget !== baseBudget) {
        await replanCurrentTrip('budget', {
          total_budget: simBudget
        });
        setAppliedNotification(`Updated master budget to ₹${simBudget.toLocaleString()}!`);
      } else {
        const startDateStr = currentPlan.user_requirements?.start_date || new Date().toISOString().split('T')[0];
        await replanCurrentTrip('duration', {
          days: simDays,
          num_travellers: simPax,
          start_date: startDateStr,
          end_date: computeEndDate(startDateStr, simDays)
        });
        setAppliedNotification(`Updated master itinerary to ${simDays} days!`);
      }
      setTimeout(() => setAppliedNotification(null), 4000);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Sliders className="w-5 h-5 text-indigo-400" />
            Dynamic What-If Travel Simulator
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Test alternative budget limits, group sizes, weather conditions, and transport modes with real-time impact delta.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs bg-indigo-950 text-indigo-300 border border-indigo-800/60 px-3 py-1 rounded-full font-medium flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            Real-Time AI State Re-computation
          </span>
        </div>
      </div>

      {appliedNotification && (
        <div className="mb-5 p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          {appliedNotification}
        </div>
      )}

      {/* Simulator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Sliders & Controls (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Budget Slider */}
          <div className="bg-slate-950/60 border border-slate-800/80 p-4 rounded-xl">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-emerald-400" />
                Target Group Budget
              </label>
              <span className="text-sm font-bold font-mono text-emerald-400">
                ₹{simBudget.toLocaleString()}
              </span>
            </div>
            <input
              type="range"
              min={12000}
              max={45000}
              step={1000}
              value={simBudget}
              onChange={(e) => setSimBudget(Number(e.target.value))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
            <div className="flex justify-between text-[11px] text-slate-500 mt-1 font-mono">
              <span>₹12,000 (Ultra Budget)</span>
              <span>₹20,000 (Target)</span>
              <span>₹45,000 (Luxury)</span>
            </div>
          </div>

          {/* Group Size & Duration Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Group Size */}
            <div className="bg-slate-950/60 border border-slate-800/80 p-4 rounded-xl">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-blue-400" />
                  Group Size
                </label>
                <span className="text-sm font-bold font-mono text-blue-400">{simPax} Friends</span>
              </div>
              <input
                type="range"
                min={2}
                max={10}
                step={1}
                value={simPax}
                onChange={(e) => setSimPax(Number(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <div className="flex justify-between text-[11px] text-slate-500 mt-1 font-mono">
                <span>2 (Couple)</span>
                <span>5 (Squad)</span>
                <span>10 (Gang)</span>
              </div>
            </div>

            {/* Duration */}
            <div className="bg-slate-950/60 border border-slate-800/80 p-4 rounded-xl">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-purple-400" />
                  Trip Duration
                </label>
                <span className="text-sm font-bold font-mono text-purple-400">{simDays} Days</span>
              </div>
              <input
                type="range"
                min={2}
                max={6}
                step={1}
                value={simDays}
                onChange={(e) => setSimDays(Number(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
              />
              <div className="flex justify-between text-[11px] text-slate-500 mt-1 font-mono">
                <span>2 Days (Weekend)</span>
                <span>3 Days (Current)</span>
                <span>6 Days (Extended)</span>
              </div>
            </div>
          </div>

          {/* Transport Mode Selection */}
          <div className="bg-slate-950/60 border border-slate-800/80 p-4 rounded-xl">
            <label className="block text-xs font-bold text-slate-300 mb-2.5">
              Simulate Transit Option from Pune
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setSimTransport('Bus')}
                className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between ${
                  simTransport === 'Bus'
                    ? 'bg-emerald-950/60 border-emerald-500 text-white shadow'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <Bus className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold">MSRTC Bus</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  ₹{(busCostPerPax * simPax).toLocaleString()} Total
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSimTransport('Cab')}
                className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between ${
                  simTransport === 'Cab'
                    ? 'bg-emerald-950/60 border-emerald-500 text-white shadow'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <Car className="w-4 h-4 text-blue-400" />
                  <span className="text-xs font-bold">Private AC Cab</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  ₹{cabFixedCost.toLocaleString()} Total
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSimTransport('Self-Drive SUV')}
                className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between ${
                  simTransport === 'Self-Drive SUV'
                    ? 'bg-emerald-950/60 border-emerald-500 text-white shadow'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <Car className="w-4 h-4 text-purple-400" />
                  <span className="text-xs font-bold">Self-Drive SUV</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  ₹{suvFixedCost.toLocaleString()} Total
                </span>
              </button>
            </div>
          </div>

          {/* Weather Disruption Toggle */}
          <div className="bg-slate-950/60 border border-slate-800/80 p-4 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${simWeatherRain ? 'bg-blue-900/60 text-blue-400' : 'bg-slate-800 text-slate-400'}`}>
                <CloudRain className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Simulate Monsoon / Heavy Fog Alert</p>
                <p className="text-[11px] text-slate-400">Triggers automatic indoor itinerary substitutions (Mapro tour instead of Arthur's Seat cliff)</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSimWeatherRain(!simWeatherRain)}
              className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition ${
                simWeatherRain ? 'bg-blue-600 justify-end' : 'bg-slate-700 justify-start'
              }`}
            >
              <div className="bg-white w-4 h-4 rounded-full shadow-md transform" />
            </button>
          </div>
        </div>

        {/* Right Column: Live Impact Delta & One-Click Apply (5 cols) */}
        <div className="lg:col-span-5 bg-slate-950 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              Live Impact Delta Analysis
            </h4>

            {/* Estimated Total Card */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 mb-4">
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs text-slate-400">Simulated Total Cost:</span>
                <span className="text-xl font-bold font-mono text-white">
                  ₹{totalSimulatedCost.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
                <span className="text-slate-400">Delta vs Master Plan:</span>
                <span className={`font-mono font-bold flex items-center gap-1 ${
                  costDiff > 0 ? 'text-rose-400' : costDiff < 0 ? 'text-emerald-400' : 'text-slate-400'
                }`}>
                  {costDiff > 0 ? (
                    <>
                      <TrendingUp className="w-3.5 h-3.5" />
                      +₹{costDiff.toLocaleString()}
                    </>
                  ) : costDiff < 0 ? (
                    <>
                      <TrendingDown className="w-3.5 h-3.5" />
                      -₹{Math.abs(costDiff).toLocaleString()}
                    </>
                  ) : (
                    'No Change'
                  )}
                </span>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                  isWithinSimBudget 
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' 
                    : 'bg-rose-950 text-rose-300 border border-rose-800'
                }`}>
                  {isWithinSimBudget ? 'Within Simulated Budget' : 'Exceeds Simulated Budget'}
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  (₹{Math.abs(simBudget - totalSimulatedCost).toLocaleString()} {isWithinSimBudget ? 'buffer' : 'deficit'})
                </span>
              </div>
            </div>

            {/* Lodging & Consensus Shifts */}
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900/50 border border-slate-800/60">
                <span className="text-slate-400">Lodging Recommendation:</span>
                <span className="font-semibold text-white">{hotelTier} Tier Stay ({roomsNeeded} Rooms)</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900/50 border border-slate-800/60">
                <span className="text-slate-400">Per Person Share:</span>
                <span className="font-semibold font-mono text-emerald-400">
                  ₹{Math.round(totalSimulatedCost / simPax).toLocaleString()} / person
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900/50 border border-slate-800/60">
                <span className="text-slate-400">Group Satisfaction Score:</span>
                <span className="font-bold text-indigo-400 flex items-center gap-1">
                  {simulatedConsensus}%
                  <span className="text-[10px] text-slate-500 font-normal">
                    ({simulatedConsensus >= 90 ? 'Exceptional' : 'Good'})
                  </span>
                </span>
              </div>

              {simWeatherRain && (
                <div className="p-2.5 rounded-lg bg-blue-950/60 border border-blue-800/60 text-blue-300 text-[11px] flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                  <span>Rain alert detected: Optimizer will automatically substitute outdoor viewpoints with covered Mapro chocolate factory tour.</span>
                </div>
              )}
            </div>
          </div>

          {/* Action Button */}
          <div className="pt-5 border-t border-slate-800 mt-4">
            <button
              type="button"
              onClick={handleApplyScenario}
              disabled={isReplanning}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs tracking-wide shadow-lg shadow-emerald-950/40 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isReplanning ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Replanning Agents Executing...
                </>
              ) : (
                <>
                  Apply What-If Scenario to Master Plan
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
