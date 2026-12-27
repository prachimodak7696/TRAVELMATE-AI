from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from datetime import date

class GroupMemberPreference(BaseModel):
    name: str
    interests: List[str] = Field(default_factory=list)
    budget_preference: Optional[int] = None
    notes: Optional[str] = None

class UserRequirements(BaseModel):
    starting_location: str = "New Delhi"
    preferred_destination: Optional[str] = None  # None or empty implies "Suggest destinations"
    start_date: str = "2026-12-01"
    end_date: str = "2026-12-05"
    total_budget: int = 25000  # In INR
    num_travellers: int = 2
    travel_type: str = "Couple"  # Solo, Family, Friends, Couple, Group
    preferred_transport: str = "Any"  # Any, Flight, Train, Cab, Bus
    interests: List[str] = Field(default_factory=lambda: ["Nature", "Culture", "Food"])
    accommodation_preference: str = "Mid-range"  # Budget, Mid-range, Luxury, Resort, Hostel
    additional_requirements: Optional[str] = None
    raw_prompt: Optional[str] = None  # Natural language description
    group_members: List[GroupMemberPreference] = Field(default_factory=list)

class DestinationRecommendation(BaseModel):
    id: str
    name: str
    location: str
    state_or_country: str
    image_url: str
    estimated_cost_inr: int
    best_time_to_visit: str
    recommended_duration_days: int
    short_description: str
    match_percentage: int
    rationale: str
    key_highlights: List[str] = Field(default_factory=list)
    latitude: float
    longitude: float

class TransportOption(BaseModel):
    id: str
    mode: str  # Flight, Train, Cab, Bus
    provider: str
    departure_point: str
    arrival_point: str
    departure_time: str
    arrival_time: str
    duration_hours: float
    estimated_cost_inr: int
    convenience_score: int  # 1 to 10
    booking_url: str
    rationale: str
    is_simulated: bool = True

class HotelOption(BaseModel):
    id: str
    name: str
    tier: str  # Budget, Mid-range, Luxury
    rating: float
    price_per_night_inr: int
    total_cost_inr: int
    location: str
    address: str
    amenities: List[str] = Field(default_factory=list)
    match_reason: str
    latitude: float
    longitude: float
    image_url: str
    booking_url: str
    is_simulated: bool = True

class ActivityItem(BaseModel):
    id: str
    title: str
    time_slot: str  # Morning, Afternoon, Evening
    description: str
    category: str  # Nature, Historical, Adventure, Food, Shopping, Culture, Relaxation
    estimated_cost_inr: int
    duration_hours: float
    location_name: str
    latitude: float
    longitude: float
    opening_hours: str = "09:00 AM - 06:00 PM"
    is_outdoor: bool = True
    rain_alternative: Optional[str] = None
    travel_time_from_prev: Optional[str] = None

class DayItinerary(BaseModel):
    day_number: int
    date: str
    theme: str
    morning_activities: List[ActivityItem] = Field(default_factory=list)
    afternoon_activities: List[ActivityItem] = Field(default_factory=list)
    evening_activities: List[ActivityItem] = Field(default_factory=list)
    day_total_cost_inr: int = 0
    weather_summary: str = "Sunny and pleasant"
    travel_advice: Optional[str] = None

class WeatherForecast(BaseModel):
    destination: str
    date: str
    condition: str  # Sunny, Rain, Cloudy, Snow, Thunderstorm, Mild
    temp_c: int
    precipitation_chance_pct: int
    safety_advisory: str
    disruption_risk: str  # Low, Moderate, High
    indoor_alternatives_suggested: List[str] = Field(default_factory=list)
    is_simulated: bool = True

class BudgetBreakdown(BaseModel):
    transportation_cost_inr: int
    accommodation_cost_inr: int
    food_cost_inr: int
    activities_cost_inr: int
    other_expenses_inr: int
    total_estimated_budget_inr: int
    user_budget_inr: int
    remaining_budget_inr: int
    within_budget: bool
    currency: str = "INR"
    optimization_suggestions: List[str] = Field(default_factory=list)

class OptimizerVerdict(BaseModel):
    status: str = "Optimized"
    conflicts_resolved: List[str] = Field(default_factory=list)
    cost_saved_inr: int = 0
    adjustments_made: List[str] = Field(default_factory=list)
    reasoning: str
    explainable_notes: List[str] = Field(default_factory=list)

class DigitalTwinWaypoint(BaseModel):
    id: str
    name: str
    category: str
    x: float
    y: float
    z: float
    latitude: float
    longitude: float
    elevation_m: int
    landmark_type: str  # waterfall, fortress, lake, viewpoint, orchard, resort, market
    description: str
    photo_url: str
    weather_impact: str
    day_number: int

class DigitalTwinRoute(BaseModel):
    day_number: int
    day_theme: str
    points_3d: List[List[float]] = Field(default_factory=list)
    total_distance_km: float
    elevation_gain_m: int
    waypoints: List[str] = Field(default_factory=list)

class DigitalTwinData(BaseModel):
    destination_id: str
    destination_name: str
    center_latitude: float
    center_longitude: float
    base_elevation_m: int
    peak_elevation_m: int
    weather_preset: str = "misty_sunny"  # sunny, misty, rainy, sunset
    waypoints: List[DigitalTwinWaypoint] = Field(default_factory=list)
    daily_routes: List[DigitalTwinRoute] = Field(default_factory=list)
    terrain_features: List[str] = Field(default_factory=list)

class ExpenseItem(BaseModel):
    id: str
    title: str
    category: str  # Transport, Accommodation, Food, Activities, Shopping, Fuel, Misc
    amount_inr: int
    paid_by: str
    split_type: str = "Equal"  # Equal, Custom
    participants: List[str] = Field(default_factory=list)
    date: str

class MemberBalance(BaseModel):
    member_name: str
    total_paid_inr: int
    total_owed_inr: int
    net_balance_inr: int  # positive = owed to them, negative = they owe

class SettlementInstruction(BaseModel):
    payer: str
    receiver: str
    amount_inr: int

class ExpenseSplitData(BaseModel):
    group_members: List[str] = Field(default_factory=list)
    total_group_expense_inr: int = 0
    per_person_target_inr: int = 0
    expenses: List[ExpenseItem] = Field(default_factory=list)
    balances: List[MemberBalance] = Field(default_factory=list)
    settlements: List[SettlementInstruction] = Field(default_factory=list)

class SafetyContact(BaseModel):
    label: str
    number: str
    category: str  # Police, Medical, Emergency, Disaster, Helpline
    is_toll_free: bool = True
    available_hours: str = "24x7"

class MedicalCenter(BaseModel):
    name: str
    distance_km: float
    address: str
    phone: str
    has_emergency_icu: bool = True

class HazardAdvisory(BaseModel):
    title: str
    severity: str  # Low, Medium, High, Critical
    category: str  # Weather, Road, Wildlife, Water
    description: str
    recommended_action: str

class SafetyChecklistItem(BaseModel):
    id: str
    item: str
    category: str
    is_completed: bool = False

class SafetyAssistantData(BaseModel):
    destination_name: str
    safety_rating: float = 4.8  # out of 5
    emergency_contacts: List[SafetyContact] = Field(default_factory=list)
    medical_centers: List[MedicalCenter] = Field(default_factory=list)
    hazard_advisories: List[HazardAdvisory] = Field(default_factory=list)
    safety_checklist: List[SafetyChecklistItem] = Field(default_factory=list)

class MemberConsensus(BaseModel):
    member_name: str
    interests: List[str]
    satisfaction_pct: int
    top_matched_attraction: str
    notes: str

class GroupConsensusData(BaseModel):
    overall_consensus_pct: int = 94
    formula_rationale: str
    group_size: int = 5
    member_breakdowns: List[MemberConsensus] = Field(default_factory=list)

# ----------------- SMART TOURISM ECOSYSTEM 2.0 MODELS -----------------

class DisruptionItem(BaseModel):
    id: str
    title: str
    category: str  # Road, Weather, Seasonal, Transit
    severity: str  # Low, Moderate, High, Severe
    probability_pct: int
    impact_description: str
    mitigation_action: str
    alternative_route_or_attraction: Optional[str] = None

class RiskPredictorData(BaseModel):
    overall_risk_score: int  # 0 to 100 (lower is safer)
    risk_level: str  # Minimal, Moderate, Elevated, High
    status_summary: str
    active_disruptions: List[DisruptionItem] = Field(default_factory=list)
    alternative_bypass_options: List[str] = Field(default_factory=list)
    seasonal_advisory: str

class AttractionCrowdInfo(BaseModel):
    attraction_name: str
    congestion_level: str  # Low, Moderate, Peak, Severe
    estimated_wait_time_mins: int
    peak_hours: str
    recommended_time_window: str
    crowd_index: int  # 0-100
    hidden_gem_alternative: str

class CrowdIntelligenceData(BaseModel):
    destination_name: str
    overall_congestion_index: int  # 0-100
    status_summary: str
    attractions: List[AttractionCrowdInfo] = Field(default_factory=list)
    crowd_avoidance_strategy: str

class EnvironmentalMonitorData(BaseModel):
    destination_name: str
    aqi_value: int
    aqi_status: str  # Good, Moderate, Unhealthy
    temperature_c: float
    feels_like_c: float
    humidity_pct: int
    uv_index: int
    rainfall_mm: float
    environmental_advisories: List[str] = Field(default_factory=list)
    carbon_car_kg: float
    carbon_bus_kg: float
    carbon_saved_kg: float
    eco_efficiency_score: int  # 0-100

class TripQualityAudit(BaseModel):
    overall_quality_score: int  # 0-100 (e.g. 96)
    audit_verdict: str  # "Exceptional Balance", "Solid", "Requires Adjustment"
    pacing_rating: str  # "Relaxed Pacing", "Moderate Pacing", "Rush Risk"
    average_transit_mins: int
    rest_interval_hours: float
    schedule_conflicts_found: int = 0
    opening_hours_conflicts: int = 0
    feasibility_notes: List[str] = Field(default_factory=list)

class CultureFoodItem(BaseModel):
    title: str
    category: str  # Tradition, Cuisine, Heritage, Phrase
    description: str
    local_tip: str
    audio_hint: Optional[str] = None

class CultureFoodData(BaseModel):
    destination_name: str
    culinary_specialties: List[CultureFoodItem] = Field(default_factory=list)
    cultural_traditions: List[CultureFoodItem] = Field(default_factory=list)
    conversational_phrases: List[CultureFoodItem] = Field(default_factory=list)
    responsible_tourism_tips: List[str] = Field(default_factory=list)

class AccessibilityData(BaseModel):
    destination_name: str
    overall_accessibility_score: int  # 0-100
    wheelchair_friendly_attractions: int
    total_attractions: int
    step_free_routes_available: bool = True
    mobility_advisories: List[str] = Field(default_factory=list)
    accessible_hotel_features: List[str] = Field(default_factory=list)

class ConfidenceScoreData(BaseModel):
    overall_confidence_pct: int = 96
    verified_data_points: int = 28
    estimated_simulated_points: int = 4
    freshness: str = "Live data synced within last 15 minutes"
    data_sources: List[str] = Field(default_factory=lambda: [
        "MSRTC Transport Schedule Registry",
        "Open-Meteo & IMD Pune Regional Radar",
        "Sahyadri Tourism & Forest Dept Directory",
        "Local Hotel Direct Rates Database"
    ])

class TravelPersonalityProfile(BaseModel):
    archetype: str  # Adventure Explorer, Nature Lover, Cultural Explorer, Luxury Traveller, Budget Backpacker, Photography Enthusiast, Food Explorer
    tagline: str
    trait_scores: Dict[str, int]
    recommended_activities: List[str]
    ideal_pace: str

class TravelPlan(BaseModel):
    id: str
    created_at: str
    user_requirements: UserRequirements
    selected_destination: DestinationRecommendation
    destination_candidates: List[DestinationRecommendation] = Field(default_factory=list)
    itinerary: List[DayItinerary] = Field(default_factory=list)
    budget_breakdown: BudgetBreakdown
    transportation_options: List[TransportOption] = Field(default_factory=list)
    selected_transport: Optional[TransportOption] = None
    hotel_options: List[HotelOption] = Field(default_factory=list)
    selected_hotel: Optional[HotelOption] = None
    weather_forecasts: List[WeatherForecast] = Field(default_factory=list)
    optimizer_verdict: OptimizerVerdict
    agent_trace: List[Dict[str, Any]] = Field(default_factory=list)
    is_saved: bool = False
    title: str = "Trip Plan"
    digital_twin_data: Optional[DigitalTwinData] = None
    expense_split: Optional[ExpenseSplitData] = None
    safety_data: Optional[SafetyAssistantData] = None
    group_consensus: Optional[GroupConsensusData] = None
    
    # TRAVELMATE AI 2.0 Smart Tourism Ecosystem extensions
    travel_risk_data: Optional[RiskPredictorData] = None
    crowd_intelligence: Optional[CrowdIntelligenceData] = None
    environmental_data: Optional[EnvironmentalMonitorData] = None
    quality_audit: Optional[TripQualityAudit] = None
    culture_food: Optional[CultureFoodData] = None
    accessibility_data: Optional[AccessibilityData] = None
    confidence_score: Optional[ConfidenceScoreData] = None
    personality_profile: Optional[TravelPersonalityProfile] = None
