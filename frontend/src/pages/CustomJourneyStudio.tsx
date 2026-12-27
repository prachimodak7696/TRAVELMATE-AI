import React, { useState, useEffect } from "react";
import { useTrip } from "../context/TripContext";
import { useLanguage } from "../context/LanguageContext";
import {
  LivingFacility,
  FoodStop,
  EntityReview
} from "../types";
import {
  fetchJourneyFacilities,
  submitJourneyReview
} from "../services/api";
import {
  Sparkles,
  MapPin,
  Calendar,
  Users,
  Car,
  Home,
  Utensils,
  Star,
  Plus,
  Trash2,
  CheckCircle2,
  Check,
  Search,
  Filter,
  ArrowRight,
  Eye,
  MessageSquare,
  Coffee,
  DollarSign,
  Compass,
  Clock,
  ChevronDown,
  ChevronUp,
  Sliders,
  Send,
  Plane,
  ShieldCheck,
  X
} from "lucide-react";

export const CustomJourneyStudio: React.FC = () => {
  const { buildCustomJourney, loading, setActiveTab, currentPlan, setNotification } = useTrip();
  const { t } = useLanguage();

  // Step indicator
  const [activeTabSection, setActiveTabSection] = useState<"destination" | "places" | "stays" | "food" | "review">("destination");

  // Step 1: Base Parameters
  const [destinationInput, setDestinationInput] = useState<string>(currentPlan?.selected_destination?.name || "");
  const [startingLocation, setStartingLocation] = useState<string>(currentPlan?.user_requirements?.starting_location || "");
  const [startDate, setStartDate] = useState<string>("2026-12-10");
  const [endDate, setEndDate] = useState<string>("2026-12-14");
  const [travelers, setTravelers] = useState<number>(2);
  const [travelType, setTravelType] = useState<string>("Couple");
  const [budget, setBudget] = useState<number>(25000);
  const [transportMode, setTransportMode] = useState<string>("Private AC Cab");

  // Step 2, 3, 4 Data loaded from backend
  const [livingFacilities, setLivingFacilities] = useState<LivingFacility[]>([]);
  const [foodStops, setFoodStops] = useState<FoodStop[]>([]);
  const [attractionsCatalog, setAttractionsCatalog] = useState<any[]>([]);
  const [isFetchingData, setIsFetchingData] = useState<boolean>(false);

  // User Decisions / Selections
  const [selectedLivingFacility, setSelectedLivingFacility] = useState<LivingFacility | null>(null);
  const [selectedFoodStops, setSelectedFoodStops] = useState<FoodStop[]>([]);
  const [selectedPlaces, setSelectedPlaces] = useState<any[]>([]);
  const [customPlaces, setCustomPlaces] = useState<any[]>([]);

  // Add Custom Place Form
  const [showAddPlaceModal, setShowAddPlaceModal] = useState<boolean>(false);
  const [newPlaceTitle, setNewPlaceTitle] = useState<string>("");
  const [newPlaceCategory, setNewPlaceCategory] = useState<string>("Sightseeing");
  const [newPlaceCost, setNewPlaceCost] = useState<number>(100);
  const [newPlaceDesc, setNewPlaceDesc] = useState<string>("");

  // Review & Rating Modal state
  const [reviewModalOpen, setReviewModalOpen] = useState<boolean>(false);
  const [reviewTarget, setReviewTarget] = useState<{ type: "living_facility" | "food_stop"; id: string; name: string } | null>(null);
  const [userRating, setUserRating] = useState<number>(5);
  const [reviewerName, setReviewerName] = useState<string>("");
  const [reviewerLocation, setReviewerLocation] = useState<string>("Pune");
  const [reviewComment, setReviewComment] = useState<string>("");
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);

  // Filters for Living Facilities & Food Stops
  const [stayFilter, setStayFilter] = useState<string>("All");
  const [foodFilter, setFoodFilter] = useState<string>("All");

  // Fetch facilities and food stops whenever destination changes or on mount
  const loadFacilitiesAndFood = async (dest: string) => {
    setIsFetchingData(true);
    try {
      const data = await fetchJourneyFacilities(dest);
      setLivingFacilities(data.living_facilities || []);
      setFoodStops(data.food_stops || []);
      setAttractionsCatalog(data.attractions || []);

      // Auto-select first living facility and attractions by default if not set
      if (data.living_facilities && data.living_facilities.length > 0) {
        setSelectedLivingFacility(data.living_facilities[0]);
      }
      if (data.food_stops && data.food_stops.length > 0) {
        setSelectedFoodStops([data.food_stops[0]]);
      }
      if (data.attractions && data.attractions.length > 0) {
        setSelectedPlaces(data.attractions.slice(0, 4));
      }
    } catch (e) {
      console.warn("Could not fetch facilities:", e);
    } finally {
      setIsFetchingData(false);
    }
  };

  useEffect(() => {
    if (destinationInput.trim()) {
      loadFacilitiesAndFood(destinationInput.trim());
    }
  }, []);

  const handleDestinationSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (destinationInput.trim()) {
      loadFacilitiesAndFood(destinationInput.trim());
    }
  };

  // Toggle selection of places
  const togglePlaceSelection = (attraction: any) => {
    const exists = selectedPlaces.some((p) => p.id === attraction.id);
    if (exists) {
      setSelectedPlaces(selectedPlaces.filter((p) => p.id !== attraction.id));
    } else {
      setSelectedPlaces([...selectedPlaces, attraction]);
    }
  };

  // Toggle selection of food stop
  const toggleFoodStopSelection = (fs: FoodStop) => {
    const exists = selectedFoodStops.some((f) => f.id === fs.id);
    if (exists) {
      setSelectedFoodStops(selectedFoodStops.filter((f) => f.id !== fs.id));
    } else {
      setSelectedFoodStops([...selectedFoodStops, fs]);
    }
  };

  // Add custom place to user itinerary
  const handleAddCustomPlace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaceTitle.trim()) return;

    const newPlace = {
      id: `custom_place_${Date.now()}`,
      title: newPlaceTitle.trim(),
      category: newPlaceCategory,
      estimated_cost_inr: newPlaceCost,
      description: newPlaceDesc.trim() || `User-chosen custom stop in ${destinationInput}.`,
      duration_hours: 2.0,
      location_name: destinationInput,
      is_outdoor: true
    };

    setCustomPlaces([...customPlaces, newPlace]);
    setNewPlaceTitle("");
    setNewPlaceDesc("");
    setNewPlaceCost(100);
    setShowAddPlaceModal(false);
  };

  const removeCustomPlace = (id: string) => {
    setCustomPlaces(customPlaces.filter((p) => p.id !== id));
  };

  // Open review modal
  const openReviewModal = (type: "living_facility" | "food_stop", id: string, name: string) => {
    setReviewTarget({ type, id, name });
    setUserRating(5);
    setReviewComment("");
    setReviewModalOpen(true);
  };

  // Submit review and update local state
  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget || !reviewComment.trim()) return;

    setIsSubmittingReview(true);
    try {
      const res = await submitJourneyReview({
        entity_type: reviewTarget.type,
        entity_id: reviewTarget.id,
        author: reviewerName.trim() || "Verified Explorer",
        author_location: reviewerLocation.trim() || "India",
        rating: userRating,
        comment: reviewComment.trim()
      });

      // Update state locally
      if (reviewTarget.type === "living_facility") {
        setLivingFacilities((prev) =>
          prev.map((lf) => {
            if (lf.id === reviewTarget.id) {
              const updatedReviews = [res.new_review, ...(lf.reviews || [])];
              const newRating = (
                updatedReviews.reduce((sum, r) => sum + r.rating, 0) / updatedReviews.length
              ).toFixed(1);
              return {
                ...lf,
                rating: Number(newRating),
                reviews_count: updatedReviews.length,
                reviews: updatedReviews
              };
            }
            return lf;
          })
        );
        if (selectedLivingFacility?.id === reviewTarget.id) {
          setSelectedLivingFacility((prev: any) => ({
            ...prev,
            reviews: [res.new_review, ...(prev.reviews || [])]
          }));
        }
      } else {
        setFoodStops((prev) =>
          prev.map((fs) => {
            if (fs.id === reviewTarget.id) {
              const updatedReviews = [res.new_review, ...(fs.reviews || [])];
              const newRating = (
                updatedReviews.reduce((sum, r) => sum + r.rating, 0) / updatedReviews.length
              ).toFixed(1);
              return {
                ...fs,
                rating: Number(newRating),
                reviews_count: updatedReviews.length,
                reviews: updatedReviews
              };
            }
            return fs;
          })
        );
      }

      setReviewModalOpen(false);
    } catch (err: any) {
      alert("Error submitting review: " + err.message);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Build the complete custom journey
  const handleAssembleJourney = async () => {
    if (!destinationInput.trim()) {
      setNotification("Error: Please enter a destination before assembling your custom journey.");
      return;
    }
    if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
      setNotification("Error: Return date must be on or after departure date.");
      return;
    }
    const payload = {
      destination_name: destinationInput.trim(),
      starting_location: startingLocation.trim() || "New Delhi",
      start_date: startDate,
      end_date: endDate,
      num_travellers: Number.isFinite(travelers) && travelers >= 1 ? Math.floor(travelers) : 2,
      total_budget: Number.isFinite(budget) && budget >= 0 ? budget : 25000,
      travel_type: travelType,
      preferred_transport: transportMode,
      selected_living_facility: selectedLivingFacility,
      selected_food_stops: selectedFoodStops,
      selected_places: selectedPlaces,
      custom_user_places: customPlaces
    };

    await buildCustomJourney(payload);
  };

  // Filtered living facilities
  const filteredStays = livingFacilities.filter((lf) => {
    if (stayFilter === "All") return true;
    return lf.facility_type.toLowerCase().includes(stayFilter.toLowerCase());
  });

  // Filtered food stops
  const filteredFoods = foodStops.filter((fs) => {
    if (foodFilter === "All") return true;
    return fs.category.toLowerCase().includes(foodFilter.toLowerCase());
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#102A43] via-[#168AAD] to-[#102A43] rounded-3xl p-6 sm:p-8 text-white shadow-premium flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#76C7E8]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="space-y-2 relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-bold text-amber-300">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Custom Journey Studio & Decision Engine</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
            Create Your Journey Exactly As You Want
          </h1>
          <p className="text-xs sm:text-sm text-cyan-100/90 max-w-2xl leading-relaxed">
            You decide the destinations, the exact places you want to visit, the living facilities and mountain cottages to stay at, and the authentic food stops with ratings and reviews.
          </p>
        </div>

        <button
          onClick={handleAssembleJourney}
          disabled={loading}
          className="px-6 py-3.5 rounded-2xl bg-[#FF9F43] hover:bg-[#ff8f24] text-[#102A43] font-black text-xs uppercase tracking-wider shadow-glow-orange transition-all hover:scale-105 flex items-center gap-2 cursor-pointer shrink-0 relative z-10 disabled:opacity-60"
        >
          <Sparkles className="w-4 h-4 text-[#102A43]" />
          <span>Assemble & Launch Journey</span>
        </button>
      </div>

      {/* Navigation Tabs for the Studio */}
      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-slate-200/80 dark:border-slate-800">
        {[
          { id: "destination", label: "1. Destination & Route", icon: MapPin },
          { id: "places", label: `2. Places to Visit (${selectedPlaces.length + customPlaces.length})`, icon: Compass },
          { id: "stays", label: `3. Living Facilities (${selectedLivingFacility ? "1 Selected" : "Decide Stay"})`, icon: Home },
          { id: "food", label: `4. Near Food Stops (${selectedFoodStops.length} Selected)`, icon: Utensils },
          { id: "review", label: "5. Review & Launch", icon: CheckCircle2 }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTabSection === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTabSection(tab.id as any)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold whitespace-nowrap transition cursor-pointer flex items-center gap-2 ${isActive
                ? "bg-[#168AAD] text-white shadow-soft scale-[1.02]"
                : "bg-white dark:bg-[#102A43] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-[#168AAD]"
                }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ============================================================== */}
      {/* SECTION 1: DESTINATION & ROUTE DECISION                        */}
      {/* ============================================================== */}
      {activeTabSection === "destination" && (
        <div className="bg-white dark:bg-[#102A43] rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-6">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              Decide Where You Want to Go & How You Want to Travel
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Select or type any destination across India. We automatically fetch nearby living facilities, viewpoints, and culinary food stops.
            </p>
          </div>

          {/* Quick Destination Search */}
          <form onSubmit={handleDestinationSearch} className="flex gap-2">
            <div className="relative flex-1">
              <MapPin className="w-4 h-4 text-[#168AAD] absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={destinationInput}
                onChange={(e) => setDestinationInput(e.target.value)}
                placeholder="Enter destination where you want to go (e.g. Mahabaleshwar, Goa, Manali, Jaipur, Udaipur, Kerala)..."
                className="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#168AAD]"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 rounded-2xl bg-[#168AAD] text-white font-bold text-xs hover:bg-[#102A43] transition cursor-pointer"
            >
              Search & Load Stays
            </button>
          </form>

          {/* Destination Quick Presets */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-slate-400">Popular Choices:</span>
            {["Mahabaleshwar", "Goa", "Manali", "Jaipur", "Kerala", "Leh Ladakh"].map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => {
                  setDestinationInput(city);
                  loadFacilitiesAndFood(city);
                }}
                className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${destinationInput.toLowerCase() === city.toLowerCase()
                  ? "bg-[#168AAD] text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                  }`}
              >
                {city}
              </button>
            ))}
          </div>

          {/* Journey Parameters Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            {/* Starting Location */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase text-slate-500">Starting Location</label>
              <input
                type="text"
                value={startingLocation}
                onChange={(e) => setStartingLocation(e.target.value)}
                placeholder="e.g. Mumbai, Pune, Delhi"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
              />
            </div>

            {/* Dates */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase text-slate-500">Dates</label>
              <div className="flex gap-1.5">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-1/2 px-2 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-1/2 px-2 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Travelers & Style */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase text-slate-500">Travelers: {travelers}</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={travelers}
                  onChange={(e) => setTravelers(Number(e.target.value))}
                  className="w-16 px-2 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
                />
                <select
                  value={travelType}
                  onChange={(e) => setTravelType(e.target.value)}
                  className="flex-1 px-2 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
                >
                  <option value="Solo">Solo</option>
                  <option value="Couple">Couple</option>
                  <option value="Family">Family</option>
                  <option value="Friends Group">Friends Group</option>
                  <option value="Business">Business</option>
                </select>
              </div>
            </div>

            {/* Budget & Transport */}
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <label className="text-[11px] font-bold uppercase text-slate-500">Budget Target</label>
                <span className="text-[11px] font-black text-[#FF9F43]">₹{budget.toLocaleString()}</span>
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
              <select
                value={transportMode}
                onChange={(e) => setTransportMode(e.target.value)}
                className="w-full px-2 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
              >
                <option value="Private AC Cab">Private AC Cab (Door-to-door)</option>
                <option value="Self-Drive Car">Self-Drive Car / SUV</option>
                <option value="Scenic Train / Express">Scenic Train / Express</option>
                <option value="Direct Flight + Local Cab">Direct Flight + Local Cab</option>
                <option value="Luxury Sleeper Bus">Luxury Sleeper Bus</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button
              onClick={() => setActiveTabSection("places")}
              className="px-6 py-2.5 rounded-xl bg-[#168AAD] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer hover:bg-[#102A43] transition"
            >
              <span>Next: Decide Places to Visit</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SECTION 2: DECIDE PLACES TO VISIT                              */}
      {/* ============================================================== */}
      {activeTabSection === "places" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#102A43] rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">
                Decide Which Places You Want to Visit in {destinationInput}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Check or uncheck attractions to customize your itinerary, or add your own custom spots.
              </p>
            </div>

            <button
              onClick={() => setShowAddPlaceModal(true)}
              className="px-4 py-2.5 rounded-xl bg-[#FF9F43] text-[#102A43] font-black text-xs flex items-center gap-1.5 cursor-pointer hover:bg-[#ff8f24] transition shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add My Own Place</span>
            </button>
          </div>

          {/* Selected Places Counter */}
          <div className="flex items-center gap-2 text-xs font-bold text-[#168AAD]">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>{selectedPlaces.length + customPlaces.length} Places Selected for Your Journey</span>
          </div>

          {/* Attractions Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {attractionsCatalog.map((attraction) => {
              const isSelected = selectedPlaces.some((p) => p.id === attraction.id);
              return (
                <div
                  key={attraction.id}
                  onClick={() => togglePlaceSelection(attraction)}
                  className={`rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between ${isSelected
                    ? "bg-white dark:bg-[#102A43] border-[#168AAD] shadow-glow-teal ring-2 ring-[#168AAD]/30"
                    : "bg-slate-50 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 opacity-80 hover:opacity-100"
                    }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-[#168AAD] block">
                          {attraction.category}
                        </span>
                        <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                          {attraction.title}
                        </h4>
                      </div>

                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${isSelected ? "bg-[#168AAD] text-white" : "border border-slate-300 dark:border-slate-700"
                          }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {attraction.description}
                    </p>
                  </div>

                  <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {attraction.duration_hours} hrs
                    </span>
                    <span className="font-black text-slate-900 dark:text-white">
                      {attraction.estimated_cost_inr > 0 ? `₹${attraction.estimated_cost_inr}` : "Free"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Custom User Added Places */}
          {customPlaces.length > 0 && (
            <div className="space-y-3 pt-4">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
                Your Custom Added Places ({customPlaces.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {customPlaces.map((cp) => (
                  <div
                    key={cp.id}
                    className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-300/60 dark:border-amber-800/60 flex items-center justify-between gap-3"
                  >
                    <div>
                      <span className="text-[10px] font-bold text-amber-700 uppercase">{cp.category}</span>
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">{cp.title}</h4>
                      <p className="text-xs text-slate-500">{cp.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCustomPlace(cp.id)}
                      className="p-1.5 text-rose-500 hover:bg-rose-100 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-between pt-4">
            <button
              onClick={() => setActiveTabSection("destination")}
              className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs cursor-pointer"
            >
              Back to Destination
            </button>
            <button
              onClick={() => setActiveTabSection("stays")}
              className="px-6 py-2.5 rounded-xl bg-[#168AAD] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer hover:bg-[#102A43]"
            >
              <span>Next: Decide Living Facilities</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SECTION 3: DECIDE LIVING FACILITIES & HOTELS (WITH REVIEWS)     */}
      {/* ============================================================== */}
      {activeTabSection === "stays" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#102A43] rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">
                Decide Your Living Facility & Hotel in {destinationInput}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Explore mountain cottages, homestays, luxury resorts, and hostels. Compare ratings and verified guest reviews.
              </p>
            </div>

            {/* Filter pills */}
            <div className="flex flex-wrap gap-1.5">
              {["All", "Cottage", "Resort", "Hostel", "Glamping"].map((f) => (
                <button
                  key={f}
                  onClick={() => setStayFilter(f)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${stayFilter === f
                    ? "bg-[#168AAD] text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Living Facilities Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredStays.map((facility) => {
              const isSelected = selectedLivingFacility?.id === facility.id;
              return (
                <div
                  key={facility.id}
                  className={`rounded-3xl overflow-hidden border-2 transition-all flex flex-col justify-between ${isSelected
                    ? "border-[#168AAD] bg-white dark:bg-[#102A43] shadow-floating ring-2 ring-[#168AAD]/30"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-[#102A43] shadow-soft"
                    }`}
                >
                  <div>
                    {/* Photo & Badge */}
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={facility.image_url}
                        alt={facility.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />

                      <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-slate-950/80 backdrop-blur-md text-[10px] font-black text-amber-300">
                        {facility.facility_type}
                      </span>

                      {/* Star Rating & Review Count */}
                      <div className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/80 backdrop-blur-md text-white text-xs font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span className="font-black">{facility.rating}</span>
                        <span className="text-[10px] text-slate-300">({facility.reviews_count} reviews)</span>
                      </div>

                      <div className="absolute bottom-3 left-4 right-4 text-white">
                        <h3 className="text-lg font-black">{facility.name}</h3>
                        <p className="text-xs text-slate-200">{facility.location}</p>
                      </div>
                    </div>

                    {/* Details & Amenities */}
                    <div className="p-5 space-y-4">
                      <div className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800 pb-3">
                        <span className="text-slate-500">{facility.distance_from_center}</span>
                        <span className="font-black text-lg text-slate-900 dark:text-white">
                          ₹{facility.price_per_night_inr.toLocaleString()} <span className="text-xs font-normal text-slate-400">/ night</span>
                        </span>
                      </div>

                      {/* Amenities chips */}
                      <div className="flex flex-wrap gap-1.5">
                        {facility.amenities.map((a, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] font-semibold px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                          >
                            ✓ {a}
                          </span>
                        ))}
                      </div>

                      {/* Verified Guest Reviews List */}
                      <div className="space-y-2 pt-2">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                          <span>Verified Traveler Reviews:</span>
                          <button
                            type="button"
                            onClick={() => openReviewModal("living_facility", facility.id, facility.name)}
                            className="text-[#168AAD] dark:text-[#76C7E8] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>+ Write a Review</span>
                          </button>
                        </div>

                        {facility.reviews && facility.reviews.length > 0 ? (
                          <div className="space-y-2 max-h-36 overflow-y-auto custom-scrollbar">
                            {facility.reviews.map((r) => (
                              <div
                                key={r.id}
                                className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-150 dark:border-slate-800 text-xs space-y-1"
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                                    <span>{r.author}</span>
                                    <span className="text-[10px] text-slate-400 font-normal">({r.author_location})</span>
                                  </div>
                                  <div className="flex items-center gap-0.5 text-amber-500 font-bold text-[10px]">
                                    <Star className="w-3 h-3 fill-amber-400" />
                                    <span>{r.rating}</span>
                                  </div>
                                </div>
                                <p className="text-[11px] text-slate-600 dark:text-slate-400 italic">
                                  "{r.comment}"
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400">No reviews yet. Be the first to review!</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Decision Action Button */}
                  <div className="p-5 pt-0">
                    <button
                      type="button"
                      onClick={() => setSelectedLivingFacility(facility)}
                      className={`w-full py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-2 ${isSelected
                        ? "bg-emerald-600 text-white shadow-soft"
                        : "bg-[#168AAD] hover:bg-[#102A43] text-white"
                        }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Selected as My Living Facility</span>
                        </>
                      ) : (
                        <span>Select this Living Facility</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between pt-4">
            <button
              onClick={() => setActiveTabSection("places")}
              className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs cursor-pointer"
            >
              Back to Places
            </button>
            <button
              onClick={() => setActiveTabSection("food")}
              className="px-6 py-2.5 rounded-xl bg-[#168AAD] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer hover:bg-[#102A43]"
            >
              <span>Next: Decide Near Food Stops</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SECTION 4: DECIDE NEAR FOOD STOPS & CAFES (WITH REVIEWS)        */}
      {/* ============================================================== */}
      {activeTabSection === "food" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#102A43] rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">
                Decide Near Food Stops & Cafes in {destinationInput}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Hand-pick breakfast points, scenic sunset cafes, highway dhabas, and authentic thalis. Ratings and verified foodie reviews included.
              </p>
            </div>

            {/* Filter pills */}
            <div className="flex flex-wrap gap-1.5">
              {["All", "Landmark", "Cafe", "Thali", "Dhaba"].map((f) => (
                <button
                  key={f}
                  onClick={() => setFoodFilter(f)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${foodFilter === f
                    ? "bg-[#168AAD] text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Food Stops Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredFoods.map((fs) => {
              const isSelected = selectedFoodStops.some((f) => f.id === fs.id);
              return (
                <div
                  key={fs.id}
                  className={`rounded-3xl overflow-hidden border-2 transition-all flex flex-col justify-between ${isSelected
                    ? "border-amber-500 bg-white dark:bg-[#102A43] shadow-floating ring-2 ring-amber-400/30"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-[#102A43] shadow-soft"
                    }`}
                >
                  <div>
                    {/* Photo & Rating Badge */}
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={fs.image_url}
                        alt={fs.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />

                      <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-slate-950/80 backdrop-blur-md text-[10px] font-black text-[#FF9F43]">
                        {fs.category}
                      </span>

                      {/* Star Rating Badge */}
                      <div className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/80 backdrop-blur-md text-white text-xs font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span className="font-black">{fs.rating}</span>
                        <span className="text-[10px] text-slate-300">({fs.reviews_count} reviews)</span>
                      </div>

                      <div className="absolute bottom-3 left-4 right-4 text-white">
                        <h3 className="text-lg font-black">{fs.name}</h3>
                        <p className="text-xs text-slate-200">{fs.cuisine_type}</p>
                      </div>
                    </div>

                    {/* Details & Specialties */}
                    <div className="p-5 space-y-4">
                      <div className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800 pb-3">
                        <span className="text-slate-500">📍 {fs.distance}</span>
                        <span className="font-extrabold text-[#FF9F43]">{fs.price_range_inr}</span>
                      </div>

                      {/* Must-try specialties */}
                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-slate-400 uppercase block">Must-Try Specialties:</span>
                        <div className="flex flex-wrap gap-1.5">
                          {fs.specialties.map((s, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] font-semibold px-2.5 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-200/60 dark:border-amber-800/60"
                            >
                              🍽 {s}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Verified Foodie Reviews */}
                      <div className="space-y-2 pt-2">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                          <span>Verified Foodie Reviews:</span>
                          <button
                            type="button"
                            onClick={() => openReviewModal("food_stop", fs.id, fs.name)}
                            className="text-[#168AAD] dark:text-[#76C7E8] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>+ Write a Review</span>
                          </button>
                        </div>

                        {fs.reviews && fs.reviews.length > 0 ? (
                          <div className="space-y-2 max-h-36 overflow-y-auto custom-scrollbar">
                            {fs.reviews.map((r) => (
                              <div
                                key={r.id}
                                className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-150 dark:border-slate-800 text-xs space-y-1"
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                                    <span>{r.author}</span>
                                    <span className="text-[10px] text-slate-400 font-normal">({r.author_location})</span>
                                  </div>
                                  <div className="flex items-center gap-0.5 text-amber-500 font-bold text-[10px]">
                                    <Star className="w-3 h-3 fill-amber-400" />
                                    <span>{r.rating}</span>
                                  </div>
                                </div>
                                <p className="text-[11px] text-slate-600 dark:text-slate-400 italic">
                                  "{r.comment}"
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400">No reviews yet. Be the first to review!</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Add to Journey Button */}
                  <div className="p-5 pt-0">
                    <button
                      type="button"
                      onClick={() => toggleFoodStopSelection(fs)}
                      className={`w-full py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-2 ${isSelected
                        ? "bg-amber-500 text-[#102A43] shadow-soft"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-[#168AAD] hover:text-white"
                        }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-4 h-4 text-[#102A43]" />
                          <span>Added to My Daily Meals</span>
                        </>
                      ) : (
                        <span>+ Add to My Journey Meals</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between pt-4">
            <button
              onClick={() => setActiveTabSection("stays")}
              className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs cursor-pointer"
            >
              Back to Stays
            </button>
            <button
              onClick={() => setActiveTabSection("review")}
              className="px-6 py-2.5 rounded-xl bg-[#168AAD] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer hover:bg-[#102A43]"
            >
              <span>Next: Review & Assemble Journey</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SECTION 5: FINAL REVIEW & ASSEMBLE JOURNEY                     */}
      {/* ============================================================== */}
      {activeTabSection === "review" && (
        <div className="bg-white dark:bg-[#102A43] rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-6">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              Review Your Custom Journey Decisions
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Verify your selected living facility, food stops, and places. The multi-agent orchestrator will balance all schedules and budgets.
            </p>
          </div>

          {/* Decision Summary Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Living Facility Decision */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#168AAD] flex items-center gap-1">
                <Home className="w-3.5 h-3.5" /> Your Chosen Living Facility
              </span>
              {selectedLivingFacility ? (
                <div className="space-y-1">
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                    {selectedLivingFacility.name}
                  </h4>
                  <p className="text-xs text-slate-500">{selectedLivingFacility.facility_type} • ₹{selectedLivingFacility.price_per_night_inr.toLocaleString()}/night</p>
                  <p className="text-[11px] font-bold text-emerald-600">⭐ {selectedLivingFacility.rating} / 5 ({selectedLivingFacility.reviews_count} reviews)</p>
                </div>
              ) : (
                <p className="text-xs text-rose-500 font-bold">No stay selected. We will allocate default.</p>
              )}
            </div>

            {/* Food Stops Decision */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#FF9F43] flex items-center gap-1">
                <Utensils className="w-3.5 h-3.5" /> Your Chosen Food Stops ({selectedFoodStops.length})
              </span>
              {selectedFoodStops.length > 0 ? (
                <ul className="text-xs space-y-1 text-slate-700 dark:text-slate-300">
                  {selectedFoodStops.map((fs) => (
                    <li key={fs.id} className="truncate">
                      • {fs.name} (⭐ {fs.rating})
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-400">No food stops selected yet.</p>
              )}
            </div>

            {/* Places to Visit Decision */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#52B69A] flex items-center gap-1">
                <Compass className="w-3.5 h-3.5" /> Places to Visit ({selectedPlaces.length + customPlaces.length})
              </span>
              <ul className="text-xs space-y-1 text-slate-700 dark:text-slate-300">
                {selectedPlaces.slice(0, 3).map((p) => (
                  <li key={p.id} className="truncate">• {p.title}</li>
                ))}
                {customPlaces.map((cp) => (
                  <li key={cp.id} className="truncate text-amber-600 font-semibold">• [Custom] {cp.title}</li>
                ))}
                {selectedPlaces.length > 3 && (
                  <li className="text-slate-400 text-[10px]">+ {selectedPlaces.length - 3} more spots</li>
                )}
              </ul>
            </div>
          </div>

          {/* Assemble Action CTA */}
          <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-slate-500">Destination: {destinationInput} • From {startingLocation}</span>
              <p className="text-xs font-extrabold text-emerald-600">✓ All user decisions locked into LangGraph state</p>
            </div>

            <button
              onClick={handleAssembleJourney}
              disabled={loading}
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-[#168AAD] to-[#102A43] hover:from-[#1a9dc5] hover:to-[#163757] text-white font-black text-xs uppercase tracking-wider shadow-premium transition-all hover:scale-105 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-[#FF9F43]" />
              <span>Assemble & Launch My Journey</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: SUBMIT RATING & REVIEW FOR STAY OR FOOD STOP            */}
      {/* ============================================================== */}
      {reviewModalOpen && reviewTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setReviewModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-floating space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase text-[#168AAD] tracking-wider">
                  Rate & Review
                </span>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {reviewTarget.name}
                </h3>
              </div>
              <button
                onClick={() => setReviewModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleReviewSubmit} className="space-y-4 text-xs">
              {/* Star Rating Selector */}
              <div className="space-y-1.5 text-center">
                <label className="font-bold text-slate-700 dark:text-slate-300">Your Overall Rating</label>
                <div className="flex items-center justify-center gap-2 pt-1">
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setUserRating(starVal)}
                      className="p-1 cursor-pointer transition transform hover:scale-125"
                    >
                      <Star
                        className={`w-7 h-7 ${starVal <= userRating
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-300 dark:text-slate-700"
                          }`}
                      />
                    </button>
                  ))}
                </div>
                <span className="text-xs font-black text-amber-500">{userRating}.0 / 5.0 Stars</span>
              </div>

              {/* Reviewer Details */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Your Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Patil"
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Your City</label>
                  <input
                    type="text"
                    placeholder="e.g. Pune, Mumbai"
                    value={reviewerLocation}
                    onChange={(e) => setReviewerLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Review Comment */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Your Feedback & Review</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Share details of your experience, food taste, cleanliness, views..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReview || !reviewComment.trim()}
                  className="px-5 py-2 rounded-xl bg-[#168AAD] text-white font-bold hover:bg-[#102A43] cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingReview ? "Submitting..." : "Submit Verified Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: ADD CUSTOM PLACE                                        */}
      {/* ============================================================== */}
      {showAddPlaceModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setShowAddPlaceModal(false)}
        >
          <div
            className="bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-floating space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Add Custom Place to Visit
              </h3>
              <button
                onClick={() => setShowAddPlaceModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCustomPlace} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Place / Spot Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sunset Point, Hidden Waterfall, Local Pottery Workshop"
                  value={newPlaceTitle}
                  onChange={(e) => setNewPlaceTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Category</label>
                  <select
                    value={newPlaceCategory}
                    onChange={(e) => setNewPlaceCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="Sightseeing">Sightseeing</option>
                    <option value="Mountains & Viewpoints">Mountains & Viewpoints</option>
                    <option value="Waterfalls & Lakes">Waterfalls & Lakes</option>
                    <option value="Adventure & Trek">Adventure & Trek</option>
                    <option value="Heritage & Temples">Heritage & Temples</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Estimated Cost (₹)</label>
                  <input
                    type="number"
                    value={newPlaceCost}
                    onChange={(e) => setNewPlaceCost(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Description</label>
                <textarea
                  rows={2}
                  placeholder="Why do you want to visit this place?"
                  value={newPlaceDesc}
                  onChange={(e) => setNewPlaceDesc(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddPlaceModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#168AAD] text-white font-bold hover:bg-[#102A43] cursor-pointer"
                >
                  + Add Place
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
