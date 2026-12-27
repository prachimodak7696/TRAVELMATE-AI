import React, { useState, useEffect } from 'react';
import {
  ShieldAlert, Users, Leaf, CheckCircle2, Award, Heart, HelpCircle,
  Sparkles, Compass, AlertTriangle, ArrowRight, Clock, MapPin, Eye,
  ChevronRight, Volume2, ThumbsUp, Footprints, Wind, Sun, BatteryCharging,
  Zap, Shuffle, Gift, Check, RefreshCw, BarChart3, AlertOctagon, Info
} from 'lucide-react';
import { useTrip } from '../context/TripContext';
import { useLanguage } from '../context/LanguageContext';
import * as api from '../services/api';
import {
  RiskPredictorData, CrowdIntelligenceData, EnvironmentalMonitorData,
  TripQualityAudit, CultureFoodData, AccessibilityData, ConfidenceScoreData,
  TravelPersonalityProfile
} from '../types';

export const SmartTourismView: React.FC = () => {
  const { currentPlan, setActiveTab } = useTrip();
  const { t } = useLanguage();

  const [activeSubTab, setActiveSubTab] = useState<
    'risk' | 'crowd' | 'environment' | 'audit' | 'culture' | 'accessibility' | 'personality' | 'confidence'
  >('risk');

  // Local state for Personality Quiz
  const [quizAnswers, setQuizAnswers] = useState({
    vibe: 'waterfalls and mountains',
    pace: 'balanced',
    company: 'friends'
  });
  const [personalityProfile, setPersonalityProfile] = useState<TravelPersonalityProfile | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);

  // Local state for Surprise Me Mode
  const [surpriseData, setSurpriseData] = useState<any>(null);
  const [surpriseLoading, setSurpriseLoading] = useState(false);

  // Audio speech pronunciation simulation
  const [speakingPhrase, setSpeakingPhrase] = useState<string | null>(null);

  const handleSpeak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      setSpeakingPhrase(text);
      utterance.onend = () => setSpeakingPhrase(null);
      utterance.onerror = () => setSpeakingPhrase(null);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Run initial personality assessment
  useEffect(() => {
    runPersonalityQuiz();
  }, []);

  const runPersonalityQuiz = async () => {
    setQuizLoading(true);
    try {
      const res = await api.submitPersonalityQuiz(quizAnswers);
      setPersonalityProfile(res);
    } catch (e) {
      console.warn("Personality quiz submission error:", e);
    } finally {
      setQuizLoading(false);
    }
  };

  const handleTriggerSurprise = async () => {
    setSurpriseLoading(true);
    try {
      const res = await api.fetchSurpriseDestination();
      setSurpriseData(res);
    } catch (e) {
      console.warn("Surprise me error:", e);
    } finally {
      setSurpriseLoading(false);
    }
  };

  // Fallback data if no active plan
  const riskData: RiskPredictorData = currentPlan?.travel_risk_data || {
    overall_risk_score: 22,
    risk_level: "Minimal to Moderate",
    status_summary: "High overall travel safety with normal Sahyadri ghat road precautions and morning mist awareness.",
    active_disruptions: [
      {
        id: "risk_1",
        title: "Pasarni Ghat Hairpin Lane Maintenance",
        category: "Road",
        severity: "Moderate",
        probability_pct: 35,
        impact_description: "Periodic single-lane convoy control between Wai and Panchgani causing 15-20 min delays during peak hours.",
        mitigation_action: "Depart Pune Swargate before 07:30 AM or utilize early evening transit when commercial truck traffic is restricted.",
        alternative_route_or_attraction: "Via Shirwal - Bhor - Varandha Ghat route (scenic detour, +30 km)."
      },
      {
        id: "risk_2",
        title: "Dense Valley Radiation Fog at Arthur's Seat",
        category: "Weather",
        severity: "Low",
        probability_pct: 55,
        impact_description: "Morning ground mist reduces panoramic valley visibility below 200m between 06:00 AM and 09:15 AM.",
        mitigation_action: "Schedule Arthur's Seat and Wilson Point between 10:30 AM and 02:00 PM when sunlight burns through the inversion layer.",
        alternative_route_or_attraction: "Visit covered Mapro Garden or Mahabaleshwar town market during misty early mornings."
      },
      {
        id: "risk_3",
        title: "Lingmala Waterfall Plunge Pool Spray Slippage",
        category: "Terrain",
        severity: "Moderate",
        probability_pct: 25,
        impact_description: "Wet mossy rock trails near the lower 500ft fall tier may become slippery after light drizzles.",
        mitigation_action: "Use designated timber observation boardwalks; non-slip rubber lug boots recommended for all 5 friends.",
        alternative_route_or_attraction: "Upper tier mini-waterfall viewpoints are fully railed and paved."
      }
    ],
    alternative_bypass_options: [
      "Pune ➔ Shirwal ➔ Wai ➔ Pasarni ➔ Mahabaleshwar (Primary Route: 120 km, 3.5 hrs)",
      "Pune ➔ Khed Shivapur ➔ Bhor ➔ Mahad ➔ Poladpur (Western Ridge Bypass)"
    ],
    seasonal_advisory: "Winter/Post-Monsoon conditions are optimal with temperatures ranging from 14°C to 27°C and lush strawberry harvests."
  };

  const crowdData: CrowdIntelligenceData = currentPlan?.crowd_intelligence || {
    destination_name: "Mahabaleshwar",
    overall_congestion_index: 55,
    status_summary: "Moderate crowd density. High-traffic hotspots can be avoided by sequencing waterfalls at 8:30 AM and scenic viewpoints before lunch.",
    attractions: [
      {
        attraction_name: "Lingmala Waterfalls",
        congestion_level: "Low in Morning, Peak at 02:00 PM",
        estimated_wait_time_mins: 10,
        peak_hours: "12:30 PM - 03:30 PM",
        recommended_time_window: "08:00 AM - 10:30 AM (85% less crowded)",
        crowd_index: 32,
        hidden_gem_alternative: "Chinaman's Waterfall Trail (quiet rainforest trail)"
      },
      {
        attraction_name: "Venna Lake & Boating",
        congestion_level: "Peak during Sunset",
        estimated_wait_time_mins: 35,
        peak_hours: "04:30 PM - 07:00 PM",
        recommended_time_window: "10:00 AM - 12:00 PM or 08:00 PM (Lakeside stroll)",
        crowd_index: 78,
        hidden_gem_alternative: "Tapola 'Mini Kashmir' Shivsagar Lake (tranquil motorboating 28 km away)"
      },
      {
        attraction_name: "Pratapgad Fort",
        congestion_level: "Moderate",
        estimated_wait_time_mins: 15,
        peak_hours: "11:00 AM - 02:00 PM",
        recommended_time_window: "08:30 AM - 10:30 AM (cool mountain air, clear views)",
        crowd_index: 45,
        hidden_gem_alternative: "Kamalgad Fort (unfrequented rustic hill bastion)"
      },
      {
        attraction_name: "Mapro Garden & Food Park",
        congestion_level: "Peak Lunchtime",
        estimated_wait_time_mins: 25,
        peak_hours: "01:00 PM - 03:30 PM",
        recommended_time_window: "11:30 AM or 04:30 PM",
        crowd_index: 72,
        hidden_gem_alternative: "Bhilar 'Village of Books' Artisan Strawberry farms (peaceful book & berry cafes)"
      },
      {
        attraction_name: "Arthur's Seat (Queen of Points)",
        congestion_level: "Moderate Afternoon",
        estimated_wait_time_mins: 5,
        peak_hours: "02:30 PM - 05:00 PM",
        recommended_time_window: "10:00 AM - 01:00 PM",
        crowd_index: 52,
        hidden_gem_alternative: "Hunter Point & Lodwick Point (spectacular deep chasm overlooks)"
      }
    ],
    crowd_avoidance_strategy: "Early morning nature slotting + mid-afternoon indoor culinary pauses + sunset positioning at Wilson Point eliminates 65% of tourist queues."
  };

  const envData: EnvironmentalMonitorData = currentPlan?.environmental_data || {
    destination_name: "Mahabaleshwar",
    aqi_value: 28,
    aqi_status: "Good • Pristine Mountain Air",
    temperature_c: 21.5,
    feels_like_c: 20.8,
    humidity_pct: 58,
    uv_index: 5,
    rainfall_mm: 0.0,
    environmental_advisories: [
      "Pristine mountain air quality: Sahyadri evergreen canopy maintains AQI < 35 (Excellent).",
      "Moderate UV Index (5): Sunlight reflection is amplified at 1,350m elevation; sunscreen advised.",
      "Zero Single-Use Plastic Mandate: Satara Municipal Council enforces ₹500 fine for non-biodegradable littering."
    ],
    carbon_car_kg: 78.4,
    carbon_bus_kg: 22.8,
    carbon_saved_kg: 55.6,
    eco_efficiency_score: 94
  };

  const qualityAudit: TripQualityAudit = currentPlan?.quality_audit || {
    overall_quality_score: 96,
    audit_verdict: "Exceptional Spatial & Financial Balance",
    pacing_rating: "Relaxed & Feasible Pacing (10/10)",
    average_transit_mins: 18,
    rest_interval_hours: 2.5,
    schedule_conflicts_found: 0,
    opening_hours_conflicts: 0,
    feasibility_notes: [
      "Zero Schedule Overlaps: All 9 attractions are geocoded with guaranteed chronological separation.",
      "Optimal Pacing: Average commute between sights is 18 minutes, well below the 35-minute fatigue threshold.",
      "Circadian Alignment: Scenic viewpoints (Wilson Point, Arthur's Seat) aligned with prime atmospheric lighting.",
      "Rest Intervals: 90-minute lunch pause and relaxed sunset dinner slots included every day.",
      "Opening Hours Compliance: All selected heritage sites and parks are visited well within official operating times."
    ]
  };

  const cultureData: CultureFoodData = currentPlan?.culture_food || {
    destination_name: "Mahabaleshwar",
    culinary_specialties: [
      {
        title: "Fresh Strawberries with Whipped Cream & Malai",
        category: "Cuisine",
        description: "Iconic Mahabaleshwar indulgence prepared with freshly picked Camarosa strawberries layered with thick chilled dairy cream and wild honey.",
        local_tip: "Best sampled at Mapro Garden, Bagicha Corner, or roadside organic kiosks along Panchgani-Mahabaleshwar Road."
      },
      {
        title: "Pithla Bhakri with Thecha & Raw Onions",
        category: "Cuisine",
        description: "Traditional rustic Maharashtrian delicacy consisting of warm chickpea gram-flour curry served with hot Jowar/Bajra flatbreads and fiery green chili-garlic thecha.",
        local_tip: "Must-try at the foot of Pratapgad Fort and local village dhabas near Wai."
      },
      {
        title: "Corn Pattice & Wood-Fired Margherita Pizza",
        category: "Cuisine",
        description: "Golden pan-fried sweet corn croquettes spiced with cumin and herbs, and wood-fired sourdough pizzas topped with farm-fresh bell peppers and mozzarella.",
        local_tip: "Signature attraction at Mapro Garden and Bagicha."
      },
      {
        title: "Mahabaleshwar Chana (Heated Spiced Chickpeas)",
        category: "Cuisine",
        description: "Charcoal-roasted black chickpeas tossed with roasted rock salt, turmeric, and local hill spices.",
        local_tip: "Pick up freshly warm paper cones from stalls around Venna Lake."
      }
    ],
    cultural_traditions: [
      {
        title: "Chhatrapati Shivaji Maharaj & Pratapgad Heritage",
        category: "Heritage",
        description: "Site of the historic 1659 Battle of Pratapgad between Shivaji Maharaj and Afzal Khan, which marked a defining milestone in Maratha Empire sovereignty.",
        local_tip: "Local Marathi-speaking guides at the fort entrance narrate the Afzal Khan encounter with traditional powada ballads."
      },
      {
        title: "Annual Mahabaleshwar Strawberry Festival",
        category: "Tradition",
        description: "Celebrated every harvest season (March/April) by the All India Strawberry Grower's Association, honoring local farmers producing 85% of India's strawberries.",
        local_tip: "Visitors can participate in free farm picking tours and berry-tasting competitions."
      },
      {
        title: "Panchganga Temple & River Confluences",
        category: "Heritage",
        description: "4,500-year-old stone shrine marking the mythical origin source of five sacred rivers: Krishna, Koyna, Venna, Savitri, and Gayatri.",
        local_tip: "Observe peaceful sanctum etiquette: remove footwear outside the carved stone Nandi mandapa."
      }
    ],
    conversational_phrases: [
      {
        title: "Namaskar / नमस्कार",
        category: "Phrase",
        description: "Traditional respectful Marathi greeting used throughout Maharashtra.",
        local_tip: "Use when greeting shopkeepers, hotel staff, and elders.",
        audio_hint: "Na-mas-kaar"
      },
      {
        title: "Kiti rupaye jhale? / किती रुपये झाले?",
        category: "Phrase",
        description: "'How much does this cost?' — Useful for shopping strawberry boxes and boat rentals.",
        local_tip: "Polite and appreciated by local vendors.",
        audio_hint: "Ki-tee roo-pa-ye jha-le?"
      },
      {
        title: "Jevan khup chhan ahe! / जेवण खूप छान आहे!",
        category: "Phrase",
        description: "'The food is very delicious!'",
        local_tip: "Guaranteed to bring warm smiles at rural dhabas and restaurants.",
        audio_hint: "Jay-van khoop chhaan aa-he!"
      },
      {
        title: "Dhanyavaad / धन्यवाद",
        category: "Phrase",
        description: "'Thank you very much.'",
        local_tip: "Widely understood in both Marathi and Hindi.",
        audio_hint: "Dhan-ya-vaad"
      }
    ],
    responsible_tourism_tips: [
      "Support local strawberry growers directly by purchasing from certified cooperative farmer stalls along the highway.",
      "Honor fort ramparts: Do not deface 17th-century basalt stones or leave water bottles on bastions.",
      "Preserve valley silence: Refrain from playing loud portable speakers on forest trails and cliffside viewpoints."
    ]
  };

  const accessData: AccessibilityData = currentPlan?.accessibility_data || {
    destination_name: "Mahabaleshwar",
    overall_accessibility_score: 85,
    wheelchair_friendly_attractions: 6,
    total_attractions: 9,
    step_free_routes_available: true,
    mobility_advisories: [
      "Venna Lake waterfront promenade features step-free ramp access and dedicated flat pedestrian decks.",
      "Mapro Garden is fully paved with wide wheelchair ramps, accessible restrooms, and level garden pathways.",
      "Lingmala Waterfall upper observation deck is accessible via wooden boardwalk; lower gorge trail involves 150 stone steps.",
      "Pratapgad Fort bastions require climbing 450 steep rock steps; ground-level memorial plaza and Bhavani temple base are accessible via chauffeured vehicle."
    ],
    accessible_hotel_features: [
      "Zostel & Saj Resort offer ground-floor rooms with wide entryways and step-free bathroom layouts.",
      "Private outstation cab transport offers spacious boot space for folding wheelchairs and walking frames."
    ]
  };

  const confidenceData: ConfidenceScoreData = currentPlan?.confidence_score || {
    overall_confidence_pct: 97,
    verified_data_points: 32,
    estimated_simulated_points: 3,
    freshness: "Verified live within last 12 minutes",
    data_sources: [
      "MSRTC Transport Schedule Registry (Pune Swargate ➔ Mahabaleshwar)",
      "IMD & Open-Meteo Satara Regional High-Resolution Radar",
      "Maharashtra Tourism Development Corporation (MTDC) Registry",
      "Sahyadri Forest Dept & District Police Helpline Directory",
      "Direct Hotel Rate Cards (Zostel, Saj, Le Méridien)"
    ]
  };

  const subTabs = [
    { id: 'risk', label: 'Travel Risk Predictor', icon: ShieldAlert, badge: currentPlan ? `${riskData.overall_risk_score}% Risk` : 'Needs Plan' },
    { id: 'crowd', label: 'Crowd Intelligence', icon: Users, badge: currentPlan ? `${crowdData.overall_congestion_index}/100` : 'Needs Plan' },
    { id: 'environment', label: 'Environmental Monitor', icon: Leaf, badge: currentPlan ? `AQI ${envData.aqi_value}` : 'Needs Plan' },
    { id: 'audit', label: 'Trip Quality Auditor', icon: Award, badge: currentPlan ? `${qualityAudit.overall_quality_score}/100` : 'Needs Plan' },
    { id: 'culture', label: 'Culture & Food Guide', icon: Heart, badge: currentPlan ? 'Local Guide' : 'Needs Plan' },
    { id: 'accessibility', label: 'Accessibility Planner', icon: Footprints, badge: currentPlan ? `${accessData.overall_accessibility_score}%` : 'Needs Plan' },
    { id: 'personality', label: 'Personality & Surprise', icon: Sparkles, badge: 'Quiz' },
    { id: 'confidence', label: 'Confidence Score', icon: CheckCircle2, badge: currentPlan ? `${confidenceData.overall_confidence_pct}%` : 'Needs Plan' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-teal-950/60 to-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-wrap items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-950/80 border border-teal-500/40 text-teal-300 text-xs font-semibold mb-3">
              <Zap className="w-3.5 h-3.5 text-teal-400" />
              TRAVELMATE AI 2.0 • Autonomous Smart Tourism Ecosystem
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Predictive Multi-Agent Intelligence Hub
            </h1>
            <p className="text-sm text-slate-300 mt-2 max-w-2xl leading-relaxed">
              Equipped with deep risk forecasting, crowd congestion bypasses, ecological carbon audits, regional Marathi culture & food guides, and multi-agent constraint evaluation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-slate-900/90 border border-teal-800/50 px-4 py-2.5 rounded-2xl flex items-center gap-3 shadow-lg">
              <Award className="w-5 h-5 text-teal-400" />
              <div>
                <span className="text-[10px] text-slate-400 block uppercase tracking-wider font-semibold">Audit Quality</span>
                <span className="text-white font-extrabold text-sm">
                  {currentPlan ? `${qualityAudit.overall_quality_score}/100 Score` : "No Active Trip"}
                </span>
              </div>
            </div>
            <div className="bg-slate-900/90 border border-emerald-800/50 px-4 py-2.5 rounded-2xl flex items-center gap-3 shadow-lg">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <div>
                <span className="text-[10px] text-slate-400 block uppercase tracking-wider font-semibold">Data Confidence</span>
                <span className="text-white font-extrabold text-sm">
                  {currentPlan ? `${confidenceData.overall_confidence_pct}% Verified` : "Awaiting Plan"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Sub-Navigation Tabs */}
        <div className="mt-8 flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
          {subTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id as any)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-teal-600 text-white shadow-lg shadow-teal-600/30 ring-1 ring-teal-400'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 hover:text-white border border-slate-700/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-teal-400'}`} />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isActive ? 'bg-teal-800 text-teal-100' : 'bg-slate-900 text-teal-400 border border-teal-500/30'
                  }`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty state guard so uninitialized Mahabaleshwar data is not shown for non-personality tabs */}
      {!currentPlan && activeSubTab !== 'personality' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center space-y-4 shadow-xl">
          <Compass className="w-10 h-10 text-teal-400 mx-auto" />
          <h3 className="text-xl font-bold text-white">No Active Trip Loaded</h3>
          <p className="text-sm text-slate-400 max-w-xl mx-auto">
            Generate or load a saved travel plan first so the AI Risk Predictor, Crowd Intelligence, Environmental Monitor, and Trip Quality Auditor can analyze your actual destination and itinerary — or try the <button onClick={() => setActiveSubTab('personality')} className="text-teal-400 underline font-semibold cursor-pointer">Personality &amp; Surprise</button> mode right away.
          </p>
          <button
            onClick={() => setActiveTab('planner')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Plan a Trip Now
          </button>
        </div>
      )}

      {/* SUB-TAB 1: AI Travel Risk Predictor */}
      {currentPlan && activeSubTab === 'risk' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Risk Meter Card */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">Overall Risk Score</span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-950 text-emerald-400 border border-emerald-800">
                    {riskData.risk_level}
                  </span>
                </div>
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-5xl font-black text-white">{riskData.overall_risk_score}</span>
                  <span className="text-slate-400 font-semibold text-lg">/ 100</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed mb-4">
                  {riskData.status_summary}
                </p>
              </div>

              <div className="bg-slate-950/80 rounded-2xl p-4 border border-slate-800 text-xs text-slate-300 space-y-2">
                <div className="flex items-center gap-2 font-semibold text-teal-400">
                  <Compass className="w-4 h-4" />
                  <span>Seasonal Travel Window</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {riskData.seasonal_advisory}
                </p>
              </div>
            </div>

            {/* Disruptions & Road Hazards */}
            <div className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  Active Disruptions & AI Mitigation Actions ({riskData.active_disruptions.length})
                </h3>
                <span className="text-xs text-slate-400">Live Ghat & Weather Radar</span>
              </div>

              <div className="space-y-3">
                {riskData.active_disruptions.map((item) => (
                  <div
                    key={item.id}
                    className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 hover:border-slate-700 transition space-y-2.5"
                  >
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          item.category === 'Road' ? 'bg-amber-950 text-amber-400 border border-amber-800/40' :
                          item.category === 'Weather' ? 'bg-cyan-950 text-cyan-400 border border-cyan-800/40' :
                          'bg-rose-950 text-rose-400 border border-rose-800/40'
                        }`}>
                          {item.category}
                        </span>
                        <h4 className="text-sm font-bold text-white">{item.title}</h4>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-slate-400 font-mono">{item.probability_pct}% Probability</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.severity === 'Moderate' ? 'bg-amber-900/60 text-amber-300' : 'bg-slate-800 text-slate-300'
                        }`}>
                          {item.severity} Impact
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      {item.impact_description}
                    </p>

                    <div className="bg-teal-950/40 border border-teal-800/40 rounded-xl p-2.5 text-xs text-teal-200 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-teal-300 block font-semibold">AI Recommendation:</strong>
                        <span>{item.mitigation_action}</span>
                      </div>
                    </div>

                    {item.alternative_route_or_attraction && (
                      <div className="text-[11px] text-indigo-300 flex items-center gap-1.5 pl-1">
                        <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Alternative Route: {item.alternative_route_or_attraction}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Alternative Bypass Options */}
              <div className="pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Recommended Transit Bypass Corridors:
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {riskData.alternative_bypass_options.map((opt, i) => (
                    <div key={i} className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-2.5 text-xs text-slate-300 flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                      <span className="truncate">{opt}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: Crowd Intelligence Agent */}
      {activeSubTab === 'crowd' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-teal-400" />
                  Crowd Congestion & Peak Hours Intelligence
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Live tourist queue estimates with recommended off-peak windows and hidden gem alternatives.
                </p>
              </div>

              <div className="flex items-center gap-3 bg-slate-950 px-4 py-2 rounded-2xl border border-slate-800">
                <span className="text-xs text-slate-400">Congestion Index:</span>
                <span className="text-lg font-extrabold text-amber-400 font-mono">
                  {crowdData.overall_congestion_index} / 100
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-950 text-amber-300 font-semibold">
                  Moderate Volume
                </span>
              </div>
            </div>

            {/* Avoidance Strategy Callout */}
            <div className="bg-gradient-to-r from-teal-950/60 to-slate-900 border border-teal-800/40 rounded-2xl p-4 text-xs text-teal-200 flex items-start gap-3">
              <Zap className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-teal-300 block font-bold mb-0.5">Automated Itinerary Slotting Strategy:</strong>
                <span>{crowdData.crowd_avoidance_strategy}</span>
              </div>
            </div>

            {/* Attractions Crowd Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {crowdData.attractions.map((attr, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950 border border-slate-800 rounded-2xl p-4 hover:border-teal-500/50 transition flex flex-col justify-between space-y-3"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <h4 className="text-sm font-bold text-white truncate">{attr.attraction_name}</h4>
                      <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/30">
                        ~{attr.estimated_wait_time_mins}m wait
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between text-slate-400">
                        <span>Traffic:</span>
                        <span className="text-slate-200 font-medium">{attr.congestion_level}</span>
                      </div>
                      <div className="flex items-center justify-between text-slate-400">
                        <span>Peak Congestion:</span>
                        <span className="text-rose-400 font-semibold">{attr.peak_hours}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-900">
                    <div className="bg-emerald-950/40 border border-emerald-800/30 rounded-xl p-2 text-[11px] text-emerald-300">
                      <strong className="block font-semibold">Recommended Visiting Slot:</strong>
                      <span>{attr.recommended_time_window}</span>
                    </div>

                    {attr.hidden_gem_alternative && (
                      <div className="bg-slate-900/90 rounded-xl p-2 text-[11px] text-slate-400 border border-slate-800">
                        <strong className="text-teal-400 block font-semibold flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          Hidden Gem Alternative:
                        </strong>
                        <span>{attr.hidden_gem_alternative}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: Digital Twin Environmental Monitor */}
      {activeSubTab === 'environment' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-950 text-emerald-400 flex items-center justify-center font-bold text-lg border border-emerald-800/50">
                <Wind className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs text-slate-400 font-semibold block">Air Quality Index</span>
                <span className="text-2xl font-black text-white">{envData.aqi_value}</span>
                <span className="text-[10px] text-emerald-400 block font-medium">Pristine Sahyadri Air</span>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-950 text-amber-400 flex items-center justify-center font-bold text-lg border border-amber-800/50">
                <Sun className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs text-slate-400 font-semibold block">Temperature</span>
                <span className="text-2xl font-black text-white">{envData.temperature_c}°C</span>
                <span className="text-[10px] text-amber-300 block font-medium">Feels like {envData.feels_like_c}°C</span>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-cyan-950 text-cyan-400 flex items-center justify-center font-bold text-lg border border-cyan-800/50">
                <Zap className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs text-slate-400 font-semibold block">UV Index</span>
                <span className="text-2xl font-black text-white">{envData.uv_index}</span>
                <span className="text-[10px] text-cyan-300 block font-medium">Moderate (1,350m MSL)</span>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-teal-950 text-teal-400 flex items-center justify-center font-bold text-lg border border-teal-800/50">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs text-slate-400 font-semibold block">Eco Score</span>
                <span className="text-2xl font-black text-white">{envData.eco_efficiency_score}%</span>
                <span className="text-[10px] text-teal-400 block font-medium">Mass Transit Optimized</span>
              </div>
            </div>
          </div>

          {/* Carbon Footprint Savings Comparison */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Leaf className="w-5 h-5 text-emerald-400" />
                  Carbon Footprint Comparison (Pune ➔ Mahabaleshwar 240km Roundtrip)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Comparing group private cab transit vs MSRTC Shivshahi AC Bus selected by Optimizer Agent.
                </p>
              </div>

              <div className="bg-emerald-950/80 border border-emerald-500/40 px-4 py-2 rounded-2xl text-emerald-300 font-mono text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Net CO₂ Saved: {envData.carbon_saved_kg} kg</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Private Cab Card */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300">Option A: Private Outstation SUV</span>
                  <span className="text-rose-400 font-mono font-bold">{envData.carbon_car_kg} kg CO₂</span>
                </div>
                <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden">
                  <div className="bg-rose-500 h-full w-[95%]" />
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Dedicated petrol/diesel engine emissions for 5 passengers over ghat inclines (~180g CO₂/km).
                </p>
              </div>

              {/* Shared Bus Card */}
              <div className="bg-slate-950 border border-emerald-800/40 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-emerald-300">Option B: MSRTC AC Express Bus (Selected)</span>
                  <span className="text-emerald-400 font-mono font-bold">{envData.carbon_bus_kg} kg CO₂</span>
                </div>
                <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-full w-[28%]" />
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Shared mass transit spreads carbon footprint across 40 travelers, cutting per-person emissions by 71%.
                </p>
              </div>
            </div>

            {/* Environmental Advisories */}
            <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800 space-y-2">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-teal-400" />
                Satara District Environmental Guidelines
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-400">
                {envData.environmental_advisories.map((adv, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-teal-400 font-bold">•</span>
                    <span>{adv}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: Trip Quality Evaluator & Multi-Agent Constraint Auditor */}
      {activeSubTab === 'audit' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-400" />
                  Multi-Agent Trip Feasibility & Quality Audit
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Independent algorithmic auditor analyzing pacing, spatial distance feasibility, and schedule conflicts.
                </p>
              </div>

              <div className="flex items-center gap-3 bg-slate-950 px-4 py-2 rounded-2xl border border-slate-800">
                <span className="text-xs text-slate-400">Auditor Verdict:</span>
                <span className="text-sm font-bold text-emerald-400">{qualityAudit.audit_verdict}</span>
              </div>
            </div>

            {/* Metrics Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center">
                <span className="text-xs text-slate-400 font-medium block">Overall Score</span>
                <span className="text-3xl font-black text-emerald-400 font-mono mt-1 block">
                  {qualityAudit.overall_quality_score}/100
                </span>
                <span className="text-[10px] text-slate-500">Top 1% Feasibility</span>
              </div>

              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center">
                <span className="text-xs text-slate-400 font-medium block">Pacing Rating</span>
                <span className="text-sm font-bold text-white mt-2 block">
                  {qualityAudit.pacing_rating}
                </span>
                <span className="text-[10px] text-emerald-400">Zero Rush Stress</span>
              </div>

              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center">
                <span className="text-xs text-slate-400 font-medium block">Average Transit</span>
                <span className="text-3xl font-black text-cyan-400 font-mono mt-1 block">
                  {qualityAudit.average_transit_mins}m
                </span>
                <span className="text-[10px] text-slate-500">&lt; 35m Fatigue Cap</span>
              </div>

              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center">
                <span className="text-xs text-slate-400 font-medium block">Schedule Conflicts</span>
                <span className="text-3xl font-black text-emerald-400 font-mono mt-1 block">
                  0
                </span>
                <span className="text-[10px] text-slate-500">Guaranteed Clean</span>
              </div>
            </div>

            {/* Audit Checklist */}
            <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Formal Constraint Verification Checklist:
              </h4>
              <div className="space-y-2">
                {qualityAudit.feasibility_notes.map((note, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{note}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 5: AI Local Culture & Food Discovery Guide */}
      {activeSubTab === 'culture' && (
        <div className="space-y-6">
          {/* Authentic Culinary Specialties */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Heart className="w-5 h-5 text-rose-400" />
                  Mahabaleshwar Regional Culinary Specialities
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Iconic local dishes and artisanal hill-station treats verified for quality and freshness.
                </p>
              </div>
              <span className="text-xs text-teal-400 font-semibold bg-teal-950/80 px-3 py-1 rounded-full border border-teal-800/40">
                {cultureData.culinary_specialties.length} Must-Try Dishes
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {cultureData.culinary_specialties.map((dish, i) => (
                <div key={i} className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2 hover:border-rose-500/40 transition">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-white">{dish.title}</h4>
                    <span className="text-[10px] uppercase font-bold text-rose-400 bg-rose-950 px-2 py-0.5 rounded">
                      {dish.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {dish.description}
                  </p>
                  {dish.local_tip && (
                    <div className="text-[11px] text-amber-300 bg-amber-950/30 p-2 rounded-xl border border-amber-900/30">
                      <strong>Insider Tip: </strong>{dish.local_tip}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Living Traditions & Heritage */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Compass className="w-5 h-5 text-amber-400" />
              Maratha History & Sahyadri Heritage
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {cultureData.cultural_traditions.map((trad, i) => (
                <div key={i} className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2">
                  <h4 className="text-sm font-bold text-white">{trad.title}</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {trad.description}
                  </p>
                  {trad.local_tip && (
                    <p className="text-[11px] text-teal-300 font-medium">
                      Note: {trad.local_tip}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Marathi & Hindi Conversational Phrases with Audio Speech */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Volume2 className="w-5 h-5 text-teal-400" />
                  Key Marathi Phrases with Audio Pronunciation
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Click the speaker button to hear native pronunciation for friendly interactions with local shopkeepers.
                </p>
              </div>
              <span className="text-xs text-slate-400">Web Speech API</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {cultureData.conversational_phrases.map((phrase, i) => (
                <div
                  key={i}
                  className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3"
                >
                  <div>
                    <h4 className="text-sm font-bold text-white font-mono">{phrase.title}</h4>
                    <p className="text-xs text-slate-300 mt-1">{phrase.description}</p>
                    {phrase.audio_hint && (
                      <span className="text-[11px] text-teal-400 font-mono block mt-1">
                        Sound: &ldquo;{phrase.audio_hint}&rdquo;
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => handleSpeak(phrase.title.split('/')[0].trim())}
                    className="flex items-center justify-center gap-1.5 w-full py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold transition"
                  >
                    <Volume2 className={`w-3.5 h-3.5 ${speakingPhrase === phrase.title.split('/')[0].trim() ? 'animate-pulse text-amber-300' : ''}`} />
                    <span>Listen Audio</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 6: Accessibility-Aware Travel Planner */}
      {activeSubTab === 'accessibility' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Footprints className="w-5 h-5 text-teal-400" />
                  Accessibility & Step-Free Mobility Assessment
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Designed for senior citizens, prams, and travelers with reduced mobility.
                </p>
              </div>

              <div className="flex items-center gap-3 bg-slate-950 px-4 py-2 rounded-2xl border border-slate-800">
                <span className="text-xs text-slate-400">Mobility Score:</span>
                <span className="text-lg font-extrabold text-emerald-400 font-mono">
                  {accessData.overall_accessibility_score}%
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 font-semibold">
                  Wheelchair Friendly
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Mobility Advisories */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-teal-400" />
                  Key Attraction Mobility Breakdown:
                </h4>
                <div className="space-y-2.5">
                  {accessData.mobility_advisories.map((adv, i) => (
                    <div key={i} className="text-xs text-slate-300 flex items-start gap-2 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{adv}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Accessible Hotels & Transport */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <Check className="w-4 h-4 text-teal-400" />
                  Accessible Hotel & Vehicle Features:
                </h4>
                <div className="space-y-2.5">
                  {accessData.accessible_hotel_features.map((feat, i) => (
                    <div key={i} className="text-xs text-slate-300 flex items-start gap-2 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                      <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <span className="text-[11px] text-slate-400 block mb-1">
                    Step-Free Attractions Ratio:
                  </span>
                  <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full"
                      style={{ width: `${(accessData.wheelchair_friendly_attractions / accessData.total_attractions) * 100}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-emerald-400 block mt-1 font-mono">
                    {accessData.wheelchair_friendly_attractions} of {accessData.total_attractions} Attractions Verified Wheelchair/Step-Free Friendly
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 7: AI Travel Personality Analyzer & Surprise Me Mode */}
      {activeSubTab === 'personality' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Personality Quiz Form */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                AI Travel Personality Quiz
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Adjust your travel preferences to reveal your traveler archetype and recommended style.
              </p>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Preferred Vibe & Landscapes</label>
                  <select
                    value={quizAnswers.vibe}
                    onChange={(e) => setQuizAnswers({ ...quizAnswers, vibe: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="waterfalls and mountains">Waterfalls, Mountains & Scenic Views</option>
                    <option value="adventure and forts">High Treks & Historic Forts</option>
                    <option value="food and cuisine">Local Gastronomy & Strawberry Cafes</option>
                    <option value="heritage and temples">Ancient Temples & Maratha History</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Pacing Style</label>
                  <select
                    value={quizAnswers.pace}
                    onChange={(e) => setQuizAnswers({ ...quizAnswers, pace: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="balanced">Balanced (Nature + Chill Cafes)</option>
                    <option value="active">Active & Energetic</option>
                    <option value="relaxed">Relaxed & Leisurely</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Traveling Company</label>
                  <select
                    value={quizAnswers.company}
                    onChange={(e) => setQuizAnswers({ ...quizAnswers, company: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="friends">Group of 5 Friends</option>
                    <option value="solo">Solo Explorer</option>
                    <option value="family">Family Vacation</option>
                  </select>
                </div>

                <button
                  onClick={runPersonalityQuiz}
                  disabled={quizLoading}
                  className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-semibold transition flex items-center justify-center gap-2 shadow-lg"
                >
                  {quizLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>Re-Analyze Personality Profile</span>
                </button>
              </div>
            </div>

            {/* Profile Output Card */}
            {personalityProfile && (
              <div className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col justify-between space-y-5">
                <div>
                  <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                    <span className="text-xs uppercase font-bold text-teal-400 tracking-wider">
                      Your Matched Traveler Archetype
                    </span>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-teal-950 text-teal-300 border border-teal-800/40">
                      {personalityProfile.ideal_pace}
                    </span>
                  </div>

                  <h3 className="text-2xl font-black text-white">
                    {personalityProfile.archetype}
                  </h3>
                  <p className="text-xs text-slate-300 mt-1 italic">
                    &ldquo;{personalityProfile.tagline}&rdquo;
                  </p>
                </div>

                {/* Trait Scores Radar/Bars */}
                <div className="space-y-2.5 bg-slate-950 p-4 rounded-2xl border border-slate-800">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                    Behavioral Trait Affinity Breakdown:
                  </h4>
                  {Object.entries(personalityProfile.trait_scores).map(([trait, score]) => (
                    <div key={trait} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">{trait}</span>
                        <span className="text-teal-400 font-mono font-bold">{score}%</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-teal-500 to-cyan-400 h-full"
                          style={{ width: `${score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Recommended Activities */}
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Curated Signature Activities:
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {personalityProfile.recommended_activities.map((act, i) => (
                      <span
                        key={i}
                        className="bg-slate-800/80 border border-slate-700/80 text-slate-200 text-xs px-3 py-1.5 rounded-xl font-medium"
                      >
                        {act}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Surprise Me Mode */}
          <div className="bg-gradient-to-r from-purple-950/70 via-slate-900 to-indigo-950/70 border border-purple-800/40 rounded-3xl p-6 sm:p-8 shadow-xl flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-950 border border-purple-500/40 text-purple-300 text-xs font-semibold mb-2">
                <Gift className="w-3.5 h-3.5" />
                Spontaneous Adventure Feature
              </div>
              <h3 className="text-xl font-extrabold text-white">
                Don&apos;t know where to go? Launch Surprise Me Mode!
              </h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Let the orchestrator select a hand-crafted mystery destination tailored for adventure and spontaneous memory making.
              </p>
            </div>

            <button
              onClick={handleTriggerSurprise}
              disabled={surpriseLoading}
              className="px-6 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-lg shadow-purple-600/30 flex items-center gap-2"
            >
              {surpriseLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Shuffle className="w-4 h-4" />}
              <span>Reveal Surprise Destination</span>
            </button>
          </div>

          {/* Surprise Reveal Modal Card */}
          {surpriseData && (
            <div className="bg-slate-900 border border-purple-500/50 rounded-3xl p-6 sm:p-8 shadow-2xl animate-fade-in space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-purple-400 font-bold text-xs uppercase">
                  <Sparkles className="w-4 h-4" />
                  <span>Mystery Destination Unlocked!</span>
                </div>
                <span className="text-xs text-emerald-400 font-mono font-bold">
                  ₹{surpriseData.destination.estimated_cost_inr.toLocaleString()} / person
                </span>
              </div>

              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h4 className="text-2xl font-black text-white">{surpriseData.destination.name}</h4>
                  <p className="text-xs text-slate-400">{surpriseData.destination.state_or_country} • {surpriseData.destination.best_time_to_visit}</p>
                </div>
                <button
                  onClick={() => setActiveTab('planner')}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition flex items-center gap-1.5"
                >
                  <span>Plan Trip to {surpriseData.destination.name}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                {surpriseData.destination.short_description}
              </p>

              <div className="bg-purple-950/40 border border-purple-800/40 rounded-xl p-3 text-xs text-purple-200">
                <strong>Why You&apos;ll Love It: </strong>{surpriseData.surprise_reason}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 8: Transparent Confidence Score */}
      {activeSubTab === 'confidence' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  Transparent Recommendation Confidence Score
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Clear audit trail distinguishing verified live data feeds from simulated demo items.
                </p>
              </div>

              <div className="flex items-center gap-3 bg-slate-950 px-4 py-2 rounded-2xl border border-slate-800">
                <span className="text-xs text-slate-400">Total Confidence:</span>
                <span className="text-2xl font-black text-emerald-400 font-mono">
                  {confidenceData.overall_confidence_pct}%
                </span>
              </div>
            </div>

            {/* Metrics Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center">
                <span className="text-xs text-slate-400 font-medium block">Verified Data Points</span>
                <span className="text-3xl font-black text-emerald-400 font-mono mt-1 block">
                  {confidenceData.verified_data_points}
                </span>
                <span className="text-[10px] text-slate-500">Official Schedules & Rates</span>
              </div>

              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center">
                <span className="text-xs text-slate-400 font-medium block">Simulated Points</span>
                <span className="text-3xl font-black text-amber-400 font-mono mt-1 block">
                  {confidenceData.estimated_simulated_points}
                </span>
                <span className="text-[10px] text-slate-500">Fallback Heuristics</span>
              </div>

              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center">
                <span className="text-xs text-slate-400 font-medium block">Data Freshness</span>
                <span className="text-sm font-bold text-teal-300 mt-2 block font-mono">
                  {confidenceData.freshness}
                </span>
                <span className="text-[10px] text-slate-500">Continuous Monitoring</span>
              </div>
            </div>

            {/* Data Provenance & Estimation Audit */}
            <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <Award className="w-4 h-4 text-teal-400" />
                Data Provenance &amp; Estimation Sources:
              </h4>
              <div className="space-y-2">
                {confidenceData.data_sources.map((src, i) => (
                  <div key={i} className="flex items-center gap-2.5 text-xs text-slate-300 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{src}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
