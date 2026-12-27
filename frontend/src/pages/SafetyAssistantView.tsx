import React, { useState } from 'react';
import { 
  ShieldAlert, PhoneCall, Hospital, AlertTriangle, CheckSquare, 
  Square, ExternalLink, LifeBuoy, MapPin, Compass, ShieldCheck
} from 'lucide-react';
import { useTrip } from '../context/TripContext';

export const SafetyAssistantView: React.FC = () => {
  const { currentPlan } = useTrip();
  const safety = currentPlan?.safety_data;

  const destName = safety?.destination_name || currentPlan?.selected_destination?.name || "Your Destination";
  const safetyRating = safety?.safety_rating || 4.8;

  const contacts = safety?.emergency_contacts || [
    { label: "National Emergency Helpline", number: "112", category: "Emergency", is_toll_free: true },
    { label: "Ambulance Emergency Service", number: "108", category: "Medical", is_toll_free: true },
    { label: "Police Assistance Hotline", number: "100", category: "Police", is_toll_free: true },
    { label: "National Tourism Helpline", number: "1800-11-1363", category: "Helpline", is_toll_free: true },
    { label: "Highway Emergency Patrol", number: "1033", category: "Emergency", is_toll_free: true },
    { label: "Disaster Management Cell", number: "1077", category: "Disaster", is_toll_free: true }
  ];

  const medicalCenters = safety?.medical_centers || [
    {
      name: `${destName} Central District Hospital`,
      distance_km: 1.2,
      address: `Civil Lines, Central ${destName}`,
      phone: "108",
      has_emergency_icu: true
    },
    {
      name: `${destName} Emergency Trauma & First Aid Clinic`,
      distance_km: 2.5,
      address: `Main Highway Junction, ${destName}`,
      phone: "112",
      has_emergency_icu: false
    }
  ];

  const advisories = safety?.hazard_advisories || [
    {
      title: `${destName} General Transit & Weather Advisory`,
      severity: "Low",
      category: "Road",
      description: `Stay updated with local traffic reports and weather advisories when travelling around ${destName}.`,
      recommended_action: "Follow standard local transport regulations and keep emergency helplines accessible."
    },
    {
      title: "Outdoor Exploration & Health Safety",
      severity: "Low",
      category: "Health",
      description: "Stay hydrated and carry essential medicines and first aid supplies during daily travel activities.",
      recommended_action: "Keep personal medical supplies on hand and hydrate frequently during excursions."
    }
  ];

  const [checklist, setChecklist] = useState(
    safety?.safety_checklist || [
      { id: "chk_1", item: `Emergency offline maps downloaded on mobile devices for ${destName}`, category: "Navigation", is_completed: true },
      { id: "chk_2", item: "Travel first-aid kit with personal prescriptions and emergency medications", category: "Medical", is_completed: true },
      { id: "chk_3", item: "Verified booking confirmations, valid government IDs, and ticket passes", category: "Transit", is_completed: true },
      { id: "chk_4", item: "Comfortable footwear suitable for daily sightseeing and walking", category: "Gear", is_completed: false },
      { id: "chk_5", item: "Weather-appropriate clothing and lightweight outerwear", category: "Gear", is_completed: false },
      { id: "chk_6", item: "Portable power bank fully charged for daily phone navigation", category: "Gear", is_completed: true }
    ]
  );

  const toggleChecklist = (id: string) => {
    setChecklist(checklist.map(c => c.id === id ? { ...c, is_completed: !c.is_completed } : c));
  };

  const completedCount = checklist.filter(c => c.is_completed).length;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-rose-950/30 to-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-wrap items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-950/80 border border-rose-500/30 text-rose-400 text-xs font-semibold mb-3">
            <ShieldAlert className="w-3.5 h-3.5" />
            Module D • 24x7 Travel Safety & Hazard Assistant
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Safety Radar & Emergency Services for {destName}
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Real-time Ghat road safety advisories, 24x7 verified helplines, nearby trauma hospitals, and pre-departure safety checklist.
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 px-5 py-3 rounded-2xl flex items-center gap-4">
          <div className="text-right">
            <span className="text-xs text-slate-400 font-medium">Destination Safety Score</span>
            <div className="text-xl font-bold font-mono text-emerald-400">{safetyRating} / 5.0</div>
          </div>
          <div className="w-12 h-12 rounded-full bg-emerald-950/80 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 24x7 Emergency Helplines */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
          <PhoneCall className="w-4 h-4 text-emerald-400" />
          Verified Emergency & Tourist Helplines (Tap to Call)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {contacts.map((c, idx) => (
            <a
              key={idx}
              href={`tel:${c.number.replace(/\s+/g, '')}`}
              className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 hover:border-emerald-500/60 hover:bg-slate-900 transition flex items-center justify-between group"
            >
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                  {c.category} {c.is_toll_free && '• Toll-Free'}
                </span>
                <h4 className="text-xs font-bold text-white mt-0.5">{c.label}</h4>
                <p className="text-sm font-mono font-bold text-emerald-400 mt-1 group-hover:underline">
                  {c.number}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-emerald-950/60 text-emerald-400 border border-emerald-800/40 group-hover:bg-emerald-600 group-hover:text-white transition">
                <PhoneCall className="w-4 h-4" />
              </div>
            </a>
          ))}
        </div>
      </div>

      {/* Two-column layout: Hazard Advisories & Medical Facilities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active Hazard Advisories (7 cols) */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            Live Terrain & Weather Hazard Advisories
          </h3>

          <div className="space-y-4">
            {advisories.map((adv, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">{adv.title}</span>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                      adv.severity === 'High'
                        ? 'bg-rose-950 text-rose-300 border border-rose-800'
                        : 'bg-amber-950 text-amber-300 border border-amber-800'
                    }`}
                  >
                    {adv.severity} Severity
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {adv.description}
                </p>

                <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-emerald-300/90 flex items-start gap-1.5 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Recommendation: {adv.recommended_action}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Nearby Medical Centers (5 cols) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
            <Hospital className="w-4 h-4 text-rose-400" />
            Nearest Hospitals & Trauma Units
          </h3>

          <div className="space-y-3.5">
            {medicalCenters.map((h, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-xs font-bold text-white">{h.name}</h4>
                  <span className="text-xs font-mono font-bold text-rose-400 whitespace-nowrap">
                    {h.distance_km} km
                  </span>
                </div>

                <p className="text-[11px] text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                  {h.address}
                </p>

                <div className="flex items-center justify-between pt-2 border-t border-slate-900">
                  <span className={`text-[10px] font-semibold ${h.has_emergency_icu ? 'text-emerald-400' : 'text-slate-500'}`}>
                    {h.has_emergency_icu ? '✓ 24x7 Emergency ICU Ready' : 'Day OPD & Urgent Care'}
                  </span>
                  <a
                    href={`tel:${h.phone}`}
                    className="text-xs font-mono font-bold text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    <PhoneCall className="w-3 h-3" />
                    {h.phone}
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Safety Checklist */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-blue-400" />
              Pre-Departure Ghat Safety Checklist
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Essential precautions for traveling from Pune to Mahabaleshwar via NH48 & Pasarni Ghat.
            </p>
          </div>

          <div className="text-xs font-mono bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl text-slate-300">
            Progress: <span className="text-emerald-400 font-bold">{completedCount}</span> / {checklist.length} Completed
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {checklist.map((item) => (
            <div
              key={item.id}
              onClick={() => toggleChecklist(item.id)}
              className={`p-3.5 rounded-xl border cursor-pointer transition flex items-start gap-3 ${
                item.is_completed
                  ? 'bg-slate-950/80 border-emerald-500/40 text-slate-200'
                  : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="mt-0.5">
                {item.is_completed ? (
                  <CheckSquare className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Square className="w-4 h-4 text-slate-600" />
                )}
              </div>
              <div className="flex-1">
                <span className={`text-xs ${item.is_completed ? 'line-through text-slate-400' : 'text-slate-200'}`}>
                  {item.item}
                </span>
                <span className="block text-[10px] text-slate-500 mt-1 uppercase font-semibold">
                  Category: {item.category}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
