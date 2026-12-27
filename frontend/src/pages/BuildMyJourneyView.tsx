import React, { useState, useEffect, useRef } from "react";
import L from "leaflet";
import { useTrip } from "../context/TripContext";
import { useLanguage } from "../context/LanguageContext";
import {
  LivingFacility,
  FoodStop,
  EssentialFacility,
  EntityReview,
  MultiStopRoute,
  RouteOptimizationResult
} from "../types";
import {
  fetchJourneyFacilities,
  fetchEssentialFacilities,
  calculateMultiStopRoute,
  optimizeJourneyRoute,
  submitJourneyReview,
  saveCustomJourney,
  createCustomJourney
} from "../services/api";
import {
  MapPin,
  Calendar,
  Users,
  Car,
  Bike,
  Bus,
  Train,
  Footprints,
  DollarSign,
  Sparkles,
  Navigation,
  Clock,
  Shield,
  Star,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Eye,
  Share2,
  Download,
  Copy,
  RefreshCw,
  Check,
  Search,
  Filter,
  Utensils,
  Bed,
  Fuel,
  Zap,
  Phone,
  Coffee,
  ExternalLink,
  Sliders,
  ChevronDown,
  ChevronUp,
  X,
  Heart,
  Layers,
  Compass,
  FileText,
  Printer
} from "lucide-react";

// Fix Leaflet marker icons when bundled with Vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

interface IntermediateStop {
  id: string;
  title: string;
  type?: string;
  latitude?: number;
  longitude?: number;
  description?: string;
  category?: string;
  estimated_cost_inr?: number;
}

interface TimelineActivity {
  id: string;
  day: number;
  time: string;
  title: string;
  category: "transport" | "sightseeing" | "food" | "stay" | "custom";
  description: string;
  location: string;
  cost: number;
}

export const BuildMyJourneyView: React.FC = () => {
  const { currentPlan, setCurrentPlan, setActiveTab, loading, setNotification } = useTrip();
  const { t } = useLanguage();

  // Mode: "manual" (Create My Own Journey) vs "assisted" (AI-Assisted Journey)
  const [creationMode, setCreationMode] = useState<"manual" | "assisted">("manual");

  // Journey Basic Config
  const [startLocation, setStartLocation] = useState<string>(currentPlan?.user_requirements?.starting_location || "");
  const [finalDestination, setFinalDestination] = useState<string>(currentPlan?.selected_destination?.name || "");
  const [startDate, setStartDate] = useState<string>(currentPlan?.user_requirements?.start_date || "2026-12-10");
  const [endDate, setEndDate] = useState<string>(currentPlan?.user_requirements?.end_date || "2026-12-13");
  const [travelers, setTravelers] = useState<number>(currentPlan?.user_requirements?.num_travellers || 2);
  const [travelMode, setTravelMode] = useState<string>("car");
  const [userBudget, setUserBudget] = useState<number>(currentPlan?.user_requirements?.total_budget || 25000);
  const [accommodationPref, setAccommodationPref] = useState<string>("Resort & Cottages");

  // Multi-Stop Route Stops
  const [intermediateStops, setIntermediateStops] = useState<IntermediateStop[]>([]);

  const [newStopInput, setNewStopInput] = useState<string>("");

  // Discovery Catalogs (Stays, Food, Facilities, Attractions)
  const [livingFacilities, setLivingFacilities] = useState<LivingFacility[]>([]);
  const [foodStops, setFoodStops] = useState<FoodStop[]>([]);
  const [essentialFacilities, setEssentialFacilities] = useState<EssentialFacility[]>([]);
  const [attractionsCatalog, setAttractionsCatalog] = useState<any[]>([]);
  const [isLoadingCatalogs, setIsLoadingCatalogs] = useState<boolean>(false);

  // User Chosen Entity Selections
  const [selectedLivingFacility, setSelectedLivingFacility] = useState<LivingFacility | null>(null);
  const [selectedFoodStops, setSelectedFoodStops] = useState<FoodStop[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());

  // Active Category Tab in Left Panel
  const [activeCatalogTab, setActiveCatalogTab] = useState<"places" | "food" | "stays" | "facilities">("places");
  const [facilityCategoryFilter, setFacilityCategoryFilter] = useState<string>("all");
  const [foodFilter, setFoodFilter] = useState<string>("all");
  const [stayFilter, setStayFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Currently Selected Entity for Inspection in Right Panel
  const [inspectedEntity, setInspectedEntity] = useState<any | null>(null);
  const [inspectedType, setInspectedType] = useState<"place" | "stay" | "food" | "facility" | null>(null);

  // Calculated Route Details
  const [routeData, setRouteData] = useState<MultiStopRoute | null>(null);
  const [isCalculatingRoute, setIsCalculatingRoute] = useState<boolean>(false);

  // AI Route Optimization Agent State & Modal
  const [optimizationResult, setOptimizationResult] = useState<RouteOptimizationResult | null>(null);
  const [showOptimizationModal, setShowOptimizationModal] = useState<boolean>(false);
  const [isOptimizing, setIsOptimizing] = useState<boolean>(false);

  // Editable Timeline & Selected Day
  const [timelineDays, setTimelineDays] = useState<number>(3);
  const [activeTimelineDay, setActiveTimelineDay] = useState<number>(1);
  const [timelineActivities, setTimelineActivities] = useState<TimelineActivity[]>([]);

  // Review Submission Modal
  const [showReviewModal, setShowReviewModal] = useState<boolean>(false);
  const [reviewAuthor, setReviewAuthor] = useState<string>("");
  const [reviewRating, setReviewRating] = useState<number>(5.0);
  const [reviewComment, setReviewComment] = useState<string>("");
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);

  // Share & Export Modals
  const [showShareModal, setShowShareModal] = useState<boolean>(false);
  const [shareToken, setShareToken] = useState<string>("");
  const [showExportModal, setShowExportModal] = useState<boolean>(false);

  // Leaflet Map Ref
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const polylineLayerRef = useRef<L.Polyline | null>(null);

  // ---------------------------------------------------------------------------
  // Load Catalogs on destination change
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (finalDestination.trim()) {
      loadDestData(finalDestination);
    }
  }, [finalDestination]);

  const loadDestData = async (dest: string) => {
    if (!dest.trim()) return;
    setIsLoadingCatalogs(true);
    try {
      const res = await fetchJourneyFacilities(dest);
      if (res) {
        setLivingFacilities(res.living_facilities || []);
        setFoodStops(res.food_stops || []);
        setAttractionsCatalog(res.attractions || []);
        if (res.essential_facilities) {
          setEssentialFacilities(res.essential_facilities);
        } else {
          const efs = await fetchEssentialFacilities(dest);
          setEssentialFacilities(efs);
        }

        // Reset or populate default selected stay & food stops cleanly when switching destinations
        const normDest = dest.trim().toLowerCase();
        const stayMatchesDest = selectedLivingFacility?.destination_name?.toLowerCase().includes(normDest);
        if ((!selectedLivingFacility || !stayMatchesDest) && res.living_facilities?.length > 0) {
          setSelectedLivingFacility(res.living_facilities[0]);
        }
        const foodMatchesDest = selectedFoodStops.some((f) => f.destination_name?.toLowerCase().includes(normDest));
        if ((selectedFoodStops.length === 0 || !foodMatchesDest) && res.food_stops?.length > 0) {
          setSelectedFoodStops(res.food_stops.slice(0, 2));
        }
      }
    } catch (err) {
      console.error("Error loading destination data:", err);
    } finally {
      setIsLoadingCatalogs(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Calculate Multi-Stop Route whenever stops or travel mode changes
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (finalDestination.trim()) {
      calculateRoute();
    }
  }, [startLocation, finalDestination, intermediateStops, travelMode]);

  const calculateRoute = async () => {
    if (!finalDestination.trim()) return;
    setIsCalculatingRoute(true);
    try {
      const data = await calculateMultiStopRoute(startLocation, finalDestination, intermediateStops, travelMode);
      setRouteData(data);
    } catch (err) {
      console.warn("Could not calculate server route, using local heuristic:", err);
    } finally {
      setIsCalculatingRoute(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Build and Synchronize Timeline Activities
  // ---------------------------------------------------------------------------
  useEffect(() => {
    // Calculate days count
    const d1 = new Date(startDate);
    const d2 = new Date(endDate);
    const days = Math.max(1, Math.round((d2.getTime() - d1.getTime()) / (1000 * 3600 * 24)) + 1);
    setTimelineDays(days);

    // Build timeline items based on user's selected stops, stays, and food
    const activities: TimelineActivity[] = [];

    // Day 1: Departure & first stops
    activities.push({
      id: "act_dep",
      day: 1,
      time: "06:30 AM",
      category: "transport",
      title: `Departure from ${startLocation}`,
      description: `Embark on journey via ${travelMode}. Check tyre pressure & navigation.`,
      location: startLocation,
      cost: 0
    });

    if (selectedFoodStops.length > 0) {
      activities.push({
        id: "act_bfast",
        day: 1,
        time: "08:30 AM",
        category: "food",
        title: `Breakfast: ${selectedFoodStops[0].name}`,
        description: `Enjoy ${selectedFoodStops[0].cuisine_type}. Rated ⭐ ${selectedFoodStops[0].rating}`,
        location: selectedFoodStops[0].location,
        cost: selectedFoodStops[0].average_cost_per_person_inr * travelers
      });
    }

    // Add intermediate stops to Day 1 and subsequent days
    intermediateStops.forEach((stop, idx) => {
      const assignedDay = Math.min(days, Math.floor(idx / 2) + 1);
      const timeSlots = ["10:30 AM", "03:30 PM", "11:00 AM", "04:00 PM"];
      activities.push({
        id: `act_stop_${stop.id}`,
        day: assignedDay,
        time: timeSlots[idx % timeSlots.length],
        category: "sightseeing",
        title: `Explore ${stop.title}`,
        description: stop.description || `Visit viewpoints, heritage landmarks, and photo spots.`,
        location: stop.title,
        cost: (stop.estimated_cost_inr || 150) * travelers
      });
    });

    // Add Dining
    if (selectedFoodStops.length > 1) {
      activities.push({
        id: "act_lunch_1",
        day: 1,
        time: "01:30 PM",
        category: "food",
        title: `Lunch: ${selectedFoodStops[1].name}`,
        description: `Signature dishes: ${selectedFoodStops[1].specialties?.slice(0, 2).join(", ") || "Local specialties"}`,
        location: selectedFoodStops[1].location,
        cost: selectedFoodStops[1].average_cost_per_person_inr * travelers
      });
    }

    // Add Stay Check-in
    if (selectedLivingFacility) {
      activities.push({
        id: "act_checkin",
        day: 1,
        time: "05:00 PM",
        category: "stay",
        title: `Check-in: ${selectedLivingFacility.name}`,
        description: `${selectedLivingFacility.facility_type} • ${selectedLivingFacility.distance_from_center}`,
        location: selectedLivingFacility.location,
        cost: selectedLivingFacility.price_per_night_inr
      });
    }

    // Final destination celebration
    activities.push({
      id: "act_final",
      day: Math.min(days, 2),
      time: "06:00 PM",
      category: "sightseeing",
      title: `Arrival & Sunset at ${finalDestination}`,
      description: `Grand viewpoint sunset and market exploration in ${finalDestination}.`,
      location: finalDestination,
      cost: 100 * travelers
    });

    setTimelineActivities(activities);
  }, [startLocation, finalDestination, intermediateStops, selectedLivingFacility, selectedFoodStops, startDate, endDate, travelers, travelMode]);

  // ---------------------------------------------------------------------------
  // Leaflet Map Initialization & Rendering
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current).setView([18.5204, 73.8567], 9);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18,
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;

      // Allow map click to add custom stop!
      map.on("click", (e: L.LeafletMouseEvent) => {
        const customTitle = `Custom Stop (${e.latlng.lat.toFixed(3)}, ${e.latlng.lng.toFixed(3)})`;
        const newStop: IntermediateStop = {
          id: `custom_click_${Date.now()}`,
          title: customTitle,
          latitude: e.latlng.lat,
          longitude: e.latlng.lng,
          category: "User Map Pinpoint"
        };
        setIntermediateStops((prev) => [...prev, newStop]);
        if (setNotification) setNotification(`Added "${customTitle}" from map click.`);
      });
    }

    return () => {
      // Don't unbind if still in view
    };
  }, []);

  // Sync Markers and Polyline on Map
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;

    const map = mapInstanceRef.current;
    const group = markersLayerRef.current;
    group.clearLayers();

    if (polylineLayerRef.current) {
      map.removeLayer(polylineLayerRef.current);
      polylineLayerRef.current = null;
    }

    const latLngs: L.LatLngExpression[] = [];

    // Helper for creating beautiful custom colored SVG HTML markers
    const createCustomIcon = (bgColor: string, iconSymbol: string, label: string) => {
      return L.divIcon({
        className: "custom-map-marker-pin",
        html: `
          <div style="display:flex; flex-direction:column; align-items:center; transform: translate(-50%, -100%); cursor:pointer;">
            <div style="background-color:${bgColor}; color:white; width:34px; height:34px; border-radius:50%; display:flex; align-items:center; justify-content:center; box-shadow:0 4px 12px rgba(0,0,0,0.3); border:2.5px solid white; font-weight:bold; font-size:14px;">
              ${iconSymbol}
            </div>
            <div style="background:rgba(16,42,67,0.92); color:white; font-size:10px; font-weight:700; padding:2px 6px; border-radius:6px; margin-top:2px; white-space:nowrap; box-shadow:0 2px 6px rgba(0,0,0,0.25);">
              ${label}
            </div>
          </div>
        `,
        iconSize: [34, 48],
        iconAnchor: [17, 48],
      });
    };

    // 1. Start Marker (Green)
    const startCoord = getApproxCoords(startLocation);
    const startMarker = L.marker([startCoord[0], startCoord[1]], {
      icon: createCustomIcon("#10B981", "🟢", `Start: ${startLocation}`),
    }).bindPopup(`<b>Start Location</b><br/>${startLocation}`);
    startMarker.on("click", () => {
      setInspectedEntity({ title: startLocation, category: "Starting Point", location: startLocation });
      setInspectedType("place");
    });
    group.addLayer(startMarker);
    latLngs.push([startCoord[0], startCoord[1]]);

    // 2. Intermediate Stops (Purple / Indigo)
    intermediateStops.forEach((stop, idx) => {
      const coord = stop.latitude && stop.longitude ? [stop.latitude, stop.longitude] : getApproxCoords(stop.title);
      const marker = L.marker([coord[0], coord[1]], {
        icon: createCustomIcon("#8B5CF6", `${idx + 1}`, stop.title),
      }).bindPopup(`<b>Stop #${idx + 1}: ${stop.title}</b><br/>${stop.category || "Intermediate Stop"}`);
      marker.on("click", () => {
        setInspectedEntity(stop);
        setInspectedType("place");
      });
      group.addLayer(marker);
      latLngs.push([coord[0], coord[1]]);
    });

    // 3. Final Destination (Blue)
    const destCoord = getApproxCoords(finalDestination);
    const destMarker = L.marker([destCoord[0], destCoord[1]], {
      icon: createCustomIcon("#168AAD", "🔵", `Goal: ${finalDestination}`),
    }).bindPopup(`<b>Final Destination</b><br/>${finalDestination}`);
    destMarker.on("click", () => {
      setInspectedEntity({ title: finalDestination, category: "Final Destination", location: finalDestination });
      setInspectedType("place");
    });
    group.addLayer(destMarker);
    latLngs.push([destCoord[0], destCoord[1]]);

    // 4. Selected Living Facility (Indigo Bed)
    if (selectedLivingFacility && selectedLivingFacility.latitude) {
      const hotelMarker = L.marker([selectedLivingFacility.latitude, selectedLivingFacility.longitude], {
        icon: createCustomIcon("#4F46E5", "🛏️", selectedLivingFacility.name.slice(0, 15) + "..."),
      }).bindPopup(`<b>Chosen Stay:</b> ${selectedLivingFacility.name}<br/>₹${selectedLivingFacility.price_per_night_inr}/night`);
      hotelMarker.on("click", () => {
        setInspectedEntity(selectedLivingFacility);
        setInspectedType("stay");
      });
      group.addLayer(hotelMarker);
    }

    // 5. Selected Food Stops (Amber Fork)
    selectedFoodStops.forEach((fs) => {
      if (fs.latitude && fs.longitude) {
        const fsMarker = L.marker([fs.latitude, fs.longitude], {
          icon: createCustomIcon("#F59E0B", "🍽️", fs.name.slice(0, 14) + "..."),
        }).bindPopup(`<b>Food Stop:</b> ${fs.name}<br/>${fs.cuisine_type}`);
        fsMarker.on("click", () => {
          setInspectedEntity(fs);
          setInspectedType("food");
        });
        group.addLayer(fsMarker);
      }
    });

    // 6. Essential Facilities (Hospitals: Red, Fuel/EV: Orange)
    essentialFacilities.forEach((ef) => {
      if (ef.latitude && ef.longitude) {
        const color = ef.category === "hospital" ? "#EF4444" : ef.category === "fuel" || ef.category === "ev_charging" ? "#F97316" : "#0284C7";
        const icon = ef.category === "hospital" ? "🏥" : ef.category === "fuel" ? "⛽" : ef.category === "ev_charging" ? "⚡" : "🏢";
        const efMarker = L.marker([ef.latitude, ef.longitude], {
          icon: createCustomIcon(color, icon, ef.name.slice(0, 12) + "..."),
        }).bindPopup(`<b>${ef.name}</b><br/>${ef.category_label}<br/>Emergency: ${ef.contact_number}`);
        efMarker.on("click", () => {
          setInspectedEntity(ef);
          setInspectedType("facility");
        });
        group.addLayer(efMarker);
      }
    });

    // Draw route polyline
    if (latLngs.length >= 2) {
      const poly = L.polyline(latLngs, {
        color: "#168AAD",
        weight: 5,
        opacity: 0.85,
        dashArray: "8, 6",
      }).addTo(map);
      polylineLayerRef.current = poly;

      try {
        const bounds = L.latLngBounds(latLngs);
        map.fitBounds(bounds, { padding: [40, 40] });
      } catch (e) {
        // bounds fit fallback
      }
    }
  }, [startLocation, finalDestination, intermediateStops, selectedLivingFacility, selectedFoodStops, essentialFacilities]);

  // Coordinate helper
  const getApproxCoords = (name: string): [number, number] => {
    const clean = (name || "").toLowerCase().trim();
    if (clean.includes("pune")) return [18.5204, 73.8567];
    if (clean.includes("mumbai")) return [19.0760, 72.8777];
    if (clean.includes("lonavala")) return [18.7557, 73.4091];
    if (clean.includes("khandala")) return [18.7618, 73.3752];
    if (clean.includes("mahabaleshwar")) return [17.9237, 73.6586];
    if (clean.includes("panchgani")) return [17.9244, 73.8016];
    if (clean.includes("alibaug")) return [18.6414, 72.8722];
    if (clean.includes("goa")) return [15.2993, 74.1240];
    if (clean.includes("manali")) return [32.2432, 77.1892];
    if (clean.includes("jaipur")) return [26.9124, 75.7873];
    return [18.2 + (clean.length % 5) * 0.1, 73.6 + (clean.length % 4) * 0.1];
  };

  // ---------------------------------------------------------------------------
  // Stop Management: Add, Remove, Reorder
  // ---------------------------------------------------------------------------
  const handleAddStop = () => {
    if (!newStopInput.trim()) return;
    const coords = getApproxCoords(newStopInput);
    const newStop: IntermediateStop = {
      id: `stop_${Date.now()}`,
      title: newStopInput.trim(),
      latitude: coords[0],
      longitude: coords[1],
      category: "Intermediate Stop"
    };
    setIntermediateStops((prev) => [...prev, newStop]);
    setNewStopInput("");
    if (setNotification) setNotification(`Added "${newStop.title}" to route!`);
  };

  const handleRemoveStop = (id: string) => {
    setIntermediateStops((prev) => prev.filter((s) => s.id !== id));
  };

  const handleMoveStop = (idx: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= intermediateStops.length) return;
    const reordered = [...intermediateStops];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);
    setIntermediateStops(reordered);
  };

  // ---------------------------------------------------------------------------
  // Dedicated AI Route Optimization Agent
  // ---------------------------------------------------------------------------
  const handleTriggerRouteOptimization = async () => {
    setIsOptimizing(true);
    try {
      const result = await optimizeJourneyRoute(startLocation, finalDestination, intermediateStops, travelMode);
      setOptimizationResult(result);
      setShowOptimizationModal(true);
    } catch (err: any) {
      if (setNotification) setNotification(`Route optimization failed: ${err.message}`);
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleAcceptOptimizedRoute = () => {
    if (!optimizationResult) return;
    // Update intermediate stops with AI optimized sequence
    const optimized = optimizationResult.optimized_stops.map((s, i) => {
      if (typeof s === "string") {
        const c = getApproxCoords(s);
        return { id: `opt_stop_${i}`, title: s, latitude: c[0], longitude: c[1] };
      }
      return s;
    });
    setIntermediateStops(optimized);
    setShowOptimizationModal(false);
    if (setNotification) {
      setNotification(`Accepted AI Optimized Route! Saved ${optimizationResult.distance_saved_km} km and ~${optimizationResult.time_saved_minutes} mins.`);
    }
  };

  // ---------------------------------------------------------------------------
  // Save & Share Journey
  // ---------------------------------------------------------------------------
  const handleSaveJourney = async () => {
    const journeyPayload = {
      title: `${startLocation} to ${finalDestination} Custom Journey`,
      start_location: startLocation,
      final_destination: finalDestination,
      intermediate_stops: intermediateStops,
      selected_hotel: selectedLivingFacility,
      selected_food_stops: selectedFoodStops,
      timeline_activities: timelineActivities,
      total_budget: userBudget,
      travelers,
      travel_mode: travelMode,
      distance_km: routeData?.total_distance_km || 180,
    };

    try {
      const res = await saveCustomJourney(journeyPayload);
      if (res && res.share_token) {
        setShareToken(res.share_token);
        if (setNotification) setNotification("Journey saved successfully to library!");
        setShowShareModal(true);
      }
    } catch (e: any) {
      if (setNotification) setNotification(`Save error: ${e.message}`);
    }
  };

  // ---------------------------------------------------------------------------
  // Launch into 3D Digital Twin
  // ---------------------------------------------------------------------------
  const handleLaunchDigitalTwin = async () => {
    if (!finalDestination.trim()) {
      if (setNotification) setNotification("Error: Please enter a final destination before launching 3D Digital Twin.");
      return;
    }
    try {
      const payload = {
        destination_name: finalDestination.trim(),
        starting_location: startLocation.trim() || "New Delhi",
        start_date: startDate,
        end_date: endDate,
        num_travellers: travelers,
        total_budget: userBudget,
        travel_type: travelers === 2 ? "Couple" : "Friends Group",
        preferred_transport: travelMode,
        selected_living_facility: selectedLivingFacility,
        selected_food_stops: selectedFoodStops,
        selected_places: intermediateStops.map(s => ({ title: s.title, latitude: s.latitude, longitude: s.longitude })),
      };

      if (setNotification) setNotification("Synchronizing with 3D Digital Twin...");
      const plan = await createCustomJourney(payload);
      setCurrentPlan(plan);
      setActiveTab("digital-twin");
    } catch (err: any) {
      if (setNotification) setNotification(`Digital Twin sync error: ${err.message}`);
    }
  };

  // ---------------------------------------------------------------------------
  // Review Submission Handler
  // ---------------------------------------------------------------------------
  const handleSubmitReview = async () => {
    if (!inspectedEntity || !reviewComment.trim()) return;
    setIsSubmittingReview(true);
    try {
      const entityType = inspectedType === "stay" ? "living_facility" : "food_stop";
      await submitJourneyReview({
        entity_type: entityType,
        entity_id: inspectedEntity.id,
        author: reviewAuthor || "Verified Explorer",
        author_location: "India",
        rating: reviewRating,
        comment: reviewComment,
      });

      if (setNotification) setNotification("Thank you! Your verified review and rating were saved.");
      setShowReviewModal(false);
      setReviewComment("");
      // Refresh local entity ratings
      loadDestData(finalDestination);
    } catch (err: any) {
      if (setNotification) setNotification(`Review submission error: ${err.message}`);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Budget Breakdown Calculations
  // ---------------------------------------------------------------------------
  const transportCostEstimate = (routeData?.total_distance_km || 150) * (travelMode === "car" ? 10 : travelMode === "bike" ? 4 : 7);
  const stayCostEstimate = (selectedLivingFacility?.price_per_night_inr || 3500) * Math.max(1, timelineDays - 1);
  const foodCostEstimate = selectedFoodStops.reduce((sum, fs) => sum + (fs.average_cost_per_person_inr * travelers * timelineDays), 0) || (800 * travelers * timelineDays);
  const ticketsCostEstimate = intermediateStops.length * 150 * travelers;
  const tollParkingEstimate = Math.round(transportCostEstimate * 0.12);
  const totalCalculatedExpense = transportCostEstimate + stayCostEstimate + foodCostEstimate + ticketsCostEstimate + tollParkingEstimate;
  const isOverBudget = totalCalculatedExpense > userBudget;
  const costPerTraveler = Math.round(totalCalculatedExpense / Math.max(1, travelers));

  // ---------------------------------------------------------------------------
  // Filtered Catalogs
  // ---------------------------------------------------------------------------
  const filteredFoodStops = foodStops.filter((fs) => {
    if (foodFilter === "veg" && !fs.is_veg_friendly) return false;
    if (foodFilter === "rated" && fs.rating < 4.7) return false;
    if (foodFilter === "cafe" && !fs.category.toLowerCase().includes("cafe")) return false;
    if (searchQuery && !fs.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const filteredStays = livingFacilities.filter((lf) => {
    if (stayFilter === "resort" && !lf.facility_type.toLowerCase().includes("resort")) return false;
    if (stayFilter === "cottage" && !lf.facility_type.toLowerCase().includes("cottage")) return false;
    if (stayFilter === "budget" && lf.price_per_night_inr > 3000) return false;
    if (stayFilter === "rated" && lf.rating < 4.8) return false;
    if (searchQuery && !lf.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const filteredFacilities = essentialFacilities.filter((ef) => {
    if (facilityCategoryFilter !== "all" && ef.category !== facilityCategoryFilter) return false;
    if (searchQuery && !ef.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="flex flex-col h-[calc(100vh-4.5rem)] bg-[#F8F5EF] dark:bg-[#0B192C] text-slate-800 dark:text-slate-100 overflow-hidden font-sans">
      {/* ===================================================================== */}
      {/* TOP HEADER: Title, Mode Toggle & Actions */}
      {/* ===================================================================== */}
      <header className="flex-none bg-white/90 dark:bg-[#102A43]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-4 py-2.5 flex items-center justify-between z-20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#168AAD] to-[#76C7E8] flex items-center justify-center text-white shadow-md">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5">
                BUILD YOUR OWN JOURNEY
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  Full Control
                </span>
              </h1>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              "Your Journey. Your Choices. AI Makes It Smarter."
            </p>
          </div>
        </div>

        {/* Mode Switcher: Manual vs AI-Assisted */}
        <div className="hidden md:flex items-center bg-slate-100 dark:bg-slate-900/80 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold">
          <button
            onClick={() => setCreationMode("manual")}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              creationMode === "manual"
                ? "bg-white dark:bg-[#168AAD] text-slate-900 dark:text-white shadow-sm"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400"
            }`}
          >
            <Sliders className="w-3.5 h-3.5" /> Create My Own Journey
          </button>
          <button
            onClick={() => setCreationMode("assisted")}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              creationMode === "assisted"
                ? "bg-white dark:bg-[#168AAD] text-slate-900 dark:text-white shadow-sm"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" /> AI-Assisted Journey
          </button>
        </div>

        {/* Top Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleSaveJourney}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 transition-colors"
            title="Save Journey"
          >
            <Download className="w-3.5 h-3.5" /> Save
          </button>
          <button
            onClick={() => setShowShareModal(true)}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 transition-colors"
            title="Share with Friends"
          >
            <Share2 className="w-3.5 h-3.5" /> Share
          </button>
          <button
            onClick={() => setShowExportModal(true)}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 transition-colors"
            title="Export Summary"
          >
            <FileText className="w-3.5 h-3.5" /> PDF
          </button>
          <button
            onClick={handleLaunchDigitalTwin}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#168AAD] to-[#52B69A] hover:brightness-110 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-md transition-transform active:scale-95"
          >
            <Layers className="w-3.5 h-3.5" /> 3D Digital Twin
          </button>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* MAIN 4-QUADRANT WORKSPACE */}
      {/* ===================================================================== */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        {/* ------------------------------------------------------------------- */}
        {/* QUADRANT 1: LEFT PANEL (Journey Config, Stops & Discovery Catalogs) */}
        {/* ------------------------------------------------------------------- */}
        <aside className="w-full lg:w-96 flex-none bg-white dark:bg-[#102A43] border-r border-slate-200/80 dark:border-slate-800 flex flex-col h-full overflow-hidden z-10 shadow-sm">
          {/* Journey Config Collapsible Box */}
          <div className="p-3.5 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 space-y-2.5">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">Start</label>
                <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <input
                    type="text"
                    value={startLocation}
                    onChange={(e) => setStartLocation(e.target.value)}
                    className="w-full bg-transparent focus:outline-none text-xs"
                    placeholder="Starting point"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">Destination</label>
                <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-bold">
                  <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                  <input
                    type="text"
                    value={finalDestination}
                    onChange={(e) => setFinalDestination(e.target.value)}
                    className="w-full bg-transparent focus:outline-none text-xs"
                    placeholder="Final destination"
                  />
                </div>
              </div>
            </div>

            {/* Travel Mode, Travelers, Budget Row */}
            <div className="flex items-center justify-between gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                <Car className="w-3.5 h-3.5 text-[#168AAD]" />
                <select
                  value={travelMode}
                  onChange={(e) => setTravelMode(e.target.value)}
                  className="bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="car" className="dark:bg-slate-800">Car / Cab</option>
                  <option value="bike" className="dark:bg-slate-800">Bike</option>
                  <option value="bus" className="dark:bg-slate-800">Bus</option>
                  <option value="train" className="dark:bg-slate-800">Train</option>
                  <option value="walking" className="dark:bg-slate-800">Walking</option>
                </select>
              </div>

              <div className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                <Users className="w-3.5 h-3.5 text-[#FF9F43]" />
                <input
                  type="number"
                  min="1"
                  max="12"
                  value={travelers}
                  onChange={(e) => setTravelers(Number(e.target.value))}
                  className="w-8 bg-transparent focus:outline-none font-bold text-center"
                />
                <span className="text-[10px] text-slate-400">pax</span>
              </div>

              <div className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
                <input
                  type="number"
                  step="1000"
                  value={userBudget}
                  onChange={(e) => setUserBudget(Number(e.target.value))}
                  className="w-16 bg-transparent focus:outline-none font-bold text-right"
                />
              </div>
            </div>
          </div>

          {/* Intermediate Stops Manager (Pune -> Lonavala -> Khandala -> Mahabaleshwar -> Panchgani) */}
          <div className="p-3 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#102A43]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Navigation className="w-3.5 h-3.5 text-[#168AAD]" /> Intermediate Stops ({intermediateStops.length})
              </span>
              <span className="text-[10px] text-slate-400 font-bold">
                {routeData ? `${routeData.total_distance_km} km • ${routeData.total_duration_formatted}` : "Calculating..."}
              </span>
            </div>

            {/* List of Stops with Reorder & Delete */}
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {intermediateStops.map((stop, idx) => (
                <div
                  key={stop.id}
                  className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-xs group hover:border-[#168AAD] transition-all"
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className="w-5 h-5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-300 font-black text-[10px] flex items-center justify-center flex-none">
                      {idx + 1}
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate">{stop.title}</span>
                  </div>

                  <div className="flex items-center gap-1 flex-none opacity-80 group-hover:opacity-100">
                    <button
                      onClick={() => handleMoveStop(idx, "up")}
                      disabled={idx === 0}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-30"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => handleMoveStop(idx, "down")}
                      disabled={idx === intermediateStops.length - 1}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-30"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => handleRemoveStop(stop.id)}
                      className="p-1 text-rose-400 hover:text-rose-600"
                      title="Remove stop"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}

              {intermediateStops.length === 0 && (
                <p className="text-xs text-slate-400 italic text-center py-2">
                  No intermediate stops added yet. Direct route selected.
                </p>
              )}
            </div>

            {/* Add Stop Input */}
            <div className="mt-2 flex items-center gap-1.5">
              <input
                type="text"
                placeholder="Search attraction, town, viewpoint..."
                value={newStopInput}
                onChange={(e) => setNewStopInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddStop()}
                className="flex-1 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-[#168AAD]"
              />
              <button
                onClick={handleAddStop}
                className="px-2.5 py-1 rounded-lg bg-[#168AAD] hover:bg-[#137494] text-white font-bold text-xs flex items-center gap-1 flex-none transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>

          {/* Discovery Category Navigation Tabs */}
          <div className="flex border-b border-slate-200/80 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/80 text-[11px] font-extrabold">
            <button
              onClick={() => setActiveCatalogTab("places")}
              className={`flex-1 py-2 text-center transition-colors flex items-center justify-center gap-1 ${
                activeCatalogTab === "places"
                  ? "bg-white dark:bg-[#102A43] text-[#168AAD] border-b-2 border-[#168AAD]"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
              }`}
            >
              <Compass className="w-3.5 h-3.5" /> Places
            </button>
            <button
              onClick={() => setActiveCatalogTab("food")}
              className={`flex-1 py-2 text-center transition-colors flex items-center justify-center gap-1 ${
                activeCatalogTab === "food"
                  ? "bg-white dark:bg-[#102A43] text-[#FF9F43] border-b-2 border-[#FF9F43]"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
              }`}
            >
              <Utensils className="w-3.5 h-3.5" /> Food & Dine
            </button>
            <button
              onClick={() => setActiveCatalogTab("stays")}
              className={`flex-1 py-2 text-center transition-colors flex items-center justify-center gap-1 ${
                activeCatalogTab === "stays"
                  ? "bg-white dark:bg-[#102A43] text-[#4F46E5] border-b-2 border-[#4F46E5]"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
              }`}
            >
              <Bed className="w-3.5 h-3.5" /> Find Stay
            </button>
            <button
              onClick={() => setActiveCatalogTab("facilities")}
              className={`flex-1 py-2 text-center transition-colors flex items-center justify-center gap-1 ${
                activeCatalogTab === "facilities"
                  ? "bg-white dark:bg-[#102A43] text-rose-500 border-b-2 border-rose-500"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
              }`}
            >
              <Shield className="w-3.5 h-3.5" /> Facilities
            </button>
          </div>

          {/* Search and Filters Bar */}
          <div className="p-2 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 flex items-center gap-2">
            <div className="flex-1 relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter catalog..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-2 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:outline-none"
              />
            </div>

            {/* Sub-filter pills based on active tab */}
            {activeCatalogTab === "food" && (
              <select
                value={foodFilter}
                onChange={(e) => setFoodFilter(e.target.value)}
                className="text-[10px] font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1"
              >
                <option value="all">All Food</option>
                <option value="veg">Pure Veg</option>
                <option value="rated">⭐ 4.7+</option>
                <option value="cafe">Cafes</option>
              </select>
            )}

            {activeCatalogTab === "stays" && (
              <select
                value={stayFilter}
                onChange={(e) => setStayFilter(e.target.value)}
                className="text-[10px] font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1"
              >
                <option value="all">All Stays</option>
                <option value="resort">Resorts</option>
                <option value="cottage">Cottages</option>
                <option value="budget">&lt; ₹3,000</option>
              </select>
            )}

            {activeCatalogTab === "facilities" && (
              <select
                value={facilityCategoryFilter}
                onChange={(e) => setFacilityCategoryFilter(e.target.value)}
                className="text-[10px] font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1"
              >
                <option value="all">All Facilities</option>
                <option value="hospital">Hospitals</option>
                <option value="pharmacy">Pharmacies</option>
                <option value="police">Police</option>
                <option value="fuel">Fuel / EV</option>
                <option value="atm">ATMs</option>
              </select>
            )}
          </div>

          {/* Catalog Items Scrollable List */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
            {/* PLACES CATALOG */}
            {activeCatalogTab === "places" && (
              <>
                {attractionsCatalog.map((att) => {
                  const isAdded = intermediateStops.some((s) => s.title.toLowerCase() === att.title.toLowerCase());
                  return (
                    <div
                      key={att.id}
                      onClick={() => {
                        setInspectedEntity(att);
                        setInspectedType("place");
                      }}
                      className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all hover:shadow-sm ${
                        isAdded
                          ? "bg-emerald-500/5 border-emerald-500/30 dark:bg-emerald-500/10"
                          : "bg-white dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700 hover:border-[#168AAD]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                            {att.title}
                            {isAdded && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                          </h4>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">{att.description}</p>
                          <div className="flex items-center gap-2 mt-1.5 text-[10px] font-semibold text-slate-500">
                            <span className="text-amber-500">⭐ {att.rating || 4.7}</span>
                            <span>⏱️ {att.duration_hours || 2}h</span>
                            <span>₹{att.estimated_cost_inr || 150}</span>
                          </div>
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isAdded) {
                              setIntermediateStops((prev) => prev.filter((s) => s.title.toLowerCase() !== att.title.toLowerCase()));
                            } else {
                              const coords = getApproxCoords(att.title);
                              setIntermediateStops((prev) => [
                                ...prev,
                                {
                                  id: `att_${att.id}`,
                                  title: att.title,
                                  latitude: att.latitude || coords[0],
                                  longitude: att.longitude || coords[1],
                                  category: att.category || "Sightseeing Attraction",
                                  description: att.description,
                                  estimated_cost_inr: att.estimated_cost_inr || 150
                                }
                              ]);
                            }
                          }}
                          className={`p-1.5 rounded-lg text-xs font-bold transition-colors ${
                            isAdded
                              ? "bg-emerald-500 text-white"
                              : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                          }`}
                        >
                          {isAdded ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </>
            )}

            {/* FOOD CATALOG */}
            {activeCatalogTab === "food" && (
              <>
                {filteredFoodStops.map((fs) => {
                  const isSelected = selectedFoodStops.some((s) => s.id === fs.id);
                  return (
                    <div
                      key={fs.id}
                      onClick={() => {
                        setInspectedEntity(fs);
                        setInspectedType("food");
                      }}
                      className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all hover:shadow-sm ${
                        isSelected
                          ? "bg-amber-500/10 border-amber-500/40"
                          : "bg-white dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700 hover:border-amber-400"
                      }`}
                    >
                      <div className="flex gap-2.5">
                        <img
                          src={fs.image_url}
                          alt={fs.name}
                          className="w-16 h-16 rounded-lg object-cover flex-none bg-slate-200 dark:bg-slate-700"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-1">
                            <h4 className="font-extrabold text-slate-900 dark:text-white truncate text-xs">{fs.name}</h4>
                            <span className="text-[10px] font-black text-amber-500 flex-none">⭐ {fs.rating}</span>
                          </div>
                          <p className="text-[10px] text-slate-500 truncate">{fs.cuisine_type}</p>
                          <p className="text-[10px] text-slate-400 font-medium mt-0.5">{fs.price_range_inr}</p>
                          <div className="mt-1 flex items-center justify-between">
                            <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded">
                              {fs.is_veg_friendly ? "Veg Friendly" : "Multi-Cuisine"}
                            </span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isSelected) {
                                  setSelectedFoodStops((prev) => prev.filter((s) => s.id !== fs.id));
                                } else {
                                  setSelectedFoodStops((prev) => [...prev, fs]);
                                }
                              }}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors ${
                                isSelected ? "bg-amber-500 text-white" : "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                              }`}
                            >
                              {isSelected ? "Selected" : "Add Stop"}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </>
            )}

            {/* STAYS CATALOG */}
            {activeCatalogTab === "stays" && (
              <>
                {filteredStays.map((lf) => {
                  const isSelected = selectedLivingFacility?.id === lf.id;
                  return (
                    <div
                      key={lf.id}
                      onClick={() => {
                        setInspectedEntity(lf);
                        setInspectedType("stay");
                      }}
                      className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all hover:shadow-sm ${
                        isSelected
                          ? "bg-indigo-500/10 border-indigo-500/40 ring-1 ring-indigo-500/30"
                          : "bg-white dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700 hover:border-indigo-400"
                      }`}
                    >
                      <div className="flex gap-2.5">
                        <img
                          src={lf.image_url}
                          alt={lf.name}
                          className="w-16 h-16 rounded-lg object-cover flex-none bg-slate-200 dark:bg-slate-700"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-1">
                            <h4 className="font-extrabold text-slate-900 dark:text-white truncate text-xs">{lf.name}</h4>
                            <span className="text-[10px] font-black text-emerald-600 flex-none">⭐ {lf.rating}</span>
                          </div>
                          <p className="text-[10px] text-slate-500 truncate">{lf.facility_type}</p>
                          <p className="text-[10px] font-black text-slate-800 dark:text-slate-200 mt-0.5">
                            ₹{lf.price_per_night_inr.toLocaleString()} <span className="font-normal text-slate-400">/ night</span>
                          </p>
                          <div className="mt-1 flex items-center justify-between">
                            <span className="text-[9px] text-slate-400 truncate">{lf.distance_from_center}</span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedLivingFacility(lf);
                              }}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors ${
                                isSelected ? "bg-[#4F46E5] text-white" : "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                              }`}
                            >
                              {isSelected ? "Chosen Stay" : "Select Stay"}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </>
            )}

            {/* ESSENTIAL FACILITIES CATALOG */}
            {activeCatalogTab === "facilities" && (
              <>
                {filteredFacilities.map((ef) => (
                  <div
                    key={ef.id}
                    onClick={() => {
                      setInspectedEntity(ef);
                      setInspectedType("facility");
                    }}
                    className="p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-xs cursor-pointer hover:border-rose-400 transition-all hover:shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                          ef.category === "hospital" ? "bg-red-500/10 text-red-600" :
                          ef.category === "fuel" || ef.category === "ev_charging" ? "bg-orange-500/10 text-orange-600" :
                          "bg-blue-500/10 text-blue-600"
                        }`}>
                          {ef.category_label}
                        </span>
                        <h4 className="font-extrabold text-slate-900 dark:text-white text-xs mt-1">{ef.name}</h4>
                        <p className="text-[10px] text-slate-500 mt-0.5">{ef.distance} • {ef.address}</p>
                        <div className="flex items-center gap-2 mt-1.5 text-[10px]">
                          <span className="text-emerald-600 font-bold">● {ef.is_open_24_7 ? "Open 24/7" : "Operating Hours"}</span>
                          <span className="font-semibold text-slate-600 dark:text-slate-300">📞 {ef.contact_number}</span>
                        </div>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setInspectedEntity(ef);
                          setInspectedType("facility");
                        }}
                        className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold"
                      >
                        Inspect
                      </button>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </aside>

        {/* ------------------------------------------------------------------- */}
        {/* QUADRANT 2: CENTER PANEL (Interactive Leaflet Map Canvas) */}
        {/* ------------------------------------------------------------------- */}
        <main className="flex-1 relative flex flex-col min-h-[350px]">
          {/* Map Canvas */}
          <div ref={mapContainerRef} className="w-full h-full z-0 bg-slate-100 dark:bg-slate-950" />

          {/* Floating Map Legend & Tools Overlay */}
          <div className="absolute top-3 left-3 z-10 bg-white/95 dark:bg-[#102A43]/95 backdrop-blur-md px-3 py-2 rounded-2xl shadow-lg border border-slate-200/80 dark:border-slate-800 text-[10px] font-bold space-y-1">
            <span className="text-slate-400 uppercase tracking-wider text-[9px] block">Interactive Map Legend</span>
            <div className="flex flex-wrap gap-2 text-slate-700 dark:text-slate-200">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span> Start</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-sky-500 inline-block"></span> Destination</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-purple-500 inline-block"></span> Stop</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span> Food</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500 inline-block"></span> Stay</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block"></span> Emergency</span>
            </div>
            <p className="text-[9px] text-slate-400 italic pt-0.5">
              Tip: Click anywhere on the map to add a custom waypoint!
            </p>
          </div>

          {/* Floating AI Route Optimizer Quick Pill */}
          <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
            <button
              onClick={handleTriggerRouteOptimization}
              disabled={isOptimizing}
              className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-white font-black text-xs shadow-xl flex items-center gap-1.5 transition-all transform active:scale-95 border border-white/20"
            >
              <Sparkles className="w-4 h-4" />
              {isOptimizing ? "Optimizing..." : "⚡ AI Route Optimizer"}
            </button>
          </div>
        </main>

        {/* ------------------------------------------------------------------- */}
        {/* QUADRANT 3: RIGHT PANEL (Selected Place Details & Customer Reviews) */}
        {/* ------------------------------------------------------------------- */}
        <aside className="w-full lg:w-80 flex-none bg-white dark:bg-[#102A43] border-l border-slate-200/80 dark:border-slate-800 flex flex-col h-full overflow-hidden z-10 shadow-sm">
          {inspectedEntity ? (
            <div className="flex flex-col h-full overflow-hidden">
              {/* Header Image or Banner */}
              <div className="relative h-40 bg-slate-200 dark:bg-slate-800 flex-none overflow-hidden">
                <img
                  src={
                    inspectedEntity.image_url ||
                    "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80"
                  }
                  alt={inspectedEntity.name || inspectedEntity.title}
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => setInspectedEntity(null)}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="absolute bottom-2 left-2 bg-black/70 backdrop-blur-sm text-white px-2 py-0.5 rounded-lg text-[10px] font-bold">
                  {inspectedEntity.category_label || inspectedEntity.facility_type || inspectedEntity.category || "Location"}
                </div>
              </div>

              {/* Entity Info Scroll Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white leading-tight">
                    {inspectedEntity.name || inspectedEntity.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {inspectedEntity.location || inspectedEntity.address || finalDestination}
                  </p>
                </div>

                {/* Rating & Reviews Score */}
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-xs">
                  <div>
                    <div className="flex items-center gap-1 font-black text-amber-500 text-sm">
                      <Star className="w-4 h-4 fill-amber-500" />
                      <span>{inspectedEntity.rating || 4.8} / 5.0</span>
                    </div>
                    <span className="text-[10px] text-slate-400">
                      Based on {inspectedEntity.reviews_count || (inspectedEntity.reviews?.length || 42)} verified reviews
                    </span>
                  </div>

                  <button
                    onClick={() => setShowReviewModal(true)}
                    className="px-2.5 py-1 rounded-lg bg-[#168AAD] hover:bg-[#137494] text-white font-bold text-[11px] transition-colors"
                  >
                    + Write Review
                  </button>
                </div>

                {/* Price & Amenities */}
                {inspectedEntity.price_per_night_inr && (
                  <div className="text-xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Indicative Price</span>
                    <p className="text-sm font-black text-slate-900 dark:text-white">
                      ₹{inspectedEntity.price_per_night_inr.toLocaleString()} <span className="text-xs font-normal text-slate-400">/ night</span>
                    </p>
                  </div>
                )}

                {inspectedEntity.specialties && (
                  <div className="text-xs space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Must Try Specialties</span>
                    <div className="flex flex-wrap gap-1">
                      {inspectedEntity.specialties.map((spec: string, i: number) => (
                        <span key={i} className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold text-[10px]">
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {inspectedEntity.amenities && (
                  <div className="text-xs space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Verified Amenities</span>
                    <div className="flex flex-wrap gap-1">
                      {inspectedEntity.amenities.map((am: string, i: number) => (
                        <span key={i} className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold text-[10px]">
                          ✓ {am}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Emergency Contact */}
                {inspectedEntity.contact_number && (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/50 text-xs">
                    <span className="text-[10px] font-extrabold text-rose-600 uppercase">Contact & Emergency</span>
                    <p className="font-black text-slate-800 dark:text-slate-200 mt-0.5">📞 {inspectedEntity.contact_number}</p>
                    {inspectedEntity.emergency_helpline && (
                      <p className="text-[10px] text-rose-500 font-bold">Helpline: {inspectedEntity.emergency_helpline}</p>
                    )}
                  </div>
                )}

                {/* Customer Reviews Section */}
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider flex items-center justify-between">
                    Customer Reviews
                    <span className="text-[10px] text-slate-400 font-normal">Genuine traveler feedback</span>
                  </h4>

                  <div className="space-y-2">
                    {inspectedEntity.reviews && inspectedEntity.reviews.length > 0 ? (
                      inspectedEntity.reviews.map((rev: EntityReview, idx: number) => (
                        <div key={idx} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800 text-[11px] space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-slate-800 dark:text-slate-200">{rev.author}</span>
                            <span className="text-amber-500 font-bold">⭐ {rev.rating}</span>
                          </div>
                          <p className="text-slate-600 dark:text-slate-400 italic">"{rev.comment}"</p>
                          <div className="flex items-center justify-between text-[9px] text-slate-400">
                            <span>{rev.author_location || "India"}</span>
                            <span>{rev.date}</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400 italic">
                        No user reviews yet. Be the first to share your experience!
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom Drawer Actions */}
              <div className="p-3 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center gap-2 flex-none">
                {inspectedType === "stay" && (
                  <button
                    onClick={() => setSelectedLivingFacility(inspectedEntity)}
                    className="flex-1 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white font-extrabold text-xs shadow-md transition-all text-center"
                  >
                    {selectedLivingFacility?.id === inspectedEntity.id ? "✓ Currently Chosen Stay" : "Choose This Stay"}
                  </button>
                )}

                {inspectedType === "food" && (
                  <button
                    onClick={() => {
                      if (selectedFoodStops.some((s) => s.id === inspectedEntity.id)) {
                        setSelectedFoodStops((prev) => prev.filter((s) => s.id !== inspectedEntity.id));
                      } else {
                        setSelectedFoodStops((prev) => [...prev, inspectedEntity]);
                      }
                    }}
                    className={`flex-1 py-2 rounded-xl font-extrabold text-xs shadow-md transition-all text-center ${
                      selectedFoodStops.some((s) => s.id === inspectedEntity.id)
                        ? "bg-rose-500 hover:bg-rose-600 text-white"
                        : "bg-[#FF9F43] hover:bg-[#F39C12] text-white"
                    }`}
                  >
                    {selectedFoodStops.some((s) => s.id === inspectedEntity.id) ? "Remove Food Stop" : "Add to Food Stops"}
                  </button>
                )}

                {inspectedType === "place" && (
                  <button
                    onClick={() => {
                      const isAdded = intermediateStops.some((s) => s.title.toLowerCase() === (inspectedEntity.title || inspectedEntity.name).toLowerCase());
                      if (isAdded) {
                        setIntermediateStops((prev) => prev.filter((s) => s.title.toLowerCase() !== (inspectedEntity.title || inspectedEntity.name).toLowerCase()));
                      } else {
                        const coords = getApproxCoords(inspectedEntity.title || inspectedEntity.name);
                        setIntermediateStops((prev) => [
                          ...prev,
                          {
                            id: `stop_${Date.now()}`,
                            title: inspectedEntity.title || inspectedEntity.name,
                            latitude: inspectedEntity.latitude || coords[0],
                            longitude: inspectedEntity.longitude || coords[1],
                            category: inspectedEntity.category || "Sightseeing"
                          }
                        ]);
                      }
                    }}
                    className="flex-1 py-2 rounded-xl bg-[#168AAD] hover:bg-[#137494] text-white font-extrabold text-xs shadow-md transition-all text-center"
                  >
                    {intermediateStops.some((s) => s.title.toLowerCase() === (inspectedEntity.title || inspectedEntity.name).toLowerCase())
                      ? "Remove Stop from Route"
                      : "Add Stop to Route"}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-slate-400 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                <Compass className="w-6 h-6" />
              </div>
              <h4 className="font-extrabold text-slate-700 dark:text-slate-300 text-sm">No Location Inspected</h4>
              <p className="text-xs leading-relaxed max-w-xs">
                Click on any map marker, hotel, restaurant, or intermediate stop to inspect live ratings, verified customer reviews, amenities, and costs.
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* ===================================================================== */}
      {/* QUADRANT 4: BOTTOM PANEL (Smart Timeline & Live Budget Utilization) */}
      {/* ===================================================================== */}
      <footer className="flex-none bg-white dark:bg-[#102A43] border-t border-slate-200/80 dark:border-slate-800 px-4 py-2.5 z-20 flex flex-col md:flex-row items-center justify-between gap-3 shadow-lg">
        {/* Timeline Day Switcher and Conflict Safety Alert */}
        <div className="flex items-center gap-3 w-full md:w-auto overflow-x-auto">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
            {Array.from({ length: timelineDays }).map((_, i) => (
              <button
                key={i}
                onClick={() => setActiveTimelineDay(i + 1)}
                className={`px-3 py-1 rounded-lg text-xs font-black transition-all ${
                  activeTimelineDay === i + 1
                    ? "bg-[#168AAD] text-white shadow-sm"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
                }`}
              >
                Day {i + 1}
              </button>
            ))}
          </div>

          {/* Timeline schedule preview items */}
          <div className="hidden xl:flex items-center gap-2 text-xs overflow-x-auto py-1">
            {timelineActivities
              .filter((a) => a.day === activeTimelineDay)
              .slice(0, 4)
              .map((act) => (
                <div
                  key={act.id}
                  className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 flex-none"
                >
                  <span className="text-[10px] font-bold text-[#168AAD]">{act.time}</span>
                  <span className="font-extrabold text-slate-800 dark:text-slate-200 text-xs truncate max-w-[130px]">
                    {act.title}
                  </span>
                </div>
              ))}
          </div>
        </div>

        {/* Live Itemized Budget Summary & Over-Budget Alert */}
        <div className="flex items-center gap-4 text-xs">
          <div className="text-right">
            <div className="flex items-center gap-1.5 justify-end">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Calculated</span>
              <span className={`text-sm font-black ${isOverBudget ? "text-rose-600" : "text-emerald-600"}`}>
                ₹{totalCalculatedExpense.toLocaleString()}
              </span>
              <span className="text-slate-400 font-medium text-[11px]">/ ₹{userBudget.toLocaleString()}</span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium">
              ₹{costPerTraveler.toLocaleString()} per traveler ({travelers} travelers)
            </p>
          </div>

          {isOverBudget && (
            <div className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[10px] font-bold border border-rose-500/20">
              <AlertTriangle className="w-3.5 h-3.5 flex-none" />
              <span>Over Budget by ₹{(totalCalculatedExpense - userBudget).toLocaleString()}</span>
            </div>
          )}

          {/* Route Optimization Quick Trigger */}
          <button
            onClick={handleTriggerRouteOptimization}
            className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-md transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI Optimize Route
          </button>
        </div>
      </footer>

      {/* ===================================================================== */}
      {/* MODAL 1: AI ROUTE OPTIMIZATION AGENT COMPARISON (Side-by-Side) */}
      {/* ===================================================================== */}
      {showOptimizationModal && optimizationResult && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-[#102A43] w-full max-w-3xl rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    Agentic AI Route Optimization
                  </h3>
                  <p className="text-xs text-slate-500">
                    Comparing your original sequence vs. the AI-optimized shortest path.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowOptimizationModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Savings Highlights Metric Cards */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-center">
                <span className="text-[10px] font-bold text-emerald-600 uppercase">Distance Saved</span>
                <p className="text-lg font-black text-emerald-600 mt-0.5">{optimizationResult.distance_saved_km} km</p>
              </div>
              <div className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-center">
                <span className="text-[10px] font-bold text-sky-600 uppercase">Driving Time Saved</span>
                <p className="text-lg font-black text-sky-600 mt-0.5">{optimizationResult.time_saved_formatted || `${optimizationResult.time_saved_minutes} mins`}</p>
              </div>
              <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-center">
                <span className="text-[10px] font-bold text-amber-600 uppercase">Fuel & Toll Saved</span>
                <p className="text-lg font-black text-amber-600 mt-0.5">₹{optimizationResult.cost_saved_inr.toLocaleString()}</p>
              </div>
            </div>

            {/* Side-by-Side Comparison Columns */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* My Original Route */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between font-extrabold text-slate-800 dark:text-slate-200 pb-2 border-b border-slate-200 dark:border-slate-800">
                  <span>My Original Route</span>
                  <span className="text-slate-500 font-bold">{optimizationResult.original_distance_km} km</span>
                </div>
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center gap-2 text-emerald-600 font-bold">🟢 Start: {startLocation}</div>
                  {intermediateStops.map((s, idx) => (
                    <div key={idx} className="flex items-center gap-2 pl-4 text-slate-600 dark:text-slate-300">
                      ↓ #{idx + 1}: {s.title}
                    </div>
                  ))}
                  <div className="flex items-center gap-2 text-sky-600 font-bold">🔵 Destination: {finalDestination}</div>
                </div>
              </div>

              {/* AI Optimized Route */}
              <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 space-y-2">
                <div className="flex items-center justify-between font-extrabold text-emerald-700 dark:text-emerald-400 pb-2 border-b border-emerald-200 dark:border-emerald-800">
                  <span className="flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> AI Optimized Route</span>
                  <span>{optimizationResult.optimized_distance_km} km</span>
                </div>
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center gap-2 text-emerald-600 font-bold">🟢 Start: {startLocation}</div>
                  {optimizationResult.optimized_stops.map((s: any, idx: number) => {
                    const title = typeof s === "string" ? s : s.title || s.name;
                    return (
                      <div key={idx} className="flex items-center gap-2 pl-4 text-slate-700 dark:text-slate-200 font-semibold">
                        ↓ #{idx + 1}: {title}
                      </div>
                    );
                  })}
                  <div className="flex items-center gap-2 text-sky-600 font-bold">🔵 Destination: {finalDestination}</div>
                </div>
              </div>
            </div>

            {/* AI Agent Reasoning Explanations */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
              <span className="text-[10px] font-black uppercase text-slate-400">Agent Reasoning Log</span>
              <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc list-inside">
                {optimizationResult.reasoning.map((note, i) => (
                  <li key={i}>{note}</li>
                ))}
              </ul>
            </div>

            {/* Explicit User Decision Rules */}
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 text-[11px] text-amber-800 dark:text-amber-300 font-medium flex items-center gap-2">
              <Shield className="w-4 h-4 flex-none" />
              <span>
                <strong>Your Decision Matters:</strong> TRAVELMATE AI will never alter your itinerary without your explicit confirmation.
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowOptimizationModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Keep My Original Route
              </button>
              <button
                onClick={handleAcceptOptimizedRoute}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white font-black text-xs shadow-md transition-all active:scale-95"
              >
                Accept Optimized Route
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: WRITE VERIFIED CUSTOMER REVIEW MODAL */}
      {/* ===================================================================== */}
      {showReviewModal && inspectedEntity && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-[#102A43] w-full max-w-md rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Write a Customer Review
                </h3>
                <p className="text-xs text-slate-500 truncate max-w-xs">{inspectedEntity.name || inspectedEntity.title}</p>
              </div>
              <button onClick={() => setShowReviewModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Your Name</label>
                <input
                  type="text"
                  placeholder="e.g. Rahul Sharma"
                  value={reviewAuthor}
                  onChange={(e) => setReviewAuthor(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Star Rating (1 - 5)</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 focus:outline-none"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= reviewRating ? "text-amber-500 fill-amber-500" : "text-slate-300 dark:text-slate-600"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="font-extrabold text-amber-500 ml-2">{reviewRating}.0 / 5.0</span>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Detailed Review</label>
                <textarea
                  rows={4}
                  placeholder="Share details on service, cleanliness, views, food quality, hygiene..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 focus:outline-none resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowReviewModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitReview}
                disabled={isSubmittingReview || !reviewComment.trim()}
                className="px-5 py-2 rounded-xl bg-[#168AAD] hover:bg-[#137494] text-white font-extrabold text-xs shadow-md transition-colors disabled:opacity-50"
              >
                {isSubmittingReview ? "Submitting..." : "Submit Review"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: SHARE WITH FRIENDS MODAL */}
      {/* ===================================================================== */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-[#102A43] w-full max-w-md rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Share2 className="w-5 h-5 text-[#168AAD]" />
                <h3 className="text-base font-black text-slate-900 dark:text-white">Share Journey with Friends</h3>
              </div>
              <button onClick={() => setShowShareModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Invite friends or co-travelers to view your custom route, stays, and chosen food stops. Group members can explore the itinerary and propose stops!
            </p>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold text-[#168AAD] truncate">
                {`${typeof window !== "undefined" ? window.location.origin : ""}/build-journey?shared=${shareToken || "TMJ-7492A"}`}
              </span>
              <button
                onClick={() => {
                  const origin = typeof window !== "undefined" ? window.location.origin : "";
                  navigator.clipboard.writeText(`${origin}/build-journey?shared=${shareToken || "TMJ-7492A"}`);
                  if (setNotification) setNotification("Share link copied to clipboard!");
                }}
                className="px-3 py-1.5 rounded-xl bg-[#168AAD] text-white text-xs font-bold flex items-center gap-1 flex-none"
              >
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
            </div>

            <div className="pt-2 text-right">
              <button
                onClick={() => setShowShareModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 4: EXPORT JOURNEY AS PDF / PRINTABLE SUMMARY */}
      {/* ===================================================================== */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-[#102A43] w-full max-w-2xl rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#168AAD]" />
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Journey Summary & Export
                </h3>
              </div>
              <button onClick={() => setShowExportModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs space-y-3">
              <div className="border-b border-slate-200 dark:border-slate-700 pb-2">
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  {startLocation} → {intermediateStops.map(s => s.title).join(" → ")} → {finalDestination}
                </h2>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Dates: {startDate} to {endDate} ({timelineDays} Days) • {travelers} Travelers • Mode: {travelMode.toUpperCase()}
                </p>
              </div>

              {/* Stays & Food */}
              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <div>
                  <span className="font-extrabold text-[#168AAD] block">Chosen Stay</span>
                  <p className="font-bold text-slate-800 dark:text-slate-200">{selectedLivingFacility?.name || "Curated Stay"}</p>
                  <p className="text-slate-500">₹{selectedLivingFacility?.price_per_night_inr || 3500}/night</p>
                </div>
                <div>
                  <span className="font-extrabold text-[#FF9F43] block">Chosen Food Stops ({selectedFoodStops.length})</span>
                  <ul className="text-slate-700 dark:text-slate-300">
                    {selectedFoodStops.map(fs => (
                      <li key={fs.id}>• {fs.name} (⭐ {fs.rating})</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Day Schedule Summary */}
              <div className="border-t border-slate-200 dark:border-slate-700 pt-2 space-y-1.5">
                <span className="font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-[10px] block">
                  Itinerary Schedule
                </span>
                {timelineActivities.slice(0, 8).map(act => (
                  <div key={act.id} className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500 font-mono">Day {act.day} {act.time}</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{act.title}</span>
                    <span className="text-slate-400">₹{act.cost}</span>
                  </div>
                ))}
              </div>

              {/* Budget Total */}
              <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex items-center justify-between font-extrabold text-xs">
                <span>Total Calculated Expenses</span>
                <span className="text-[#168AAD]">₹{totalCalculatedExpense.toLocaleString()}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="px-5 py-2 rounded-xl bg-[#168AAD] hover:bg-[#137494] text-white font-extrabold text-xs flex items-center gap-1.5 shadow-md"
              >
                <Printer className="w-3.5 h-3.5" /> Print / Save as PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
