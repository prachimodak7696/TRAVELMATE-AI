import { TravelPlan, SystemHealth, DestinationRecommendation } from "../types";

function resolveApiBase(): string {
  const raw = String((import.meta as any).env?.VITE_API_BASE || "http://localhost:8000/api").trim();
  const configured = raw.replace(/\/+$/, "");
  if (typeof window === "undefined") return configured;
  if (window.location.port === "8000") {
    return `${window.location.origin}/api`;
  }
  const host = window.location.hostname;
  if ((host === "127.0.0.1" || host === "localhost") && configured.includes("://localhost:8000")) {
    return `http://${host}:8000/api`;
  }
  return configured;
}

const API_BASE = resolveApiBase();
const AUTH_TOKEN_KEY = "travelmate_auth_token";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  created_at?: string;
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = getAuthToken();
  return token ? { ...extra, Authorization: `Bearer ${token}` } : { ...extra };
}

export async function registerUser(name: string, email: string, password: string): Promise<{ user: AuthUser; token: string }> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || "Registration failed");
  setAuthToken(data.data.token);
  return data.data;
}

export async function loginUser(email: string, password: string): Promise<{ user: AuthUser; token: string }> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || "Invalid credentials");
  setAuthToken(data.data.token);
  return data.data;
}

export async function logoutUser(): Promise<void> {
  const token = getAuthToken();
  if (token) {
    await fetch(`${API_BASE}/auth/logout`, {
      method: "POST",
      headers: authHeaders(),
    }).catch(() => { });
  }
  setAuthToken(null);
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  const token = getAuthToken();
  if (!token) return null;
  const res = await fetch(`${API_BASE}/auth/me`, {
    headers: authHeaders(),
  });
  if (!res.ok) {
    if (res.status === 401) setAuthToken(null);
    return null;
  }
  const data = await res.json();
  return data.data?.user || null;
}

export async function fetchHealth(): Promise<SystemHealth> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error("Backend health check failed");
  return await res.json();
}

export async function planTrip(payload: any): Promise<TravelPlan> {
  const res = await fetch(`${API_BASE}/plan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to generate travel plan");
  }
  const data = await res.json();
  return data.data;
}

export async function replanTrip(
  currentPlan: TravelPlan,
  modificationType: string,
  modifiedParams: any
): Promise<TravelPlan> {
  const res = await fetch(`${API_BASE}/replan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      current_plan: currentPlan,
      modification_type: modificationType,
      modified_params: modifiedParams,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to replan trip");
  }
  const data = await res.json();
  return data.data;
}

export async function chatAssistant(
  message: string,
  currentPlan: TravelPlan
): Promise<{ reply: string; plan_updated: boolean; updated_plan?: TravelPlan }> {
  const res = await fetch(`${API_BASE}/assistant/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, current_plan: currentPlan }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Assistant chat request failed");
  }
  return await res.json();
}

export async function saveTrip(trip: TravelPlan): Promise<TravelPlan> {
  const res = await fetch(`${API_BASE}/saved-trips`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(trip),
  });
  if (res.status === 401) throw new Error("Unauthorized: Please sign in to save trips.");
  if (!res.ok) throw new Error("Failed to save trip");
  const data = await res.json();
  return data.data;
}

export async function getSavedTrips(): Promise<TravelPlan[]> {
  const token = getAuthToken();
  if (!token) return [];
  const res = await fetch(`${API_BASE}/saved-trips`, {
    headers: authHeaders(),
  });
  if (res.status === 401) {
    setAuthToken(null);
    return [];
  }
  if (!res.ok) throw new Error("Failed to list saved trips");
  const data = await res.json();
  return data.data;
}

export async function deleteSavedTrip(id: string): Promise<boolean> {
  const res = await fetch(`${API_BASE}/saved-trips/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("Unauthorized: Please sign in.");
  return res.ok;
}

export async function duplicateSavedTrip(id: string): Promise<TravelPlan> {
  const res = await fetch(`${API_BASE}/saved-trips/${id}/duplicate`, {
    method: "POST",
    headers: authHeaders(),
  });
  if (res.status === 401) throw new Error("Unauthorized: Please sign in.");
  if (!res.ok) throw new Error("Failed to duplicate trip");
  const data = await res.json();
  return data.data;
}

export async function getDestinations(interests?: string, budget?: number): Promise<DestinationRecommendation[]> {
  const params = new URLSearchParams();
  if (interests) params.append("interests", interests);
  if (budget) params.append("budget", budget.toString());

  const res = await fetch(`${API_BASE}/destinations?${params.toString()}`);
  if (!res.ok) throw new Error("Failed to load destinations");
  const data = await res.json();
  return data.data;
}

export async function fetchSmartTourismOverview(destName: string = "Mahabaleshwar", travellers: number = 5): Promise<any> {
  const res = await fetch(`${API_BASE}/smart-tourism/${encodeURIComponent(destName)}?travellers=${travellers}`);
  if (!res.ok) throw new Error("Failed to load smart tourism data");
  const data = await res.json();
  return data.data;
}

export async function submitPersonalityQuiz(answers: Record<string, string>): Promise<any> {
  const res = await fetch(`${API_BASE}/personality-quiz`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers })
  });
  if (!res.ok) throw new Error("Failed to analyze travel personality");
  const data = await res.json();
  return data.data;
}

export async function fetchSurpriseDestination(): Promise<any> {
  const res = await fetch(`${API_BASE}/surprise-me`);
  if (!res.ok) throw new Error("Failed to get surprise destination");
  const data = await res.json();
  return data.data;
}

export async function fetchJourneyFacilities(destination: string = "Mahabaleshwar"): Promise<{
  destination: any;
  living_facilities: any[];
  food_stops: any[];
  essential_facilities?: any[];
  attractions: any[];
}> {
  const res = await fetch(`${API_BASE}/journey/facilities?destination=${encodeURIComponent(destination)}`);
  if (!res.ok) throw new Error("Failed to load living facilities and food stops");
  const data = await res.json();
  return data.data;
}

export async function submitJourneyReview(payload: {
  entity_type: string;
  entity_id: string;
  author: string;
  author_location?: string;
  rating: number;
  comment: string;
}): Promise<any> {
  const res = await fetch(`${API_BASE}/journey/review`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to submit review");
  return await res.json();
}

export async function createCustomJourney(payload: any): Promise<TravelPlan> {
  const res = await fetch(`${API_BASE}/journey/create-custom`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to assemble custom journey");
  }
  const data = await res.json();
  return data.data;
}

export async function fetchEssentialFacilities(destination: string, category?: string): Promise<any[]> {
  const query = new URLSearchParams({ destination });
  if (category && category !== "all") query.append("category", category);
  const res = await fetch(`${API_BASE}/journey/essential-facilities?${query.toString()}`);
  if (!res.ok) throw new Error("Failed to load essential facilities");
  const data = await res.json();
  return data.data || [];
}

export async function calculateMultiStopRoute(
  startLocation: string,
  destination: string,
  intermediateStops: any[],
  travelMode: string
): Promise<any> {
  const res = await fetch(`${API_BASE}/journey/calculate-route`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      start_location: startLocation,
      destination,
      intermediate_stops: intermediateStops,
      travel_mode: travelMode,
    }),
  });
  if (!res.ok) throw new Error("Failed to calculate multi-stop route");
  const data = await res.json();
  return data.data;
}

export async function optimizeJourneyRoute(
  startLocation: string,
  destination: string,
  intermediateStops: any[],
  travelMode: string
): Promise<any> {
  const res = await fetch(`${API_BASE}/journey/optimize`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      start_location: startLocation,
      destination,
      intermediate_stops: intermediateStops,
      travel_mode: travelMode,
    }),
  });
  if (!res.ok) throw new Error("Failed to optimize journey route");
  const data = await res.json();
  return data.data;
}

export async function saveCustomJourney(journeyData: any): Promise<any> {
  const res = await fetch(`${API_BASE}/journey/save`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(journeyData),
  });
  if (!res.ok) throw new Error("Failed to save journey");
  return await res.json();
}

export async function getSavedJourney(journeyId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/journey/get/${encodeURIComponent(journeyId)}`);
  if (!res.ok) throw new Error("Journey not found");
  const data = await res.json();
  return data.data;
}

// =============================================================================
// DYNAMIC REAL-TIME REPLANNING API CLIENT
// =============================================================================

export async function fetchReplanningStatus(): Promise<any> {
  const res = await fetch(`${API_BASE}/replanning/status`);
  if (!res.ok) throw new Error("Failed to fetch replanning status");
  const data = await res.json();
  return data.data;
}

export async function startReplanningMonitoring(channels?: any): Promise<any> {
  const res = await fetch(`${API_BASE}/replanning/monitoring/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ channels }),
  });
  if (!res.ok) throw new Error("Failed to start monitoring");
  return await res.json();
}

export async function pauseReplanningMonitoring(): Promise<any> {
  const res = await fetch(`${API_BASE}/replanning/monitoring/pause`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to pause monitoring");
  return await res.json();
}

export async function fetchReplanningNotifications(): Promise<any[]> {
  const res = await fetch(`${API_BASE}/replanning/notifications`);
  if (!res.ok) throw new Error("Failed to fetch notifications");
  const data = await res.json();
  return data.data || [];
}

export async function dismissReplanningNotification(notificationId: string): Promise<boolean> {
  const res = await fetch(`${API_BASE}/replanning/notifications/dismiss`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ notification_id: notificationId }),
  });
  if (!res.ok) return false;
  const data = await res.json();
  return !!data.success;
}

export async function analyzeReplanningEvent(event: any, currentPlan: any): Promise<any> {
  const res = await fetch(`${API_BASE}/replanning/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event, current_plan: currentPlan }),
  });
  if (!res.ok) throw new Error("Failed to analyze event");
  const data = await res.json();
  return data.data;
}

export async function proposeReplanning(event: any, currentPlan: any): Promise<any> {
  const res = await fetch(`${API_BASE}/replanning/propose`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event, current_plan: currentPlan }),
  });
  if (!res.ok) throw new Error("Failed to generate replanning proposal");
  const data = await res.json();
  return data.data;
}

export async function approveReplanningProposal(proposalId: string, currentPlan: any): Promise<any> {
  const res = await fetch(`${API_BASE}/replanning/approve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ proposal_id: proposalId, current_plan: currentPlan }),
  });
  if (!res.ok) throw new Error("Failed to approve replanning proposal");
  return await res.json();
}

export async function rejectReplanningProposal(proposalId: string, reason?: string): Promise<any> {
  const res = await fetch(`${API_BASE}/replanning/reject`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ proposal_id: proposalId, reason: reason || "User opted to keep original plan" }),
  });
  if (!res.ok) throw new Error("Failed to reject replanning proposal");
  return await res.json();
}

export async function fetchReplanningHistory(): Promise<any[]> {
  const res = await fetch(`${API_BASE}/replanning/history`);
  if (!res.ok) throw new Error("Failed to fetch replanning history");
  const data = await res.json();
  return data.data || [];
}

export async function restoreReplanningVersion(versionId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/replanning/restore/${encodeURIComponent(versionId)}`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("Failed to restore itinerary version");
  const data = await res.json();
  return data.data;
}

export async function runWhatIfSimulation(scenario: any, currentPlan: any): Promise<any> {
  const res = await fetch(`${API_BASE}/replanning/what-if`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ scenario, current_plan: currentPlan }),
  });
  if (!res.ok) throw new Error("Failed to run What-If simulation");
  const data = await res.json();
  return data.data;
}

export async function simulateReplanningEvent(eventType: string, currentPlan: any): Promise<any> {
  const res = await fetch(`${API_BASE}/replanning/simulate-event`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event_type: eventType, current_plan: currentPlan }),
  });
  if (!res.ok) throw new Error("Failed to simulate real-time event");
  return await res.json();
}

// =============================================================================
// SMART TRAVEL COMPANION API CLIENT
// =============================================================================

export async function sendCompanionChat(
  message: string,
  currentPlan?: any,
  sessionId: string = "default_session"
): Promise<{
  reply: string;
  cards: any[];
  action_preview: any;
  follow_ups: string[];
  agent_trace: any[];
  plan_context: any;
}> {
  const res = await fetch(`${API_BASE}/companion/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      current_plan: currentPlan,
      session_id: sessionId,
    }),
  });
  if (!res.ok) throw new Error("Failed to communicate with Travel Companion");
  return await res.json();
}

export async function confirmCompanionAction(
  actionId: string,
  currentPlan: any
): Promise<{
  success: boolean;
  message: string;
  updated_plan: any;
}> {
  const res = await fetch(`${API_BASE}/companion/action/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action_id: actionId,
      current_plan: currentPlan,
    }),
  });
  if (!res.ok) throw new Error("Failed to apply companion action");
  return await res.json();
}

export async function cancelCompanionAction(actionId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/companion/action/cancel`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action_id: actionId }),
  });
  if (!res.ok) return { success: false };
  return await res.json();
}

export async function fetchCompanionContext(): Promise<any> {
  const res = await fetch(`${API_BASE}/companion/context`);
  if (!res.ok) return { suggested_prompts: [] };
  const data = await res.json();
  return data;
}

export async function clearCompanionHistory(): Promise<boolean> {
  const res = await fetch(`${API_BASE}/companion/history`, {
    method: "DELETE",
  });
  return res.ok;
}

export async function fetchLlmStatus(): Promise<any> {
  const res = await fetch(`${API_BASE}/llm/status`);
  if (!res.ok) return { success: false };
  return await res.json();
}

export async function searchDiscoveryPlaces(params: {
  destination: string;
  category?: string;
  query?: string;
  radius_meters?: number;
  limit?: number;
}): Promise<any> {
  const qs = new URLSearchParams({
    destination: params.destination,
    category: params.category || "tourist_attraction",
    radius_meters: String(params.radius_meters || 10000),
    limit: String(params.limit || 12),
  });
  if (params.query) qs.append("query", params.query);
  const res = await fetch(`${API_BASE}/discovery/search?${qs.toString()}`);
  const data = await res.json().catch(() => ({}));
  return data.data || data;
}

export async function discoverNearbyPlaces(params: {
  destination?: string;
  lat?: number;
  lon?: number;
  category?: string;
  query?: string;
  radius_meters?: number;
}): Promise<any> {
  const qs = new URLSearchParams({
    category: params.category || "tourist_attraction",
    radius_meters: String(params.radius_meters || 5000),
  });
  if (params.destination) qs.append("destination", params.destination);
  if (params.lat !== undefined && params.lon !== undefined) {
    qs.append("lat", String(params.lat));
    qs.append("lon", String(params.lon));
  }
  if (params.query) qs.append("query", params.query);
  const res = await fetch(`${API_BASE}/discovery/nearby?${qs.toString()}`);
  const data = await res.json().catch(() => ({}));
  return data.data || data;
}

export async function discoverHotels(destination: string, budgetMaxPerNight?: number): Promise<any> {
  const qs = new URLSearchParams({ destination });
  if (budgetMaxPerNight !== undefined) qs.append("budget_max_per_night", String(budgetMaxPerNight));
  const res = await fetch(`${API_BASE}/discovery/hotels?${qs.toString()}`);
  const data = await res.json().catch(() => ({}));
  return data.data || data;
}

export async function discoverRestaurants(destination: string, dietary?: string): Promise<any> {
  const qs = new URLSearchParams({ destination });
  if (dietary) qs.append("dietary", dietary);
  const res = await fetch(`${API_BASE}/discovery/restaurants?${qs.toString()}`);
  const data = await res.json().catch(() => ({}));
  return data.data || data;
}

export async function generateDynamicDayPlaces(params: {
  destination: string;
  day_number?: number;
  total_days?: number;
  exclude_places?: string[];
  interests?: string[];
  budget_per_activity_inr?: number;
  time_of_day?: string;
  count?: number;
  temperature?: number;
  query?: string;
}): Promise<any> {
  const res = await fetch(`${API_BASE}/llm/dynamic-places`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.detail || "Groq dynamic place generation failed");
  }
  return data.data;
}

export async function generateDynamicOutput(params: {
  task: string;
  variables: Record<string, any>;
  output_fields?: string[];
  temperature?: number;
  max_tokens?: number;
}): Promise<any> {
  const res = await fetch(`${API_BASE}/llm/dynamic-generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.detail || "Groq dynamic generation failed");
  }
  return data.data;
}




