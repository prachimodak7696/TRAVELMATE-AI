export interface GroupMember {
  name: string;
  interests: string[];
  budget_preference?: number;
  notes?: string;
}

export interface UserRequirements {
  starting_location: string;
  preferred_destination?: string;
  start_date: string;
  end_date: string;
  total_budget: number;
  num_travellers: number;
  travel_type: string;
  preferred_transport: string;
  interests: string[];
  accommodation_preference: string;
  additional_requirements?: string;
  raw_prompt?: string;
  group_members?: GroupMember[];
}

export interface DestinationRecommendation {
  id: string;
  name: string;
  location: string;
  state_or_country: string;
  image_url: string;
  estimated_cost_inr: number;
  best_time_to_visit: string;
  recommended_duration_days: number;
  short_description: string;
  match_percentage: number;
  rationale: string;
  key_highlights: string[];
  latitude: number;
  longitude: number;
}

export interface TransportOption {
  id: string;
  mode: string;
  provider: string;
  departure_point: string;
  arrival_point: string;
  departure_time: string;
  arrival_time: string;
  duration_hours: number;
  estimated_cost_inr: number;
  convenience_score: number;
  booking_url: string;
  rationale: string;
  is_simulated?: boolean;
}

export interface HotelOption {
  id: string;
  name: string;
  tier: string;
  rating: number;
  price_per_night_inr: number;
  total_cost_inr: number;
  location: string;
  address: string;
  amenities: string[];
  match_reason: string;
  latitude: number;
  longitude: number;
  image_url: string;
  booking_url: string;
  is_simulated?: boolean;
}

export interface ActivityItem {
  id: string;
  title: string;
  time_slot: string;
  description: string;
  category: string;
  estimated_cost_inr: number;
  duration_hours: number;
  location_name: string;
  latitude: number;
  longitude: number;
  opening_hours: string;
  is_outdoor: boolean;
  rain_alternative?: string;
  travel_time_from_prev?: string;
}

export interface DayItinerary {
  day_number: number;
  date: string;
  theme: string;
  morning_activities: ActivityItem[];
  afternoon_activities: ActivityItem[];
  evening_activities: ActivityItem[];
  day_total_cost_inr: number;
  weather_summary: string;
  travel_advice?: string;
}

export interface WeatherForecast {
  destination: string;
  date: string;
  condition: string;
  temp_c: number;
  precipitation_chance_pct: number;
  safety_advisory: string;
  disruption_risk: string;
  indoor_alternatives_suggested: string[];
  is_simulated?: boolean;
}

export interface BudgetBreakdown {
  transportation_cost_inr: number;
  accommodation_cost_inr: number;
  food_cost_inr: number;
  activities_cost_inr: number;
  other_expenses_inr: number;
  total_estimated_budget_inr: number;
  user_budget_inr: number;
  remaining_budget_inr: number;
  within_budget: boolean;
  currency: string;
  optimization_suggestions: string[];
}

export interface OptimizerVerdict {
  status: string;
  conflicts_resolved: string[];
  cost_saved_inr: number;
  adjustments_made: string[];
  reasoning: string;
  explainable_notes: string[];
}

export interface AgentTrace {
  agent: string;
  status: string;
  execution_time_ms: number;
  summary: string;
}

export interface DigitalTwinWaypoint {
  id: string;
  name: string;
  category: string;
  x: number;
  y: number;
  z: number;
  latitude: number;
  longitude: number;
  elevation_m: number;
  landmark_type: string;
  description: string;
  photo_url: string;
  weather_impact: string;
  day_number: number;
}

export interface DigitalTwinRoute {
  day_number: number;
  day_theme: string;
  points_3d: number[][];
  total_distance_km: number;
  elevation_gain_m: number;
  waypoints: string[];
}

export interface DigitalTwinData {
  destination_id: string;
  destination_name: string;
  center_latitude: number;
  center_longitude: number;
  base_elevation_m: number;
  peak_elevation_m: number;
  weather_preset: string;
  waypoints: DigitalTwinWaypoint[];
  daily_routes: DigitalTwinRoute[];
  terrain_features: string[];
}

export interface ExpenseItem {
  id: string;
  title: string;
  category: string;
  amount_inr: number;
  paid_by: string;
  split_type: string;
  participants: string[];
  date: string;
}

export interface MemberBalance {
  member_name: string;
  total_paid_inr: number;
  total_owed_inr: number;
  net_balance_inr: number;
}

export interface SettlementInstruction {
  payer: string;
  receiver: string;
  amount_inr: number;
}

export interface ExpenseSplitData {
  group_members: string[];
  total_group_expense_inr: number;
  per_person_target_inr: number;
  expenses: ExpenseItem[];
  balances: MemberBalance[];
  settlements: SettlementInstruction[];
}

export interface SafetyContact {
  label: string;
  number: string;
  category: string;
  is_toll_free: boolean;
  available_hours?: string;
}

export interface MedicalCenter {
  name: string;
  distance_km: number;
  address: string;
  phone: string;
  has_emergency_icu: boolean;
}

export interface HazardAdvisory {
  title: string;
  severity: string;
  category: string;
  description: string;
  recommended_action: string;
}

export interface SafetyChecklistItem {
  id: string;
  item: string;
  category: string;
  is_completed: boolean;
}

export interface SafetyAssistantData {
  destination_name: string;
  safety_rating: number;
  emergency_contacts: SafetyContact[];
  medical_centers: MedicalCenter[];
  hazard_advisories: HazardAdvisory[];
  safety_checklist: SafetyChecklistItem[];
}

export interface MemberConsensus {
  member_name: string;
  interests: string[];
  satisfaction_pct: number;
  top_matched_attraction: string;
  notes: string;
}

export interface GroupConsensusData {
  overall_consensus_pct: number;
  formula_rationale: string;
  group_size: number;
  member_breakdowns: MemberConsensus[];
}

export interface DisruptionItem {
  id: string;
  title: string;
  category: string;
  severity: string;
  probability_pct: number;
  impact_description: string;
  mitigation_action: string;
  alternative_route_or_attraction?: string;
}

export interface RiskPredictorData {
  overall_risk_score: number;
  risk_level: string;
  status_summary: string;
  active_disruptions: DisruptionItem[];
  alternative_bypass_options: string[];
  seasonal_advisory?: string;
}

export interface AttractionCrowdInfo {
  attraction_name: string;
  congestion_level: string;
  estimated_wait_time_mins: number;
  peak_hours: string;
  recommended_time_window: string;
  crowd_index: number;
  hidden_gem_alternative?: string;
}

export interface CrowdIntelligenceData {
  destination_name: string;
  overall_congestion_index: number;
  status_summary: string;
  attractions: AttractionCrowdInfo[];
  crowd_avoidance_strategy: string;
}

export interface EnvironmentalMonitorData {
  destination_name: string;
  aqi_value: number;
  aqi_status: string;
  temperature_c: number;
  feels_like_c: number;
  humidity_pct: number;
  uv_index: number;
  rainfall_mm: number;
  environmental_advisories: string[];
  carbon_car_kg: number;
  carbon_bus_kg: number;
  carbon_saved_kg: number;
  eco_efficiency_score: number;
}

export interface TripQualityAudit {
  overall_quality_score: number;
  audit_verdict: string;
  pacing_rating: string;
  average_transit_mins: number;
  rest_interval_hours: number;
  schedule_conflicts_found: number;
  opening_hours_conflicts: number;
  feasibility_notes: string[];
}

export interface CultureFoodItem {
  title: string;
  category: string;
  description: string;
  local_tip?: string;
  audio_hint?: string;
}

export interface CultureFoodData {
  destination_name: string;
  culinary_specialties: CultureFoodItem[];
  cultural_traditions: CultureFoodItem[];
  conversational_phrases: CultureFoodItem[];
  responsible_tourism_tips: string[];
}

export interface AccessibilityData {
  destination_name: string;
  overall_accessibility_score: number;
  wheelchair_friendly_attractions: number;
  total_attractions: number;
  step_free_routes_available: boolean;
  mobility_advisories: string[];
  accessible_hotel_features: string[];
}

export interface ConfidenceScoreData {
  overall_confidence_pct: number;
  verified_data_points: number;
  estimated_simulated_points: number;
  freshness: string;
  data_sources: string[];
}

export interface TravelPersonalityProfile {
  archetype: string;
  tagline: string;
  trait_scores: Record<string, number>;
  recommended_activities: string[];
  ideal_pace: string;
}

export interface TravelPlan {
  id: string;
  title: string;
  created_at: string;
  user_requirements: UserRequirements;
  selected_destination: DestinationRecommendation;
  destination_candidates: DestinationRecommendation[];
  itinerary: DayItinerary[];
  budget_breakdown: BudgetBreakdown;
  transportation_options: TransportOption[];
  selected_transport?: TransportOption;
  hotel_options: HotelOption[];
  selected_hotel?: HotelOption;
  weather_forecasts: WeatherForecast[];
  optimizer_verdict: OptimizerVerdict;
  agent_trace: AgentTrace[];
  is_saved?: boolean;
  digital_twin_data?: DigitalTwinData;
  expense_split?: ExpenseSplitData;
  safety_data?: SafetyAssistantData;
  group_consensus?: GroupConsensusData;
  travel_risk_data?: RiskPredictorData;
  crowd_intelligence?: CrowdIntelligenceData;
  environmental_data?: EnvironmentalMonitorData;
  quality_audit?: TripQualityAudit;
  culture_food?: CultureFoodData;
  accessibility_data?: AccessibilityData;
  confidence_score?: ConfidenceScoreData;
}

export interface SystemHealth {
  status: string;
  app_name: string;
  tagline: string;
  version: string;
  database: {
    is_connected: boolean;
    mode: string;
    database: string;
    storage_path: string;
  };
  llm_provider: string;
  weather_service: string;
  demo_mode: boolean;
  agents_available: string[];
}

export interface EntityReview {
  id: string;
  author: string;
  author_location?: string;
  rating: number;
  date: string;
  comment: string;
  verified_stay?: boolean;
}

export interface LivingFacility {
  id: string;
  name: string;
  destination_id: string;
  destination_name: string;
  facility_type: string;
  rating: number;
  reviews_count: number;
  price_per_night_inr: number;
  location: string;
  address: string;
  distance_from_center: string;
  image_url: string;
  amenities: string[];
  reviews: EntityReview[];
  match_reason: string;
  latitude: number;
  longitude: number;
  booking_url?: string;
}

export interface FoodStop {
  id: string;
  name: string;
  destination_id: string;
  destination_name: string;
  category: string;
  cuisine_type: string;
  rating: number;
  reviews_count: number;
  price_range_inr: string;
  average_cost_per_person_inr: number;
  location: string;
  distance: string;
  image_url: string;
  specialties: string[];
  reviews: EntityReview[];
  opening_hours: string;
  is_veg_friendly: boolean;
  latitude: number;
  longitude: number;
}

export interface EssentialFacility {
  id: string;
  name: string;
  destination_id: string;
  category: "hospital" | "pharmacy" | "police" | "atm" | "fuel" | "ev_charging" | "restroom" | "station" | string;
  category_label: string;
  address: string;
  distance: string;
  distance_km: number;
  is_open_24_7: boolean;
  contact_number: string;
  emergency_helpline?: string;
  latitude: number;
  longitude: number;
  services: string[];
  rating?: number;
}

export interface RouteLeg {
  from_id: string;
  from_title: string;
  to_id: string;
  to_title: string;
  distance_km: number;
  duration_minutes: number;
  duration_formatted: string;
}

export interface MultiStopRoute {
  stops: any[];
  legs: RouteLeg[];
  total_distance_km: number;
  total_duration_minutes: number;
  total_duration_formatted: string;
  travel_mode: string;
}

export interface RouteOptimizationResult {
  is_optimized: boolean;
  message?: string;
  original_distance_km: number;
  optimized_distance_km: number;
  distance_saved_km: number;
  time_saved_minutes: number;
  time_saved_formatted?: string;
  cost_saved_inr: number;
  original_route: MultiStopRoute;
  optimized_route: MultiStopRoute;
  optimized_stops: any[];
  reasoning: string[];
  requires_user_approval: boolean;
}

export interface ReplanningNotification {
  id: string;
  type: "weather" | "transport" | "attraction" | "budget" | "preference" | string;
  title: string;
  affected_location: string;
  affected_day?: number | string;
  priority: "Critical" | "High" | "Medium" | "Low";
  explanation: string;
  recommended_action: string;
  timestamp: string;
  is_read: boolean;
  has_proposal: boolean;
  proposal_id?: string;
  status?: string;
}

export interface ReplanningImpact {
  event_title: string;
  category: string;
  priority: string;
  affected_day: number;
  affected_destination: string;
  schedule_impact: string;
  budget_impact: string;
  safety_advisory: string;
  verified_source: string;
}

export interface ReplanningComparison {
  affected_day: number;
  original_activities: string[];
  proposed_activities: string[];
  changes_made: string[];
  time_saved_or_added: string;
  distance_difference_km: number;
  cost_difference_inr: number;
  benefits: string[];
  trade_offs: string[];
}

export interface ReplanningProposal {
  proposal_id: string;
  created_at: string;
  status: "pending_approval" | "approved" | "rejected";
  event: any;
  impact_analysis: ReplanningImpact;
  comparison: ReplanningComparison;
  full_proposed_plan: TravelPlan;
  agent_trace: any[];
}

export interface ReplanningHistoryItem {
  version_id: string;
  timestamp: string;
  title: string;
  reason: string;
  plan_snapshot: TravelPlan;
  approved_by: string;
  budget_inr: number;
}

export interface WhatIfResult {
  scenario: any;
  scenario_name: string;
  original_metrics: {
    days: number;
    total_cost_inr: number;
    total_distance_km: number;
    activities_count: number;
    budget_limit_inr: number;
  };
  simulated_metrics: {
    days: number;
    total_cost_inr: number;
    total_distance_km: number;
    activities_count: number;
    budget_limit_inr: number;
  };
  cost_difference_inr: number;
  feasibility_score: number;
  explanation: string;
  is_simulation: boolean;
  disclaimer: string;
}

export interface MonitoringStatus {
  is_active: boolean;
  is_paused: boolean;
  last_checked_at: string;
  check_interval_seconds: number;
  monitored_channels: {
    weather: boolean;
    transport: boolean;
    attractions: boolean;
    budget: boolean;
    accommodation: boolean;
  };
  source_providers: {
    weather: string;
    transport: string;
    attractions: string;
    budget: string;
  };
}

export interface CompanionCard {
  card_type: "restaurant" | "hotel" | "attraction" | "facility" | "budget_summary" | "action_preview" | string;
  id?: string;
  title: string;
  image_url?: string;
  rating?: number;
  reviews_count?: number;
  category?: string;
  facility_type?: string;
  cuisine_type?: string;
  price_range?: string;
  price_per_night?: number;
  cost_per_person?: number;
  distance?: string;
  location?: string;
  address?: string;
  opening_hours?: string;
  contact_number?: string;
  emergency_helpline?: string;
  specialties?: string[];
  amenities?: string[];
  services?: string[];
  is_veg_friendly?: boolean;
  is_open_24_7?: boolean;
  duration_hours?: number;
  estimated_cost?: number;
  description?: string;

  // Budget card
  total_budget?: number;
  total_estimated_cost?: number;
  remaining_budget?: number;
  num_travellers?: number;
  breakdown?: Record<string, number>;

  // Action preview card
  action_id?: string;
  action_type?: string;
  target_place?: string;
  affected_day?: number;
  cost_delta_inr?: number;
  time_impact?: string;
  details?: string[];
}

export interface CompanionMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  time: string;
  cards?: CompanionCard[];
  follow_ups?: string[];
  action_preview?: any;
  agent_trace?: any[];
  is_speaking?: boolean;
}




