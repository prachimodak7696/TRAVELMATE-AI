import React, { useState } from "react";
import { useTrip } from "../context/TripContext";
import { useLanguage } from "../context/LanguageContext";
import { AgentControlCenter } from "../components/AgentControlCenter";
import {
  Sparkles,
  ArrowRight,
  Compass,
  ShieldCheck,
  Clock,
  DollarSign,
  Cpu,
  CloudRain,
  Users,
  MapPin,
  CheckCircle2,
  Star,
  Search,
  Box,
  Calendar,
  Layers,
  Eye,
  Mountain,
  Heart,
  Quote,
  ShieldAlert,
  Zap,
  TrendingUp,
  Sliders,
  Plane,
  Activity,
  ChevronRight
} from "lucide-react";

export const LandingPage: React.FC = () => {
  const { setActiveTab, generatePlan } = useTrip();
  const { t } = useLanguage();

  // Interactive Floating Search Panel state
  const [startingLoc, setStartingLoc] = useState<string>("");
  const [destinationInput, setDestinationInput] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("2026-12-10");
  const [endDate, setEndDate] = useState<string>("2026-12-14");
  const [travelersCount, setTravelersCount] = useState<number>(2);
  const [budgetVal, setBudgetVal] = useState<number>(20000);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    "Nature",
    "Mountains",
    "Photography"
  ]);

  const interestOptions = [
    "Nature",
    "Mountains",
    "Beaches",
    "Adventure",
    "Historical Places",
    "Food",
    "Photography",
    "Culture"
  ];

  const toggleInterest = (interest: string) => {
    if (selectedInterests.includes(interest)) {
      setSelectedInterests(selectedInterests.filter((i) => i !== interest));
    } else {
      setSelectedInterests([...selectedInterests, interest]);
    }
  };

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    generatePlan({
      starting_location: startingLoc.trim() || undefined,
      preferred_destination: destinationInput.trim() || undefined,
      start_date: startDate,
      end_date: endDate,
      total_budget: budgetVal,
      num_travellers: travelersCount,
      travel_type: travelersCount === 1 ? "Solo" : travelersCount === 2 ? "Couple" : "Group",
      preferred_transport: "Any",
      interests: selectedInterests,
      accommodation_preference: "Mid-range"
    });
  };

  const handleQuickDestSelect = (destName: string, budget: number) => {
    generatePlan({
      starting_location: startingLoc.trim() || "New Delhi",
      preferred_destination: destName,
      start_date: "2026-12-10",
      end_date: "2026-12-14",
      total_budget: budget,
      num_travellers: 2,
      travel_type: "Couple",
      preferred_transport: "Any",
      interests: ["Nature", "Food", "Culture"],
      accommodation_preference: "Mid-range"
    });
  };

  const popularDestinations = [
    {
      name: "Mahabaleshwar",
      state: "Maharashtra, India",
      image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80",
      cost: 19500,
      duration: "3 Days",
      bestTime: "Oct - Jun",
      tag: "3D Digital Twin • Waterfalls",
      rating: 4.9,
      reviewsCount: 384
    },
    {
      name: "Goa",
      state: "India",
      image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80",
      cost: 22000,
      duration: "4 Days",
      bestTime: "Nov - Feb",
      tag: "Sunsets, Beaches & Nightlife",
      rating: 4.8,
      reviewsCount: 512
    },
    {
      name: "Manali",
      state: "Himachal Pradesh",
      image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80",
      cost: 20000,
      duration: "4 Days",
      bestTime: "Oct - Jun",
      tag: "Snow Peaks & Paragliding",
      rating: 4.9,
      reviewsCount: 429
    },
    {
      name: "Jaipur",
      state: "Rajasthan",
      image: "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80",
      cost: 18000,
      duration: "3 Days",
      bestTime: "Oct - Mar",
      tag: "Royal Forts & Palaces",
      rating: 4.7,
      reviewsCount: 310
    },
    {
      name: "Kerala",
      state: "Munnar & Alleppey",
      image: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80",
      cost: 26000,
      duration: "5 Days",
      bestTime: "Sep - Mar",
      tag: "Tea Estates & Backwaters",
      rating: 4.9,
      reviewsCount: 468
    },
    {
      name: "Leh Ladakh",
      state: "Ladakh",
      image: "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=800&q=80",
      cost: 35000,
      duration: "6 Days",
      bestTime: "May - Sep",
      tag: "High Altitude Passes & Monasteries",
      rating: 4.9,
      reviewsCount: 295
    }
  ];

  const trendingDestinations = [
    {
      name: "Varanasi",
      state: "Uttar Pradesh",
      image: "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=600&q=80",
      highlight: "Ganga Aarti & Ghats",
      trendBadge: "+38% Searches This Month"
    },
    {
      name: "Udaipur",
      state: "Rajasthan",
      image: "https://images.unsplash.com/photo-1615836245337-f5b9b2303f10?auto=format&fit=crop&w=600&q=80",
      highlight: "Lake Pichola & City Palace",
      trendBadge: "Popular for Couples"
    },
    {
      name: "Rishikesh",
      state: "Uttarakhand",
      image: "https://images.unsplash.com/photo-1588668214407-6ea9a6d8c272?auto=format&fit=crop&w=600&q=80",
      highlight: "River Rafting & Yoga Hub",
      trendBadge: "Top Weekend Getaway"
    },
    {
      name: "Ooty",
      state: "Tamil Nadu",
      image: "https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=600&q=80",
      highlight: "Nilgiri Mountain Railway",
      trendBadge: "Pleasant Weather"
    }
  ];

  const travelerStories = [
    {
      quote: "TravelMate AI saved our 5-person group trip to Mahabaleshwar. When unexpected heavy rain hit Lingmala Falls, the Weather Agent dynamically swapped it for Mapro Garden and preserved our budget perfectly!",
      author: "Pooja Deshmukh",
      role: "Architect, Pune",
      trip: "Pune to Mahabaleshwar (5 Friends, ₹20k Budget)",
      rating: 5,
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80"
    },
    {
      quote: "The 3D Digital Twin feature let us preview the hill climbs, viewpoint elevations, and route walking times before we even booked. Truly feels like the future of smart travel.",
      author: "Aditya Verma",
      role: "Software Engineer, Bengaluru",
      trip: "Solo Explorer in Manali (₹25k Budget)",
      rating: 5,
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80"
    },
    {
      quote: "As a frequent traveler who dislikes spreadsheets, the Multi-Agent orchestration broke down transit, hotels, meals, and activities down to the exact rupee. Incredible AI execution.",
      author: "Sneha Kapur",
      role: "Product Designer, Mumbai",
      trip: "Family Vacation in Kerala (₹45k Budget)",
      rating: 5,
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"
    }
  ];

  return (
    <div className="space-y-24 pb-16">

      {/* 1. Full-Screen Hero Section with Travel Imagery & Dark Gradient Overlay */}
      <section className="relative min-h-[92vh] flex items-center justify-center overflow-hidden">
        {/* Background Photo */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat transform scale-105 transition-transform duration-1000"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2000&q=85')`,
          }}
        />

        {/* Cinematic Dark Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#102A43]/85 via-[#102A43]/70 to-[#0b1928]/95 backdrop-blur-[2px]" />

        {/* Hero Content Container */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col items-center text-center space-y-8">

          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-xs font-bold tracking-wide shadow-glow-teal animate-fade-in">
            <Sparkles className="w-4 h-4 text-[#FF9F43] animate-pulse" />
            <span className="uppercase tracking-widest text-[11px]">Autonomous Multi-Agent Travel Intelligence</span>
          </div>

          {/* Main Headings */}
          <div className="space-y-4 max-w-4xl">
            <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold text-white tracking-tight leading-[1.1] drop-shadow-sm">
              Your Next Adventure <br className="hidden sm:inline" />
              <span className="bg-gradient-to-r from-[#76C7E8] via-[#52B69A] to-[#FF9F43] bg-clip-text text-transparent">
                Starts Here.
              </span>
            </h1>

            <p className="text-lg sm:text-2xl font-medium text-[#76C7E8] italic">
              "Explore More. Plan Less. Let AI Guide Your Journey."
            </p>

            <p className="text-sm sm:text-base text-slate-200/90 max-w-2xl mx-auto leading-relaxed font-normal">
              TravelMate AI deploys an interconnected mesh of 8 autonomous agents to build personalized day-wise itineraries, enforce rigorous budget caps, and dynamically replan around real-time weather disruptions.
            </p>
          </div>

          {/* Prominent Quick CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              onClick={() => setActiveTab("build-journey")}
              className="px-6 py-4 rounded-2xl bg-gradient-to-r from-[#168AAD] to-[#52B69A] hover:from-[#1a9dc5] hover:to-[#5fc4a8] text-white font-bold text-sm backdrop-blur-md border border-[#76C7E8]/40 shadow-soft transition-all duration-300 flex items-center gap-2 cursor-pointer"
            >
              <Compass className="w-4 h-4 text-amber-300" />
              <span>Build My Journey (Custom Stops, Stays & Food)</span>
            </button>

            <button
              onClick={() => setActiveTab("command-center")}
              className="px-6 py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold text-sm backdrop-blur-md border border-amber-300/40 shadow-soft transition-all duration-300 flex items-center gap-2 cursor-pointer"
            >
              <Activity className="w-4 h-4 text-white" />
              <span>Journey Command Center (Replanning)</span>
            </button>

            <button
              onClick={() => setActiveTab("planner")}
              className="px-8 py-4 rounded-2xl bg-[#FF9F43] hover:bg-[#ff8f24] text-[#102A43] font-black text-sm tracking-wide shadow-glow-orange transition-all duration-300 hover:scale-105 flex items-center gap-2.5 cursor-pointer"
            >
              <Sparkles className="w-5 h-5 text-[#102A43]" />
              <span>Plan My Trip</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => setActiveTab("planner")}
              className="px-6 py-4 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-sm backdrop-blur-md border border-white/25 shadow-soft transition-all duration-300 flex items-center gap-2 cursor-pointer"
            >
              <Zap className="w-4 h-4 text-[#76C7E8]" />
              <span>Personalized AI Trip Planner</span>
            </button>

            <button
              onClick={() => setActiveTab("digital-twin")}
              className="px-6 py-4 rounded-2xl bg-[#168AAD]/40 hover:bg-[#168AAD]/70 text-white font-bold text-sm backdrop-blur-md border border-[#76C7E8]/30 shadow-soft transition-all duration-300 flex items-center gap-2 cursor-pointer"
            >
              <Box className="w-4 h-4 text-[#76C7E8]" />
              <span>Explore 3D Digital Twin</span>
            </button>
          </div>

          {/* 2. Interactive Trip-Search Panel (Airbnb / Google Travel style floating glass box) */}
          <div className="w-full max-w-5xl mt-6 pt-4">
            <form
              onSubmit={handleHeroSearch}
              className="glass-panel dark:bg-[#102A43]/90 rounded-3xl p-6 sm:p-8 shadow-floating border border-white/20 text-left space-y-6"
            >
              <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-700/80 pb-3">
                <span className="text-xs font-black uppercase tracking-wider text-[#168AAD] dark:text-[#76C7E8] flex items-center gap-1.5">
                  <Search className="w-4 h-4" /> Smart Multi-Parameter AI Search
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium hidden sm:inline">
                  Instant synthesis across 8 LangGraph nodes
                </span>
              </div>

              {/* Grid with the 6 search parameters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Starting Location */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                    <Plane className="w-3.5 h-3.5 text-[#168AAD]" /> Starting From
                  </label>
                  <input
                    type="text"
                    value={startingLoc}
                    onChange={(e) => setStartingLoc(e.target.value)}
                    placeholder="e.g. Mumbai, Pune, Delhi"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300/80 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#168AAD]"
                  />
                </div>

                {/* 2. Destination */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#FF9F43]" /> Destination
                  </label>
                  <input
                    type="text"
                    value={destinationInput}
                    onChange={(e) => setDestinationInput(e.target.value)}
                    placeholder="e.g. Mahabaleshwar, Goa"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300/80 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#168AAD]"
                  />
                </div>

                {/* 3. Dates */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#168AAD]" /> Dates
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-1/2 px-2 py-2.5 rounded-xl border border-slate-300/80 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#168AAD]"
                    />
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-1/2 px-2 py-2.5 rounded-xl border border-slate-300/80 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#168AAD]"
                    />
                  </div>
                </div>

                {/* 4. Travelers & Budget */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#168AAD]" /> Travelers: {travelersCount}
                    </label>
                    <span className="text-[11px] font-extrabold text-[#FF9F43]">
                      ₹{budgetVal.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={15}
                      value={travelersCount}
                      onChange={(e) => setTravelersCount(Number(e.target.value))}
                      className="w-20 px-2 py-2 rounded-xl border border-slate-300/80 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#168AAD]"
                    />
                    <input
                      type="range"
                      min={5000}
                      max={100000}
                      step={2000}
                      value={budgetVal}
                      onChange={(e) => setBudgetVal(Number(e.target.value))}
                      className="flex-1 accent-[#FF9F43] cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* 5. Travel Interests Visual Chips */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5 text-[#168AAD]" /> Select Travel Interests
                </label>
                <div className="flex flex-wrap gap-2">
                  {interestOptions.map((item) => {
                    const isSelected = selectedInterests.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleInterest(item)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[#168AAD] text-white shadow-xs"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                        }`}
                      >
                        {isSelected ? `✓ ${item}` : item}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Submit CTA */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  ⚡ Auto-balances accommodation, transit, meal budgets & outdoor rain backups.
                </p>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-8 py-3 rounded-2xl bg-gradient-to-r from-[#168AAD] to-[#102A43] hover:from-[#1a9dc5] hover:to-[#163757] text-white font-black text-xs uppercase tracking-wider shadow-premium transition-all hover:scale-105 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#FF9F43]" />
                  <span>Generate AI Itinerary</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>

          {/* Quick Metrics */}
          <div className="pt-6 grid grid-cols-2 md:grid-cols-4 gap-6 text-white max-w-4xl w-full border-t border-white/10">
            <div>
              <p className="text-3xl font-extrabold text-[#76C7E8]">8 Agents</p>
              <p className="text-xs text-slate-300 font-medium">LangGraph Specialized Mesh</p>
            </div>
            <div>
              <p className="text-3xl font-extrabold text-[#FF9F43]">100% Capped</p>
              <p className="text-xs text-slate-300 font-medium">Strict Budget Intelligence</p>
            </div>
            <div>
              <p className="text-3xl font-extrabold text-[#52B69A]">3D Digital Twin</p>
              <p className="text-xs text-slate-300 font-medium">WebGL Terrain & Waypoints</p>
            </div>
            <div>
              <p className="text-3xl font-extrabold text-white">Dynamic</p>
              <p className="text-xs text-slate-300 font-medium">Real-time Weather Replanning</p>
            </div>
          </div>

        </div>
      </section>

      {/* 3. Popular Destination Cards Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#168AAD]/10 text-[#168AAD] dark:text-[#76C7E8] text-xs font-bold mb-2">
              <MapPin className="w-3.5 h-3.5" />
              <span>Handpicked AI Favorites</span>
            </div>
            <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Popular Destinations
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-xl">
              Curated locations with ready-to-deploy multi-day itineraries, verified hotel rates, and weather contingencies.
            </p>
          </div>

          <button
            onClick={() => setActiveTab("destinations")}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#168AAD] dark:text-[#76C7E8] hover:underline cursor-pointer"
          >
            <span>View all 20+ destinations</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {popularDestinations.map((dest) => (
            <div
              key={dest.name}
              onClick={() => handleQuickDestSelect(dest.name, dest.cost)}
              className="group bg-white dark:bg-[#102A43] rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800 shadow-soft hover:shadow-floating transition-all duration-300 cursor-pointer flex flex-col justify-between"
            >
              <div className="relative h-56 overflow-hidden">
                <img
                  src={dest.image}
                  alt={dest.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />

                <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md text-xs font-bold text-slate-900 dark:text-white shadow-xs">
                  {dest.tag}
                </div>

                <div className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950/70 backdrop-blur-md text-amber-400 text-xs font-extrabold">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  <span>{dest.rating}</span>
                </div>

                <div className="absolute bottom-3 left-3 text-white">
                  <h3 className="text-xl font-black">{dest.name}</h3>
                  <p className="text-xs text-slate-200">{dest.state}</p>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-100 dark:border-slate-800 pb-3">
                  <span>⏱ {dest.duration}</span>
                  <span>🗓 Best: {dest.bestTime}</span>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">Estimated Budget</span>
                    <span className="text-lg font-black text-slate-900 dark:text-white">
                      ₹{dest.cost.toLocaleString()}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="px-4 py-2 rounded-xl bg-[#168AAD] hover:bg-[#102A43] text-white text-xs font-bold transition flex items-center gap-1 shadow-xs"
                  >
                    <span>Instant Plan</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Trending Destinations Section */}
      <section className="bg-slate-100/70 dark:bg-slate-900/40 py-16 border-y border-slate-200/60 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#FF9F43]/20 text-[#FF9F43] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Trending Destinations This Season
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Spike in traveler interest and favorable climate patterns detected by Weather Sentinel.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {trendingDestinations.map((t) => (
              <div
                key={t.name}
                onClick={() => handleQuickDestSelect(t.name, 22000)}
                className="bg-white dark:bg-[#102A43] rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 shadow-soft hover:shadow-premium transition-all duration-300 group cursor-pointer"
              >
                <div className="relative h-44 overflow-hidden">
                  <img
                    src={t.image}
                    alt={t.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 to-transparent" />
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#FF9F43] text-[#102A43] font-black text-[10px] tracking-wide uppercase">
                    {t.trendBadge}
                  </span>
                  <div className="absolute bottom-2.5 left-3 text-white">
                    <h4 className="font-extrabold text-base">{t.name}</h4>
                    <p className="text-[11px] text-slate-200">{t.state}</p>
                  </div>
                </div>
                <div className="p-3.5 flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300 font-medium truncate max-w-[150px]">
                    {t.highlight}
                  </span>
                  <span className="text-[#168AAD] dark:text-[#76C7E8] font-bold shrink-0">
                    Plan →
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. How TravelMate AI Works Section (3-Step Visual Guide) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#168AAD]/10 text-[#168AAD] dark:text-[#76C7E8] text-xs font-bold">
            <Layers className="w-3.5 h-3.5" />
            <span>Seamless 3-Step Journey</span>
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            How TravelMate AI Works
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            From raw conversational input to a fully reconciled, weather-proof travel plan in seconds.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {/* Step 1 */}
          <div className="bg-white dark:bg-[#102A43] rounded-3xl p-8 border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-4 relative group hover:-translate-y-1 transition-transform">
            <div className="w-14 h-14 rounded-2xl bg-[#168AAD]/10 text-[#168AAD] dark:text-[#76C7E8] flex items-center justify-center font-black text-xl">
              01
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              State Your Vision
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Describe your dream trip in natural language or choose specific filters: destination, budget limits, dates, group size, and favorite activities.
            </p>
            <div className="pt-2 text-xs font-bold text-[#168AAD] flex items-center gap-1">
              <span>Preference Extraction</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </div>
          </div>

          {/* Step 2 */}
          <div className="bg-white dark:bg-[#102A43] rounded-3xl p-8 border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-4 relative group hover:-translate-y-1 transition-transform">
            <div className="w-14 h-14 rounded-2xl bg-[#FF9F43]/15 text-[#FF9F43] flex items-center justify-center font-black text-xl">
              02
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              Agents Collaborate
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Eight specialized agents coordinate through LangGraph. The transport, hotel, weather, and budget agents debate and optimize schedules in parallel.
            </p>
            <div className="pt-2 text-xs font-bold text-[#FF9F43] flex items-center gap-1">
              <span>Autonomous Consensus</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </div>
          </div>

          {/* Step 3 */}
          <div className="bg-white dark:bg-[#102A43] rounded-3xl p-8 border border-slate-200/80 dark:border-slate-800 shadow-soft space-y-4 relative group hover:-translate-y-1 transition-transform">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black text-xl">
              03
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              Explore in 3D & Go
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Review day-by-day itineraries with map previews, test 3D Digital Twin elevations, and rest easy knowing dynamic rain replanning has your back.
            </p>
            <div className="pt-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <span>100% Feasibility Verified</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </div>
          </div>
        </div>
      </section>

      {/* 6. Multi-Agent AI Introduction with Interactive Agent Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-50 dark:bg-cyan-950/80 text-[#168AAD] dark:text-[#76C7E8] text-xs font-bold">
            <Cpu className="w-3.5 h-3.5" />
            <span>Interactive Multi-Agent Architecture</span>
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Meet Your 8 Specialized Agents
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Click any agent to inspect its responsibilities and LangGraph orchestration logic.
          </p>
        </div>

        <AgentControlCenter />
      </section>

      {/* 7. Digital Twin Preview Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-[#102A43] via-[#0b1928] to-[#102A43] rounded-3xl p-8 sm:p-12 text-white border border-slate-800 shadow-floating grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-950/80 border border-indigo-500/40 text-indigo-300 text-xs font-bold">
              <Box className="w-3.5 h-3.5 text-indigo-400" />
              <span>3D Spatial Computing Engine</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Virtual 3D Destination Digital Twin
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Don't just read an itinerary—fly through it. Our Three.js WebGL terrain simulator replicates real elevations, mountain passes, water bodies, and viewpoint routes so you know what every trek and transfer feels like before leaving home.
            </p>
            <ul className="space-y-2 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Sahyadri and Himalayan elevation contours & peak markers</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Virtual Time Travel (Dawn, Morning, Noon, Sunset, Night)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Interactive waypoint cards with weather-suitability ratings</span>
              </li>
            </ul>

            <button
              onClick={() => setActiveTab("digital-twin")}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#168AAD] to-[#52B69A] hover:from-[#1a9dc5] hover:to-[#5fc4a8] text-white font-bold text-xs shadow-glow-teal transition-all flex items-center gap-2 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>Launch 3D Explorer</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-6 relative">
            <div className="rounded-2xl overflow-hidden border-2 border-indigo-500/30 shadow-2xl relative group">
              <img
                src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=800&q=80";
                }}
                alt="3D Digital Twin Preview"
                className="w-full h-80 object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between p-3 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-700 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-indigo-400 block">Active Simulation</span>
                  <span className="font-extrabold text-white">Mahabaleshwar Plateau (1,439m)</span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 font-mono font-bold text-[10px]">
                  WebGL Active
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Testimonials / Sample Traveler Stories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center space-y-2 max-w-xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF9F43]/15 text-[#FF9F43] text-xs font-bold">
            <Quote className="w-3.5 h-3.5" />
            <span>Traveler Experiences</span>
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Loved by Modern Explorers
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Real feedback from travelers who relied on TravelMate AI's autonomous replanning.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {travelerStories.map((story, i) => (
            <div
              key={i}
              className="bg-white dark:bg-[#102A43] rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-soft flex flex-col justify-between space-y-4 hover:-translate-y-1 transition-transform"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-1 text-amber-400">
                  {[...Array(story.rating)].map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed italic">
                  "{story.quote}"
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-3">
                <img
                  src={story.avatar}
                  alt={story.author}
                  className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                />
                <div>
                  <h4 className="font-extrabold text-xs text-slate-900 dark:text-white">{story.author}</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{story.role}</p>
                  <p className="text-[10px] text-[#168AAD] font-semibold">{story.trip}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 9. Final Call-to-Action Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-[#168AAD] to-[#102A43] rounded-3xl p-8 sm:p-12 text-white shadow-floating text-center space-y-6 relative overflow-hidden">
          <div className="space-y-2 max-w-2xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
              Ready to Explore Without the Planning Stress?
            </h2>
            <p className="text-xs sm:text-sm text-cyan-100 leading-relaxed">
              Launch your next adventure with multi-agent intelligence, budget capping, and full weather protection.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => setActiveTab("command-center")}
              className="px-6 py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold text-sm backdrop-blur-md border border-amber-300/40 shadow-soft transition-all duration-300 flex items-center gap-2 cursor-pointer"
            >
              <Activity className="w-4 h-4 text-white" />
              <span>Journey Command Center (Replanning)</span>
            </button>

            <button
              onClick={() => setActiveTab("planner")}
              className="px-8 py-3.5 rounded-2xl bg-[#FF9F43] hover:bg-[#ff8f24] text-[#102A43] font-black text-xs uppercase tracking-wider shadow-glow-orange transition-all hover:scale-105 cursor-pointer"
            >
              Plan Your Journey Now
            </button>
            <button
              onClick={() => setActiveTab("companion")}
              className="px-6 py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs backdrop-blur-md border border-white/25 transition cursor-pointer"
            >
              Chat with AI Travel Companion
            </button>
          </div>
        </div>
      </section>

    </div>
  );
};
