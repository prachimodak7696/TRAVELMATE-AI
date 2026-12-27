import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import type { TravelPlan, ActivityItem } from "../types";
import { Navigation, ExternalLink } from "lucide-react";

// Fix Leaflet marker icons when bundled with Vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

interface Props {
  plan: TravelPlan;
}

export const InteractiveMap: React.FC<Props> = ({ plan }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [selectedDay, setSelectedDay] = useState<number>(0); // 0 = All Days

  const dest = plan.selected_destination;
  const hotel = plan.selected_hotel;
  const itinerary = plan.itinerary;

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current).setView([dest.latitude, dest.longitude], 12);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      const markersGroup = L.layerGroup().addTo(map);
      markersLayerRef.current = markersGroup;
      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [dest.id]);

  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;

    const map = mapInstanceRef.current;
    const group = markersLayerRef.current;
    group.clearLayers();

    const bounds = L.latLngBounds([[dest.latitude, dest.longitude], [dest.latitude, dest.longitude]]);

    // Hotel custom icon (blue)
    if (hotel) {
      const hotelIcon = L.divIcon({
        className: "custom-hotel-pin",
        html: `<div style="background-color: #2563eb; color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; border: 2px solid white; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.2);">🏨</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      const hotelMarker = L.marker([hotel.latitude, hotel.longitude], { icon: hotelIcon })
        .bindPopup(`
          <div style="font-family: inherit; font-size: 12px; line-height: 1.4;">
            <b style="font-size: 14px; color: #1e293b;">${hotel.name}</b><br/>
            <span style="color: #64748b;">${hotel.address}</span><br/>
            <span style="color: #0f766e; font-weight: bold;">₹${hotel.price_per_night_inr.toLocaleString()} / night • ${hotel.rating}★</span>
          </div>
        `);
      group.addLayer(hotelMarker);
      bounds.extend([hotel.latitude, hotel.longitude]);
    }

    // Filter activities by day
    const daysToShow = selectedDay === 0 ? itinerary : itinerary.filter(d => d.day_number === selectedDay);

    const routeLatLngs: L.LatLngExpression[] = [];
    if (hotel) {
      routeLatLngs.push([hotel.latitude, hotel.longitude]);
    }

    daysToShow.forEach((day) => {
      const allDayActs: ActivityItem[] = [
        ...day.morning_activities,
        ...day.afternoon_activities,
        ...day.evening_activities,
      ];

      allDayActs.forEach((act, idx) => {
        const pinIcon = L.divIcon({
          className: "custom-act-pin",
          html: `<div style="background-color: #0d9488; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; border: 2px solid white; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.2);">${day.day_number}.${idx + 1}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14]
        });

        const actMarker = L.marker([act.latitude, act.longitude], { icon: pinIcon })
          .bindPopup(`
            <div style="font-family: inherit; font-size: 12px; line-height: 1.4;">
              <b style="font-size: 13px; color: #0f172a;">${act.title}</b><br/>
              <span style="color: #64748b;">${act.category} • Day ${day.day_number}</span><br/>
              <p style="margin: 4px 0; color: #334155;">${act.description}</p>
              <span style="color: #0d9488; font-weight: 700;">₹${act.estimated_cost_inr > 0 ? act.estimated_cost_inr : "Free"} Admission • 🕒 ${act.opening_hours}</span>
            </div>
          `);
        group.addLayer(actMarker);
        bounds.extend([act.latitude, act.longitude]);
        routeLatLngs.push([act.latitude, act.longitude]);
      });
    });

    // Draw route polyline
    if (routeLatLngs.length > 1) {
      const polyline = L.polyline(routeLatLngs, {
        color: "#0d9488",
        weight: 3,
        dashArray: "6, 6",
        opacity: 0.8
      });
      group.addLayer(polyline);
    }

    // Fit map bounds
    try {
      map.fitBounds(bounds, { padding: [50, 50] });
    } catch (e) {
      // fallback
    }

  }, [dest.id, selectedDay, hotel?.id]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-soft overflow-hidden">

      {/* Map Control Bar */}
      <div className="p-4 bg-slate-50/80 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/80 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold">
            <Navigation className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {dest.name} Geographic Route & Navigator
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Interactive pins for accommodation and day-wise attractions
            </p>
          </div>
        </div>

        {/* Day Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => setSelectedDay(0)}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${selectedDay === 0
              ? "bg-teal-600 text-white shadow-xs"
              : "bg-white dark:bg-slate-850 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
              }`}
          >
            All Days
          </button>
          {itinerary.map((d) => (
            <button
              key={d.day_number}
              onClick={() => setSelectedDay(d.day_number)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${selectedDay === d.day_number
                ? "bg-teal-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-850 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                }`}
            >
              Day {d.day_number}
            </button>
          ))}
        </div>
      </div>

      {/* Map Canvas */}
      <div className="relative h-[480px] w-full">
        <div ref={mapContainerRef} className="w-full h-full" />

        {/* Legend Overlay */}
        <div className="absolute bottom-4 left-4 z-20 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-3 rounded-xl shadow-md border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
          <div className="font-bold text-[11px] uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
            Map Legend
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full bg-blue-600 border border-white shadow-xs inline-block" />
            <span className="text-slate-600 dark:text-slate-300 font-medium">Hotel ({hotel?.name?.slice(0, 16)}...)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full bg-teal-600 border border-white shadow-xs inline-block" />
            <span className="text-slate-600 dark:text-slate-300 font-medium">Daily Sightseeing Spots</span>
          </div>
        </div>

        {/* External Google Maps Link */}
        <div className="absolute top-4 right-4 z-20">
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(dest.name + " attractions")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-md text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-teal-700 hover:bg-white dark:hover:bg-slate-800 transition-all border border-slate-200 dark:border-slate-700"
          >
            <span>Google Maps</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>
        </div>
      </div>

    </div>
  );
};
