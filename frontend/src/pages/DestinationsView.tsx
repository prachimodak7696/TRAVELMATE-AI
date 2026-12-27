import React, { useState, useEffect } from "react";
import { useTrip } from "../context/TripContext";
import { DestinationRecommendation } from "../types";
import { getDestinations } from "../services/api";
import {
  Sparkles,
  ArrowRight,
  Check,
  SlidersHorizontal,
  TrendingUp
} from "lucide-react";
import { ExplainableCard } from "../components/ExplainableCard";

export const DestinationsView: React.FC = () => {
  const { currentPlan, replanCurrentTrip, generatePlan, setActiveTab } = useTrip();

  const [destinations, setDestinations] = useState<DestinationRecommendation[]>([]);
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [activeModalDest, setActiveModalDest] = useState<DestinationRecommendation | null>(null);

  useEffect(() => {
    // If current plan exists, use its candidate recommendations, otherwise fetch all
    if (currentPlan && currentPlan.destination_candidates.length > 0) {
      setDestinations(currentPlan.destination_candidates);
      setSelectedForCompare(currentPlan.destination_candidates.slice(0, 2).map(d => d.id));
    } else {
      getDestinations().then((dists) => {
        setDestinations(dists);
        if (dists.length >= 2) {
          setSelectedForCompare([dists[0].id, dists[1].id]);
        }
      });
    }
  }, [currentPlan]);

  const toggleCompare = (id: string) => {
    if (selectedForCompare.includes(id)) {
      if (selectedForCompare.length > 1) {
        setSelectedForCompare(selectedForCompare.filter(x => x !== id));
      }
    } else {
      if (selectedForCompare.length < 3) {
        setSelectedForCompare([...selectedForCompare, id]);
      } else {
        // Replace oldest
        setSelectedForCompare([selectedForCompare[1], selectedForCompare[2], id]);
      }
    }
  };

  const handleSelectDestination = (dest: DestinationRecommendation) => {
    if (currentPlan) {
      replanCurrentTrip("destination", { destination_name: dest.name });
    } else {
      generatePlan({
        starting_location: "New Delhi",
        preferred_destination: dest.name,
        start_date: "2026-12-10",
        end_date: "2026-12-14",
        total_budget: dest.estimated_cost_inr + 5000,
        num_travellers: 2,
        travel_type: "Couple",
        interests: ["Nature", "Food", "Culture"],
        accommodation_preference: "Mid-range"
      });
    }
  };

  const comparedList = destinations.filter(d => selectedForCompare.includes(d.id));

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-12">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/80 border border-teal-200 dark:border-teal-700/60 text-teal-800 dark:text-teal-300 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>Destination Recommendation Agent</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Curated Travel Destinations
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl mt-1">
            Scored and ranked based on traveler interests, seasonal weather patterns,
            and budget feasibility.
          </p>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
          Select up to 3 cards to compare side-by-side
        </div>
      </div>

      {/* Destination Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {destinations.map((dest) => {
          const isComparing = selectedForCompare.includes(dest.id);
          const isCurrentlyActive = currentPlan?.selected_destination.id === dest.id;

          return (
            <div
              key={dest.id}
              className={`bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border shadow-soft flex flex-col justify-between transition-all group ${isCurrentlyActive
                ? "ring-2 ring-teal-500 border-teal-400 dark:border-teal-500"
                : "border-slate-200/80 dark:border-slate-800 hover:shadow-floating hover:border-teal-300 dark:hover:border-teal-600"
                }`}
            >
              <div>
                {/* Image & Match Badge */}
                <div className="relative h-56 overflow-hidden">
                  <img
                    src={dest.image_url}
                    alt={dest.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />

                  {/* Match Percentage Pill */}
                  <div className="absolute top-3 right-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-1 rounded-full text-slate-900 dark:text-white text-xs font-extrabold shadow-sm flex items-center gap-1 border dark:border-slate-700">
                    <TrendingUp className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    <span>{dest.match_percentage}% Match</span>
                  </div>

                  {/* Active Destination Badge */}
                  {isCurrentlyActive && (
                    <div className="absolute top-3 left-3 bg-teal-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm">
                      Active Plan
                    </div>
                  )}

                  {/* Title overlay */}
                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <h3 className="text-xl font-extrabold leading-tight">{dest.name}</h3>
                    <p className="text-xs text-slate-200">{dest.state_or_country}</p>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 space-y-4">

                  {/* Key Stats Bar */}
                  <div className="grid grid-cols-3 gap-2 py-2 px-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-150 dark:border-slate-700 text-center">
                    <div>
                      <span className="text-[10px] text-slate-400 dark:text-slate-400 font-bold block uppercase">Est. Cost</span>
                      <span className="text-xs font-extrabold text-teal-700 dark:text-teal-400">₹{dest.estimated_cost_inr.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 dark:text-slate-400 font-bold block uppercase">Duration</span>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{dest.recommended_duration_days} Days</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 dark:text-slate-400 font-bold block uppercase">Best Time</span>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{dest.best_time_to_visit.split(" ")[0]}</span>
                    </div>
                  </div>

                  {/* Short Description */}
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {dest.short_description}
                  </p>

                  {/* Explainable AI recommendation card */}
                  <ExplainableCard reason={dest.rationale} />

                  {/* Highlights */}
                  {dest.key_highlights && dest.key_highlights.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">Top Attractions:</span>
                      <div className="flex flex-wrap gap-1">
                        {dest.key_highlights.slice(0, 3).map((h, i) => (
                          <span key={i} className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-md">
                            {h}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              </div>

              {/* Action Footer */}
              <div className="p-5 pt-0 space-y-2">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleSelectDestination(dest)}
                    className="flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>{isCurrentlyActive ? "Active Destination" : `Select ${dest.name}`}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => setActiveTab("journey-studio")}
                    className="px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition-all flex items-center gap-1 cursor-pointer shrink-0"
                    title="Customize places, living facilities & food stops in Journey Studio"
                  >
                    <span>Custom</span>
                  </button>

                  <button
                    onClick={() => toggleCompare(dest.id)}
                    className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${isComparing
                      ? "bg-slate-900 dark:bg-slate-700 text-white border-slate-900 dark:border-slate-700"
                      : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700"
                      }`}
                  >
                    <Check className={`w-3.5 h-3.5 ${isComparing ? "opacity-100" : "opacity-0"}`} />
                    <span>Compare</span>
                  </button>
                </div>
              </div>

            </div>
          );
        })}
      </div>

      {/* Side-by-Side Comparison Matrix */}
      {comparedList.length >= 2 && (
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Destination Comparison Matrix
              </h2>
            </div>
            <span className="text-xs text-slate-400">
              Comparing {comparedList.length} destinations
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-400 uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4 font-bold w-1/4">Evaluation Metric</th>
                  {comparedList.map(d => (
                    <th key={d.id} className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                      {d.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">

                <tr>
                  <td className="py-3 px-4 font-semibold text-slate-500 dark:text-slate-400">Relevance Match</td>
                  {comparedList.map(d => (
                    <td key={d.id} className="py-3 px-4 font-extrabold text-teal-700 dark:text-teal-400">
                      {d.match_percentage}% Score
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="py-3 px-4 font-semibold text-slate-500 dark:text-slate-400">Estimated Cost</td>
                  {comparedList.map(d => (
                    <td key={d.id} className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                      ₹{d.estimated_cost_inr.toLocaleString()}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="py-3 px-4 font-semibold text-slate-500 dark:text-slate-400">Ideal Duration</td>
                  {comparedList.map(d => (
                    <td key={d.id} className="py-3 px-4 font-medium">
                      {d.recommended_duration_days} Days
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="py-3 px-4 font-semibold text-slate-500 dark:text-slate-400">Best Season</td>
                  {comparedList.map(d => (
                    <td key={d.id} className="py-3 px-4 font-medium">
                      {d.best_time_to_visit}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="py-3 px-4 font-semibold text-slate-500 dark:text-slate-400">Key Highlights</td>
                  {comparedList.map(d => (
                    <td key={d.id} className="py-3 px-4 text-[11px] leading-relaxed">
                      {d.key_highlights?.slice(0, 2).join(" • ")}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="py-3 px-4 font-semibold text-slate-500 dark:text-slate-400">Action</td>
                  {comparedList.map(d => (
                    <td key={d.id} className="py-3 px-4">
                      <button
                        onClick={() => handleSelectDestination(d)}
                        className="px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/80 hover:bg-teal-100 text-teal-800 dark:text-teal-300 font-bold text-xs transition-colors cursor-pointer border dark:border-teal-800"
                      >
                        Adopt Plan
                      </button>
                    </td>
                  ))}
                </tr>

              </tbody>
            </table>
          </div>
        </section>
      )}

    </div>
  );
};
