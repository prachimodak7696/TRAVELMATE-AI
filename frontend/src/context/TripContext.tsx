import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import {
  TravelPlan,
  SystemHealth,
  ReplanningNotification,
  ReplanningProposal,
  ReplanningHistoryItem,
  MonitoringStatus
} from "../types";
import * as api from "../services/api";

interface TripContextType {
  currentPlan: TravelPlan | null;
  loading: boolean;
  activeAgentName: string | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  savedTrips: TravelPlan[];
  health: SystemHealth | null;
  replanModalOpen: boolean;
  setReplanModalOpen: (open: boolean) => void;
  generatePlan: (payload: any) => Promise<void>;
  replanCurrentTrip: (modType: string, params: any) => Promise<void>;
  saveCurrentTrip: () => Promise<void>;
  loadSavedTrip: (trip: TravelPlan) => void;
  deleteTrip: (id: string) => Promise<void>;
  duplicateTrip: (id: string) => Promise<void>;
  refreshSavedTrips: () => Promise<void>;
  notification: string | null;
  setNotification: (msg: string | null) => void;
  updateItineraryActivities: (dayNumber: number, slot: string, activities: any[]) => Promise<void>;
  buildCustomJourney: (payload: any) => Promise<void>;
  setCurrentPlan: (plan: TravelPlan | null) => void;

  // Dynamic Replanning Context
  replanningNotifications: ReplanningNotification[];
  monitoringStatus: MonitoringStatus | null;
  activeProposal: ReplanningProposal | null;
  setActiveProposal: (prop: ReplanningProposal | null) => void;
  replanningHistory: ReplanningHistoryItem[];
  refreshReplanningData: () => Promise<void>;
  toggleMonitoring: (active: boolean) => Promise<void>;
  simulateEvent: (eventType: string) => Promise<void>;
  approveProposal: (proposalId: string) => Promise<void>;
  rejectProposal: (proposalId: string, reason?: string) => Promise<void>;
  restoreVersion: (versionId: string) => Promise<void>;

  // Auth State
  authUser: api.AuthUser | null;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const SESSION_PLAN_KEY = "travelmate_active_plan";
const SESSION_TAB_KEY = "travelmate_active_tab";

const TripContext = createContext<TripContextType | undefined>(undefined);

export const TripProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentPlan, setCurrentPlan] = useState<TravelPlan | null>(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_PLAN_KEY);
      return raw ? (JSON.parse(raw) as TravelPlan) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [activeAgentName, setActiveAgentName] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>(() => {
    try {
      return sessionStorage.getItem(SESSION_TAB_KEY) || "home";
    } catch {
      return "home";
    }
  });
  const [savedTrips, setSavedTrips] = useState<TravelPlan[]>([]);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [replanModalOpen, setReplanModalOpen] = useState<boolean>(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<api.AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const agentIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Persist currentPlan & activeTab across browser F5 refreshes
  useEffect(() => {
    try {
      if (currentPlan) {
        sessionStorage.setItem(SESSION_PLAN_KEY, JSON.stringify(currentPlan));
      } else {
        sessionStorage.removeItem(SESSION_PLAN_KEY);
      }
    } catch {
      // ignore sessionStorage quota issues
    }
  }, [currentPlan]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_TAB_KEY, activeTab);
    } catch {
      // ignore
    }
  }, [activeTab]);

  // Dynamic Replanning State
  const [replanningNotifications, setReplanningNotifications] = useState<ReplanningNotification[]>([]);
  const [monitoringStatus, setMonitoringStatus] = useState<MonitoringStatus | null>(null);
  const [activeProposal, setActiveProposal] = useState<ReplanningProposal | null>(null);
  const [replanningHistory, setReplanningHistory] = useState<ReplanningHistoryItem[]>([]);

  // Check health, auth profile, saved trips, and replanning data on initial mount
  useEffect(() => {
    api.fetchHealth()
      .then(setHealth)
      .catch((err) => console.warn("Backend health check:", err));

    api.fetchCurrentUser()
      .then((user) => {
        setAuthUser(user);
        if (user) {
          refreshSavedTrips();
        }
      })
      .catch(() => {});

    refreshReplanningData();
  }, []);

  const refreshReplanningData = async () => {
    try {
      const [status, notifs, hist] = await Promise.all([
        api.fetchReplanningStatus().catch(() => null),
        api.fetchReplanningNotifications().catch(() => []),
        api.fetchReplanningHistory().catch(() => [])
      ]);
      if (status) setMonitoringStatus(status);
      setReplanningNotifications(notifs);
      setReplanningHistory(hist);
    } catch (e) {
      console.warn("Replanning data fetch:", e);
    }
  };

  const toggleMonitoring = async (active: boolean) => {
    try {
      const res = active ? await api.startReplanningMonitoring() : await api.pauseReplanningMonitoring();
      if (res && res.data) setMonitoringStatus(res.data);
      showToast(active ? "Continuous journey monitoring activated" : "Journey monitoring paused");
    } catch (err: any) {
      showToast(`Monitoring error: ${err.message}`);
    }
  };

  const simulateEvent = async (eventType: string) => {
    if (!currentPlan) {
      showToast("Please load or plan a trip first to simulate replanning events.");
      return;
    }
    setLoading(true);
    setActiveAgentName("AI Replanning Mesh: Detecting Disruption");
    try {
      const res = await api.simulateReplanningEvent(eventType, currentPlan);
      if (res && res.proposal) {
        setActiveProposal(res.proposal);
        await refreshReplanningData();
        showToast(`Disruption detected: ${res.event.title}`);
      }
    } catch (err: any) {
      showToast(`Simulation error: ${err.message}`);
    } finally {
      setLoading(false);
      setActiveAgentName(null);
    }
  };

  const approveProposal = async (proposalId: string) => {
    if (!currentPlan) return;
    setLoading(true);
    setActiveAgentName("Applying Approved Real-Time Replanning");
    try {
      const res = await api.approveReplanningProposal(proposalId, currentPlan);
      if (res && res.approved_plan) {
        setCurrentPlan(res.approved_plan);
        setActiveProposal(null);
        await refreshReplanningData();
        showToast("Changes approved! Itinerary, map & budget updated.");
      }
    } catch (err: any) {
      showToast(`Approval error: ${err.message}`);
    } finally {
      setLoading(false);
      setActiveAgentName(null);
    }
  };

  const rejectProposal = async (proposalId: string, reason?: string) => {
    try {
      await api.rejectReplanningProposal(proposalId, reason);
      setActiveProposal(null);
      await refreshReplanningData();
      showToast("Proposed changes rejected. Original plan preserved.");
    } catch (err: any) {
      showToast(`Rejection error: ${err.message}`);
    }
  };

  const restoreVersion = async (versionId: string) => {
    setLoading(true);
    try {
      const restored = await api.restoreReplanningVersion(versionId);
      if (restored) {
        setCurrentPlan(restored);
        showToast("Restored previous itinerary version.");
      }
    } catch (err: any) {
      showToast(`Restore error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const refreshSavedTrips = async () => {
    try {
      const trips = await api.getSavedTrips();
      setSavedTrips(trips);
    } catch (e) {
      console.warn("Could not fetch saved trips:", e);
    }
  };

  const stopAgentSteps = () => {
    if (agentIntervalRef.current) {
      clearInterval(agentIntervalRef.current);
      agentIntervalRef.current = null;
    }
  };

  const simulateAgentSteps = (onDone: () => void) => {
    stopAgentSteps();
    const agents = [
      "User Preference Agent",
      "Destination Recommendation Agent",
      "Transportation Agent",
      "Hotel Recommendation Agent",
      "Weather and Safety Agent",
      "Budget Estimation Agent",
      "Itinerary Planning Agent",
      "Travel Plan Optimizer Agent"
    ];
    let i = 0;
    setActiveAgentName(agents[0]);
    agentIntervalRef.current = setInterval(() => {
      i++;
      if (i < agents.length) {
        setActiveAgentName(agents[i]);
      } else {
        stopAgentSteps();
        onDone();
      }
    }, 350);
  };

  const generatePlan = async (payload: any) => {
    setLoading(true);
    try {
      simulateAgentSteps(() => {});
      const plan = await api.planTrip(payload);
      setCurrentPlan(plan);
      setActiveTab("itinerary");
      showToast(`Success! Plan generated for ${plan.selected_destination.name}`);
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    } finally {
      stopAgentSteps();
      setLoading(false);
      setActiveAgentName(null);
    }
  };

  const buildCustomJourney = async (payload: any) => {
    setLoading(true);
    setActiveAgentName("Assembling User-Curated Custom Journey");
    try {
      simulateAgentSteps(() => {});
      const plan = await api.createCustomJourney(payload);
      setCurrentPlan(plan);
      setActiveTab("itinerary");
      showToast(`Custom Journey Created! Living facility & food stops synced.`);
    } catch (err: any) {
      showToast(`Custom journey error: ${err.message}`);
    } finally {
      stopAgentSteps();
      setLoading(false);
      setActiveAgentName(null);
    }
  };

  const replanCurrentTrip = async (modType: string, params: any) => {
    if (!currentPlan) return;
    setLoading(true);
    setActiveAgentName(`Dynamic Replanning: ${modType.toUpperCase()}`);
    try {
      const updated = await api.replanTrip(currentPlan, modType, params);
      setCurrentPlan(updated);
      showToast(`Dynamic Replanning Complete! Affected agents recalculated.`);
    } catch (err: any) {
      showToast(`Replanning error: ${err.message}`);
    } finally {
      setLoading(false);
      setActiveAgentName(null);
    }
  };

  const saveCurrentTrip = async () => {
    if (!currentPlan) return;
    if (!authUser) {
      setAuthModalOpen(true);
      showToast("Please sign in to save trips to your travel library.");
      return;
    }
    try {
      const saved = await api.saveTrip(currentPlan);
      setCurrentPlan(saved);
      await refreshSavedTrips();
      showToast("Trip saved successfully to your travel library!");
    } catch (err: any) {
      showToast(`Save error: ${err.message}`);
    }
  };

  const login = async (email: string, password: string) => {
    const res = await api.loginUser(email, password);
    setAuthUser(res.user);
    await refreshSavedTrips();
    showToast(`Signed in as ${res.user.name}`);
  };

  const register = async (name: string, email: string, password: string) => {
    const res = await api.registerUser(name, email, password);
    setAuthUser(res.user);
    await refreshSavedTrips();
    showToast(`Welcome to TRAVELMATE AI, ${res.user.name}!`);
  };

  const logout = async () => {
    await api.logoutUser();
    setAuthUser(null);
    setSavedTrips([]);
    showToast("Signed out safely.");
  };

  const loadSavedTrip = (trip: TravelPlan) => {
    setCurrentPlan(trip);
    setActiveTab("itinerary");
    showToast(`Loaded ${trip.title}`);
  };

  const deleteTrip = async (id: string) => {
    try {
      await api.deleteSavedTrip(id);
      if (currentPlan?.id === id) {
        setCurrentPlan(null);
      }
      await refreshSavedTrips();
      showToast("Trip removed from library.");
    } catch (err: any) {
      showToast(`Delete error: ${err.message}`);
    }
  };

  const duplicateTrip = async (id: string) => {
    try {
      const dup = await api.duplicateSavedTrip(id);
      await refreshSavedTrips();
      showToast(`Duplicated: ${dup.title}`);
    } catch (err: any) {
      showToast(`Duplicate error: ${err.message}`);
    }
  };

  const updateItineraryActivities = async (dayNumber: number, slot: string, activities: any[]) => {
    if (!currentPlan) return;
    const newItinerary = currentPlan.itinerary.map(day => {
      if (day.day_number === dayNumber) {
        return {
          ...day,
          [`${slot.toLowerCase()}_activities`]: activities
        };
      }
      return day;
    });
    await replanCurrentTrip("activities", { itinerary: newItinerary });
  };

  return (
    <TripContext.Provider
      value={{
        currentPlan,
        loading,
        activeAgentName,
        activeTab,
        setActiveTab,
        savedTrips,
        health,
        replanModalOpen,
        setReplanModalOpen,
        generatePlan,
        replanCurrentTrip,
        saveCurrentTrip,
        loadSavedTrip,
        deleteTrip,
        duplicateTrip,
        refreshSavedTrips,
        notification,
        setNotification,
        updateItineraryActivities,
        buildCustomJourney,
        setCurrentPlan,
        replanningNotifications,
        monitoringStatus,
        activeProposal,
        setActiveProposal,
        replanningHistory,
        refreshReplanningData,
        toggleMonitoring,
        simulateEvent,
        approveProposal,
        rejectProposal,
        restoreVersion,
        authUser,
        authModalOpen,
        setAuthModalOpen,
        login,
        register,
        logout
      }}
    >
      {children}
    </TripContext.Provider>
  );
};

export const useTrip = () => {
  const context = useContext(TripContext);
  if (!context) throw new Error("useTrip must be used within TripProvider");
  return context;
};
