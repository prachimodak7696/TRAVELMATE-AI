import React, { useState, useEffect, useRef } from "react";
import { useTrip } from "../context/TripContext";
import {
  sendCompanionChat,
  confirmCompanionAction,
  cancelCompanionAction,
  fetchCompanionContext,
  clearCompanionHistory
} from "../services/api";
import { CompanionCard, CompanionMessage, TravelPlan } from "../types";
import {
  Bot,
  Send,
  Sparkles,
  User,
  CheckCircle2,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Compass,
  DollarSign,
  MapPin,
  Route,
  Zap,
  Activity,
  Clock,
  Star,
  Phone,
  Navigation,
  AlertTriangle,
  ShieldCheck,
  Check,
  X,
  RefreshCw,
  Plus,
  Trash2,
  Calendar,
  Coffee,
  Utensils,
  Hotel,
  Fuel,
  Hospital,
  Eye,
  ExternalLink,
  ChevronRight,
  Layers,
  Users,
  Car,
  CloudRain,
  Sliders,
  ShieldAlert
} from "lucide-react";

export const TravelCompanionView: React.FC = () => {
  const {
    currentPlan,
    setCurrentPlan,
    savedTrips,
    loadSavedTrip,
    setActiveTab,
    setNotification,
    setReplanModalOpen
  } = useTrip();

  // Chat message state
  const [messages, setMessages] = useState<CompanionMessage[]>(() => {
    const saved = localStorage.getItem("travelmate_companion_messages");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved companion messages:", e);
      }
    }
    return [
      {
        id: "msg_init",
        sender: "assistant",
        text: currentPlan
          ? `Hello! I'm your **TravelMate AI Companion**, your conversational travel partner. I'm actively synced with your **${currentPlan.selected_destination.name}** journey (${currentPlan.user_requirements.num_travellers || 2} travelers, ₹${currentPlan.budget_breakdown.user_budget_inr.toLocaleString()} budget, traveling by ${(currentPlan.user_requirements as any)?.travel_mode || currentPlan.user_requirements?.preferred_transport || "Car"}).\n\nYou can ask me via voice or text: discover nearby restaurants, swap attractions, search hotels, check emergency facilities, or modify your itinerary with instant action confirmation!`
          : "Hello! I am your **TravelMate AI Companion**. I can help you discover destinations, suggest food stops, compare hotels, plan customized routes, or adapt your journey on the fly. Tell or speak what you have in mind!",
        time: "Just now",
        follow_ups: currentPlan
          ? [
              "Find good restaurants near my hotel",
              "Show top-rated vegetarian places",
              "What can I visit nearby tomorrow?",
              "How much budget is left?"
            ]
          : [
              "Plan a 3-day romantic trip to Goa under ₹35,000",
              "Suggest a 4-day adventure trip to Manali for 4 friends",
              "Plan a 3-day cultural heritage trip to Jaipur under ₹25,000",
              "Find top budget weekend getaways"
            ]
      }
    ];
  });

  const [inputMsg, setInputMsg] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [activeAgentTrace, setActiveAgentTrace] = useState<any[]>([]);

  // Voice Assistant state
  const [isListening, setIsListening] = useState<boolean>(false);
  const [ttsEnabled, setTtsEnabled] = useState<boolean>(() => {
    return localStorage.getItem("travelmate_tts_enabled") !== "false";
  });
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [speechSupported, setSpeechSupported] = useState<boolean>(true);

  // Action processing state
  const [processingActionId, setProcessingActionId] = useState<string | null>(null);

  // References
  const recognitionRef = useRef<any>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Persist messages in localStorage
  useEffect(() => {
    localStorage.setItem("travelmate_companion_messages", JSON.stringify(messages));
  }, [messages]);

  // Persist TTS preference
  useEffect(() => {
    localStorage.setItem("travelmate_tts_enabled", String(ttsEnabled));
  }, [ttsEnabled]);

  // Setup Web Speech Recognition
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = "en-IN";

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((res: any) => res[0].transcript)
          .join("");
        setInputMsg(transcript);
      };

      recognition.onerror = (event: any) => {
        console.warn("Speech recognition error:", event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } else {
      setSpeechSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {}
      }
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Auto-scroll chat feed
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  // Text to Speech playback
  const speakText = (text: string) => {
    if (!ttsEnabled || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    // Clean markdown formatting for smoother TTS
    const cleanText = text
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\*(.*?)\*/g, "$1")
      .replace(/\[(.*?)\]\((.*?)\)/g, "$1")
      .replace(/#/g, "")
      .replace(/`/g, "");

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.05;
    utterance.pitch = 1.0;
    utterance.lang = "en-IN";

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    activeUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const toggleVoiceInput = () => {
    if (!recognitionRef.current) {
      alert("Voice input is not supported by your current browser. Please try Google Chrome or Microsoft Edge.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      stopSpeaking();
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.warn("Mic start err:", err);
      }
    }
  };

  // Send Chat message handler
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMsg).trim();
    if (!text || loading) return;

    stopSpeaking();
    setInputMsg("");

    const userMsgId = `user_${Date.now()}`;
    const userMsg: CompanionMessage = {
      id: userMsgId,
      sender: "user",
      text,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const response = await sendCompanionChat(text, currentPlan);

      const assistantMsg: CompanionMessage = {
        id: `asst_${Date.now()}`,
        sender: "assistant",
        text: response.reply || (response as any).message || "",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        cards: response.cards || [],
        follow_ups: response.follow_ups || [],
        action_preview: response.action_preview,
        agent_trace: response.agent_trace || []
      };

      setActiveAgentTrace(response.agent_trace || []);
      setMessages((prev) => [...prev, assistantMsg]);

      // If the backend returned an updated plan directly (e.g. context refresh)
      if (response.plan_context && response.plan_context.selected_destination) {
        // Can be kept in sync
      }

      // Voice read-out if enabled
      if (ttsEnabled) {
        speakText(response.reply || (response as any).message || "");
      }
    } catch (err: any) {
      console.error("Chat error:", err);
      const errorMsg: CompanionMessage = {
        id: `err_${Date.now()}`,
        sender: "assistant",
        text: "I encountered an issue connecting with the agent mesh. Please verify your connection or try again.",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  // Action Confirmation Handler
  const handleConfirmAction = async (actionId: string) => {
    if (!actionId || processingActionId) return;
    setProcessingActionId(actionId);

    try {
      const res = await confirmCompanionAction(actionId, currentPlan);
      if (res.success && res.updated_plan) {
        setCurrentPlan(res.updated_plan);
        setNotification(`Action Confirmed: ${res.message}`);

        // Update messages with confirmation note
        const successMsg: CompanionMessage = {
          id: `conf_${Date.now()}`,
          sender: "assistant",
          text: `✅ **Action Applied Successfully!** ${res.message}\n\nYour active itinerary, budget, timeline, and 3D digital twin have been updated in real-time.`,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          follow_ups: [
            "View updated Itinerary",
            "Check remaining budget",
            "What is the next planned activity?"
          ]
        };
        setMessages((prev) => [...prev, successMsg]);

        if (ttsEnabled) {
          speakText(`Action applied successfully. ${res.message}`);
        }
      }
    } catch (err) {
      console.error("Confirm action error:", err);
      alert("Failed to confirm action. Please try again.");
    } finally {
      setProcessingActionId(null);
    }
  };

  // Action Cancellation Handler
  const handleCancelAction = async (actionId: string) => {
    if (!actionId) return;
    await cancelCompanionAction(actionId);

    const cancelMsg: CompanionMessage = {
      id: `canc_${Date.now()}`,
      sender: "assistant",
      text: "Action cancelled. Your itinerary and travel plan remain unchanged.",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      follow_ups: ["Find good restaurants near my hotel", "Show nearby attractions"]
    };
    setMessages((prev) => [...prev, cancelMsg]);
  };

  // Quick Action Dispatchers
  const handleQuickDiscovery = (prompt: string) => {
    setInputMsg(prompt);
    handleSendMessage(prompt);
  };

  // Clear Chat Handler
  const handleClearChat = async () => {
    if (window.confirm("Are you sure you want to clear your conversation history?")) {
      await clearCompanionHistory();
      stopSpeaking();
      const initial: CompanionMessage[] = [
        {
          id: `msg_${Date.now()}`,
          sender: "assistant",
          text: currentPlan
            ? `Conversation reset. I'm ready to assist with your **${currentPlan.selected_destination.name}** journey!`
            : "Conversation reset. How can I help guide your travel journey today?",
          time: "Just now",
          follow_ups: [
            "Find good restaurants near my hotel",
            "What can I visit nearby tomorrow?",
            "How much budget is left?"
          ]
        }
      ];
      setMessages(initial);
      localStorage.setItem("travelmate_companion_messages", JSON.stringify(initial));
    }
  };

  // Calculate live budget stats
  const totalBudget = currentPlan?.budget_breakdown?.user_budget_inr || 20000;
  const totalEstCost = currentPlan?.budget_breakdown?.total_estimated_budget_inr || 16500;
  const budgetUtilization = Math.min(100, Math.round((totalEstCost / (totalBudget || 1)) * 100));

  // Determine current active hotel
  const activeHotel = currentPlan?.selected_hotel || {
    name: "Brightland Resort & Spa",
    rating: 4.6,
    price_per_night_inr: 4500,
    amenities: ["Free Wi-Fi", "Swimming Pool", "Spa", "Breakfast Included"]
  };

  return (
    <div className="flex-1 bg-slate-50 dark:bg-[#07131F] min-h-[calc(100vh-4rem)] flex flex-col text-slate-800 dark:text-slate-100 transition-colors">
      
      {/* Top Banner & Context Header */}
      <div className="bg-white/90 dark:bg-[#0C1B2A]/90 border-b border-slate-200 dark:border-slate-800/80 backdrop-blur-md px-4 sm:px-6 py-3 sticky top-16 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          
          {/* Identity & Active Trip Badge */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#168AAD] to-[#76C7E8] flex items-center justify-center text-white shadow-md shadow-[#168AAD]/30">
                <Bot className="w-5 h-5" />
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white dark:border-[#0C1B2A]" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-base text-slate-900 dark:text-white">
                  TravelMate Companion
                </h1>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-gradient-to-r from-emerald-500/10 to-teal-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  Voice & AI Active
                </span>
              </div>

              {currentPlan ? (
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#168AAD]" />
                    {currentPlan.selected_destination.name}
                  </span>
                  <span>•</span>
                  <span>{currentPlan.user_requirements.num_travellers || 2} Travelers</span>
                  <span>•</span>
                  <span>₹{totalBudget.toLocaleString()} Budget</span>
                  <span>•</span>
                  <span className="capitalize">{(currentPlan.user_requirements as any)?.travel_mode || currentPlan.user_requirements?.preferred_transport || "Car"}</span>
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No active journey selected. Ask anything to plan one!
                </p>
              )}
            </div>
          </div>

          {/* Controls: Voice Toggle, TTS Mute, Clear */}
          <div className="flex items-center gap-2">
            {/* Audio speaking indicator */}
            {isSpeaking && (
              <button
                onClick={stopSpeaking}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-xs font-semibold animate-pulse hover:bg-amber-500/20 transition-all"
                title="Stop speaking"
              >
                <VolumeX className="w-4 h-4" />
                <span>Speaking... (Click to stop)</span>
              </button>
            )}

            {/* TTS Toggle */}
            <button
              onClick={() => {
                setTtsEnabled(!ttsEnabled);
                if (isSpeaking) stopSpeaking();
              }}
              className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all ${
                ttsEnabled
                  ? "bg-[#168AAD]/10 text-[#168AAD] dark:text-[#76C7E8] border-[#168AAD]/30"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700"
              }`}
              title={ttsEnabled ? "Voice Speech Enabled (TTS)" : "Voice Speech Muted"}
            >
              {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span className="hidden sm:inline">{ttsEnabled ? "Voice On" : "Muted"}</span>
            </button>

            {/* Clear History */}
            <button
              onClick={handleClearChat}
              className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 border border-transparent hover:border-rose-200 dark:hover:border-rose-500/30 transition-all"
              title="Clear conversation"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main 3-Column Layout */}
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-4 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT SIDEBAR: Sessions, Trip Selector & Prompt Starters (3 cols) */}
        <aside className="hidden lg:flex flex-col lg:col-span-3 gap-4">
          
          {/* New Chat & Switch Trip */}
          <div className="bg-white dark:bg-[#0C1B2A] rounded-2xl p-4 border border-slate-200 dark:border-slate-800/80 shadow-xs">
            <button
              onClick={handleClearChat}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#168AAD] to-[#102A43] text-white font-semibold text-xs shadow-md shadow-[#168AAD]/20 hover:opacity-95 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>New Conversation</span>
            </button>

            {/* Saved Trips Selector */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                Active Trip Sync
              </label>

              {savedTrips && savedTrips.length > 0 ? (
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {savedTrips.map((trip) => {
                    const isSelected = currentPlan?.id === trip.id;
                    return (
                      <button
                        key={trip.id}
                        onClick={() => {
                          loadSavedTrip(trip);
                          setNotification(`Switched active context to ${trip.selected_destination.name}`);
                        }}
                        className={`w-full text-left p-2.5 rounded-xl text-xs transition-all flex items-center justify-between ${
                          isSelected
                            ? "bg-[#168AAD]/15 text-[#168AAD] dark:text-[#76C7E8] font-bold border border-[#168AAD]/30"
                            : "hover:bg-slate-100 dark:hover:bg-slate-800/50 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        <div className="truncate">
                          <p className="font-semibold truncate">{trip.selected_destination.name}</p>
                          <p className="text-[10px] text-slate-400 font-normal">
                            ₹{trip.budget_breakdown.user_budget_inr.toLocaleString()} • {trip.user_requirements.num_travellers} pax
                          </p>
                        </div>
                        {isSelected && <Check className="w-4 h-4 shrink-0 text-[#168AAD]" />}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-dashed border-slate-200 dark:border-slate-800 text-center">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {currentPlan ? `Current: ${currentPlan.selected_destination.name}` : "No saved trips yet"}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Quick Conversation Prompts */}
          <div className="bg-white dark:bg-[#0C1B2A] rounded-2xl p-4 border border-slate-200 dark:border-slate-800/80 shadow-xs flex-1 flex flex-col">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#FF9F43]" />
              <span>Prompt Starters</span>
            </h3>

            <div className="space-y-2 overflow-y-auto flex-1 pr-1 text-xs">
              <div className="group">
                <p className="text-[10px] font-bold text-slate-400 mb-1">🍽️ Food & Dining</p>
                <button
                  onClick={() => handleQuickDiscovery("Find top-rated vegetarian restaurants near my hotel")}
                  className="w-full text-left p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 hover:bg-[#168AAD]/10 dark:hover:bg-[#168AAD]/20 hover:text-[#168AAD] dark:hover:text-[#76C7E8] transition-all truncate"
                >
                  "Find top-rated veg restaurants near my hotel"
                </button>
                <button
                  onClick={() => handleQuickDiscovery("Recommend cozy cafes with good view and Wi-Fi")}
                  className="w-full text-left p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 hover:bg-[#168AAD]/10 dark:hover:bg-[#168AAD]/20 hover:text-[#168AAD] dark:hover:text-[#76C7E8] transition-all truncate mt-1"
                >
                  "Recommend cozy cafes with Wi-Fi"
                </button>
              </div>

              <div className="group pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[10px] font-bold text-slate-400 mb-1">🏨 Stays & Accommodation</p>
                <button
                  onClick={() => handleQuickDiscovery("Find budget stays near Mahabaleshwar under ₹3,500")}
                  className="w-full text-left p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 hover:bg-[#168AAD]/10 dark:hover:bg-[#168AAD]/20 hover:text-[#168AAD] dark:hover:text-[#76C7E8] transition-all truncate"
                >
                  "Find budget stays under ₹3,500/night"
                </button>
              </div>

              <div className="group pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[10px] font-bold text-slate-400 mb-1">⚡ Dynamic Changes</p>
                <button
                  onClick={() => handleQuickDiscovery("Add Panchgani as a stop in our journey")}
                  className="w-full text-left p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 hover:bg-[#168AAD]/10 dark:hover:bg-[#168AAD]/20 hover:text-[#168AAD] dark:hover:text-[#76C7E8] transition-all truncate"
                >
                  "Add Panchgani as a stop in our journey"
                </button>
                <button
                  onClick={() => handleQuickDiscovery("Change tomorrow's itinerary because of rain forecast")}
                  className="w-full text-left p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 hover:bg-[#168AAD]/10 dark:hover:bg-[#168AAD]/20 hover:text-[#168AAD] dark:hover:text-[#76C7E8] transition-all truncate mt-1"
                >
                  "Change tomorrow's itinerary because of rain"
                </button>
              </div>

              <div className="group pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[10px] font-bold text-slate-400 mb-1">⛽ Route & Facilities</p>
                <button
                  onClick={() => handleQuickDiscovery("Show petrol pumps and EV stations on our route")}
                  className="w-full text-left p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 hover:bg-[#168AAD]/10 dark:hover:bg-[#168AAD]/20 hover:text-[#168AAD] dark:hover:text-[#76C7E8] transition-all truncate"
                >
                  "Show petrol pumps and EV stations"
                </button>
                <button
                  onClick={() => handleQuickDiscovery("Find nearest 24/7 hospital and emergency helpline")}
                  className="w-full text-left p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 hover:bg-[#168AAD]/10 dark:hover:bg-[#168AAD]/20 hover:text-[#168AAD] dark:hover:text-[#76C7E8] transition-all truncate mt-1"
                >
                  "Find nearest 24/7 hospital & helpline"
                </button>
              </div>
            </div>

            {/* 10 Agent Mesh Indicator */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span>10 Agent Mesh Online</span>
              </span>
              <span className="font-mono text-[10px] text-slate-500">v2.4-mesh</span>
            </div>
          </div>
        </aside>

        {/* CENTER COLUMN: Chat Feed & Voice Station (6 cols on lg) */}
        <main className="col-span-1 lg:col-span-6 flex flex-col bg-white dark:bg-[#0C1B2A] rounded-3xl border border-slate-200 dark:border-slate-800/80 shadow-soft overflow-hidden h-[750px] relative">
          
          {/* Active Agent Live Pulse Bar */}
          {activeAgentTrace && activeAgentTrace.length > 0 && (
            <div className="px-4 py-2 bg-gradient-to-r from-slate-100 via-[#168AAD]/10 to-slate-100 dark:from-slate-900 dark:via-[#168AAD]/20 dark:to-slate-900 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs overflow-x-auto">
              <div className="flex items-center gap-2 shrink-0">
                <Activity className="w-3.5 h-3.5 text-[#168AAD] animate-pulse" />
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Active Mesh:</span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-600 dark:text-slate-300">
                {activeAgentTrace.slice(0, 3).map((tr, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold"
                  >
                    {tr.agent}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Chat Message Feed */}
          <div
            ref={chatScrollRef}
            className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-5 scroll-smooth"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === "user" ? "items-end" : "items-start"
                }`}
              >
                {/* Message Header (Avatar + Name + Timestamp) */}
                <div className="flex items-center gap-2 mb-1 text-[11px] text-slate-400 px-1">
                  {msg.sender === "assistant" ? (
                    <>
                      <div className="w-5 h-5 rounded-lg bg-[#168AAD] text-white flex items-center justify-center">
                        <Bot className="w-3 h-3" />
                      </div>
                      <span className="font-semibold text-slate-600 dark:text-slate-300">TravelMate Companion</span>
                      <span>•</span>
                      <span>{msg.time}</span>
                    </>
                  ) : (
                    <>
                      <span>{msg.time}</span>
                      <span>•</span>
                      <span className="font-semibold text-slate-600 dark:text-slate-300">You</span>
                      <div className="w-5 h-5 rounded-lg bg-slate-700 text-white flex items-center justify-center">
                        <User className="w-3 h-3" />
                      </div>
                    </>
                  )}
                </div>

                {/* Message Bubble */}
                <div
                  className={`max-w-[90%] sm:max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs ${
                    msg.sender === "user"
                      ? "bg-gradient-to-r from-[#168AAD] to-[#102A43] text-white rounded-tr-none font-medium"
                      : "bg-slate-100 dark:bg-slate-900/90 text-slate-800 dark:text-slate-100 rounded-tl-none border border-slate-200/80 dark:border-slate-800"
                  }`}
                >
                  {/* Markdown formatted content */}
                  <div className="whitespace-pre-wrap space-y-1">
                    {msg.text.split("\n").map((line, idx) => {
                      const renderInline = (text: string) =>
                        text.split(/(\*\*.*?\*\*)/g).map((part, pIdx) =>
                          part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
                            <strong key={pIdx} className="font-bold">
                              {part.slice(2, -2)}
                            </strong>
                          ) : (
                            <React.Fragment key={pIdx}>{part}</React.Fragment>
                          )
                        );

                      if (line.startsWith("•") || line.startsWith("-")) {
                        return (
                          <div key={idx} className="flex items-start gap-2 ml-1">
                            <span className="text-[#168AAD] mt-1">•</span>
                            <span>{renderInline(line.replace(/^[•\-]\s*/, ""))}</span>
                          </div>
                        );
                      }
                      return <p key={idx}>{renderInline(line)}</p>;
                    })}
                  </div>

                  {/* Speech button on assistant messages */}
                  {msg.sender === "assistant" && (
                    <div className="mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between">
                      <button
                        onClick={() => speakText(msg.text)}
                        className="text-[11px] text-slate-500 hover:text-[#168AAD] dark:hover:text-[#76C7E8] flex items-center gap-1 transition-colors"
                        title="Read message aloud"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Listen</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Render Structured Interactive Cards */}
                {msg.cards && msg.cards.length > 0 && (
                  <div className="w-full mt-3 space-y-3">
                    {msg.cards.map((card, idx) => (
                      <div key={idx}>
                        {renderCompanionCard(
                          card,
                          handleQuickDiscovery,
                          handleConfirmAction,
                          handleCancelAction,
                          processingActionId
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Render Follow-up Suggestion Chips */}
                {msg.follow_ups && msg.follow_ups.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2.5 max-w-[90%]">
                    {msg.follow_ups.map((chip, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleQuickDiscovery(chip)}
                        className="text-xs px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800/80 hover:bg-[#168AAD]/15 dark:hover:bg-[#168AAD]/25 text-slate-700 dark:text-slate-300 hover:text-[#168AAD] dark:hover:text-[#76C7E8] border border-slate-200 dark:border-slate-700 transition-all font-medium flex items-center gap-1 group"
                      >
                        <span>{chip}</span>
                        <ChevronRight className="w-3 h-3 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {/* Loading / Agent Mesh Thinking Indicator */}
            {loading && (
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-xl bg-[#168AAD] text-white flex items-center justify-center animate-pulse">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-slate-100 dark:bg-slate-900 p-3.5 rounded-2xl rounded-tl-none border border-slate-200 dark:border-slate-800 flex items-center gap-3">
                  <div className="flex space-x-1.5">
                    <div className="w-2 h-2 rounded-full bg-[#168AAD] animate-bounce" />
                    <div className="w-2 h-2 rounded-full bg-[#76C7E8] animate-bounce [animation-delay:0.2s]" />
                    <div className="w-2 h-2 rounded-full bg-[#FF9F43] animate-bounce [animation-delay:0.4s]" />
                  </div>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Agent Mesh is collaborating...
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Voice Listening Pulse Bar */}
          {isListening && (
            <div className="bg-gradient-to-r from-emerald-500/10 via-teal-500/20 to-emerald-500/10 border-t border-emerald-500/30 px-4 py-2.5 flex items-center justify-between animate-pulse">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                <span>Listening... speak naturally in English or Hindi</span>
              </div>
              <button
                onClick={toggleVoiceInput}
                className="px-2.5 py-1 rounded-lg bg-emerald-500 text-white text-[11px] font-bold hover:bg-emerald-600 transition-all"
              >
                Done Speaking
              </button>
            </div>
          )}

          {/* Chat Input & Mic Bar */}
          <div className="p-3 sm:p-4 bg-slate-50 dark:bg-[#07131F] border-t border-slate-200 dark:border-slate-800">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              {/* Voice Mic Button */}
              <button
                type="button"
                onClick={toggleVoiceInput}
                className={`p-3 rounded-2xl transition-all relative shrink-0 ${
                  isListening
                    ? "bg-rose-500 text-white ring-4 ring-rose-500/20 animate-pulse"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-[#168AAD] hover:text-white"
                }`}
                title={isListening ? "Listening... click to stop" : "Speak to TravelMate AI"}
              >
                {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              {/* Text Input */}
              <input
                type="text"
                value={inputMsg}
                onChange={(e) => setInputMsg(e.target.value)}
                placeholder={
                  isListening
                    ? "Listening to voice input..."
                    : "Ask places to eat, stays, route changes, or budget info..."
                }
                className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm focus:outline-hidden focus:ring-2 focus:ring-[#168AAD] text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
              />

              {/* Send Button */}
              <button
                type="submit"
                disabled={!inputMsg.trim() || loading}
                className="p-3 rounded-2xl bg-[#168AAD] hover:bg-[#102A43] disabled:opacity-40 disabled:hover:bg-[#168AAD] text-white transition-all shadow-md shadow-[#168AAD]/30 shrink-0"
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          </div>
        </main>

        {/* RIGHT SIDEBAR: Live Active Trip Dashboard & Quick Discover (3 cols) */}
        <aside className="col-span-1 lg:col-span-3 space-y-4">
          
          {/* Active Trip Overview Card */}
          <div className="bg-white dark:bg-[#0C1B2A] rounded-2xl p-4 border border-slate-200 dark:border-slate-800/80 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Active Trip Sync
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 font-bold border border-emerald-500/20">
                LIVE
              </span>
            </div>

            {currentPlan ? (
              <div>
                <div className="relative rounded-xl overflow-hidden mb-3 aspect-16/9 bg-slate-200 dark:bg-slate-800">
                  <img
                    src={
                      currentPlan.selected_destination.image_url ||
                      "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=600&q=80"
                    }
                    alt={currentPlan.selected_destination.name}
                    className="w-full h-full object-cover"
                    onError={(e: any) => {
                      e.target.src =
                        "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=600&q=80";
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-3">
                    <p className="text-white font-bold text-base leading-tight">
                      {currentPlan.selected_destination.name}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                  <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                    <p className="text-[10px] text-slate-400 font-semibold">Travelers</p>
                    <p className="font-bold flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#168AAD]" />
                      {currentPlan.user_requirements.num_travellers || 2} Pax
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                    <p className="text-[10px] text-slate-400 font-semibold">Transport</p>
                    <p className="font-bold capitalize flex items-center gap-1">
                      <Car className="w-3.5 h-3.5 text-[#FF9F43]" />
                      {(currentPlan.user_requirements as any)?.travel_mode || currentPlan.user_requirements?.preferred_transport || "Car"}
                    </p>
                  </div>
                </div>

                {/* Live Budget Utilization */}
                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400 font-medium">Budget Spent:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      ₹{totalEstCost.toLocaleString()} / ₹{totalBudget.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        budgetUtilization > 95
                          ? "bg-rose-500"
                          : budgetUtilization > 75
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${budgetUtilization}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>{budgetUtilization}% utilized</span>
                    <span>₹{Math.max(0, totalBudget - totalEstCost).toLocaleString()} surplus</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-6">
                <Compass className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2 animate-spin-slow" />
                <p className="text-xs text-slate-400">No active journey selected</p>
                <button
                  onClick={() => setActiveTab("planner")}
                  className="mt-3 px-3 py-1.5 rounded-lg bg-[#168AAD] text-white text-xs font-semibold"
                >
                  Create Journey
                </button>
              </div>
            )}
          </div>

          {/* Active Hotel Snapshot */}
          {activeHotel && (
            <div className="bg-white dark:bg-[#0C1B2A] rounded-2xl p-4 border border-slate-200 dark:border-slate-800/80 shadow-xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                Selected Accommodation
              </span>
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200">
                    {activeHotel.name}
                  </h4>
                  <div className="flex items-center gap-1 text-[11px] text-amber-500 mt-0.5">
                    <Star className="w-3 h-3 fill-amber-400" />
                    <span className="font-semibold">{activeHotel.rating || 4.5}</span>
                    <span className="text-slate-400">• ₹{activeHotel.price_per_night_inr?.toLocaleString()}/night</span>
                  </div>
                </div>
                <Hotel className="w-5 h-5 text-[#168AAD] shrink-0" />
              </div>
              <div className="flex flex-wrap gap-1 mt-2.5">
                {(activeHotel.amenities || ["Wi-Fi", "Pool"]).slice(0, 3).map((am, i) => (
                  <span
                    key={i}
                    className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                  >
                    {am}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Quick Action Dispatchers */}
          <div className="bg-white dark:bg-[#0C1B2A] rounded-2xl p-4 border border-slate-200 dark:border-slate-800/80 shadow-xs">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
              Quick Discovery
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => handleQuickDiscovery("Find top-rated restaurants near my hotel")}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 hover:bg-[#168AAD]/10 dark:hover:bg-[#168AAD]/20 border border-slate-100 dark:border-slate-800 flex flex-col items-center gap-1 transition-all text-center"
              >
                <Utensils className="w-4 h-4 text-orange-500" />
                <span className="font-semibold text-slate-700 dark:text-slate-200">Nearby Food</span>
              </button>

              <button
                onClick={() => handleQuickDiscovery("Find hotels and stays near my destination")}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 hover:bg-[#168AAD]/10 dark:hover:bg-[#168AAD]/20 border border-slate-100 dark:border-slate-800 flex flex-col items-center gap-1 transition-all text-center"
              >
                <Hotel className="w-4 h-4 text-[#168AAD]" />
                <span className="font-semibold text-slate-700 dark:text-slate-200">Find Stays</span>
              </button>

              <button
                onClick={() => handleQuickDiscovery("Show petrol pumps and EV chargers along our route")}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 hover:bg-[#168AAD]/10 dark:hover:bg-[#168AAD]/20 border border-slate-100 dark:border-slate-800 flex flex-col items-center gap-1 transition-all text-center"
              >
                <Fuel className="w-4 h-4 text-emerald-500" />
                <span className="font-semibold text-slate-700 dark:text-slate-200">Fuel & EV</span>
              </button>

              <button
                onClick={() => handleQuickDiscovery("Find nearest 24/7 hospitals and emergency numbers")}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 hover:bg-[#168AAD]/10 dark:hover:bg-[#168AAD]/20 border border-slate-100 dark:border-slate-800 flex flex-col items-center gap-1 transition-all text-center"
              >
                <Hospital className="w-4 h-4 text-rose-500" />
                <span className="font-semibold text-slate-700 dark:text-slate-200">Hospitals</span>
              </button>
            </div>

            {/* Jump to Replanning or 3D Digital Twin */}
            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
              <button
                onClick={() => setActiveTab("command-center")}
                className="w-full flex items-center justify-between p-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
              >
                <span className="flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-[#168AAD]" />
                  <span>Replanning Command Center</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                onClick={() => setActiveTab("digital-twin")}
                className="w-full flex items-center justify-between p-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
              >
                <span className="flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-[#FF9F43]" />
                  <span>3D Digital Twin View</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

// Render Helper for Structured Interactive Cards
function renderCompanionCard(
  card: CompanionCard,
  onQuickAction: (p: string) => void,
  onConfirm: (actionId: string) => void,
  onCancel: (actionId: string) => void,
  processingActionId: string | null
) {
  switch (card.card_type) {
    case "restaurant":
      return (
        <div className="bg-white dark:bg-[#07131F] rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 shadow-xs hover:border-[#168AAD]/40 transition-all flex flex-col sm:flex-row gap-3">
          <div className="w-full sm:w-28 h-24 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0">
            <img
              src={card.image_url || "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=300&q=80"}
              alt={card.title}
              className="w-full h-full object-cover"
              onError={(e: any) => {
                e.target.src = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=300&q=80";
              }}
            />
          </div>

          <div className="flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                  {card.title}
                </h4>
                {card.is_veg_friendly && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-bold shrink-0">
                    Pure Veg
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                <div className="flex items-center gap-1 text-amber-500 font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  <span>{card.rating || 4.5}</span>
                </div>
                <span>({card.reviews_count || 120})</span>
                <span>•</span>
                <span>{card.cuisine_type || "Multi-Cuisine"}</span>
                <span>•</span>
                <span>{card.price_range || "₹600 for two"}</span>
              </div>

              {card.distance && (
                <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                  <Navigation className="w-3 h-3 text-[#168AAD]" />
                  <span>{card.distance} from hotel</span>
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => onQuickAction(`Add restaurant ${card.title} to my journey itinerary`)}
                className="px-3 py-1.5 rounded-xl bg-[#168AAD] hover:bg-[#102A43] text-white text-xs font-semibold transition-all flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to Journey</span>
              </button>
              <button
                onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(card.title + " " + (card.address || ""))}`, "_blank")}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all flex items-center gap-1"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Directions</span>
              </button>
            </div>
          </div>
        </div>
      );

    case "hotel":
      return (
        <div className="bg-white dark:bg-[#07131F] rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 shadow-xs hover:border-[#168AAD]/40 transition-all flex flex-col sm:flex-row gap-3">
          <div className="w-full sm:w-28 h-24 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0">
            <img
              src={card.image_url || "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=300&q=80"}
              alt={card.title}
              className="w-full h-full object-cover"
              onError={(e: any) => {
                e.target.src = "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=300&q=80";
              }}
            />
          </div>

          <div className="flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                  {card.title}
                </h4>
                <div className="text-right">
                  <p className="font-bold text-sm text-[#168AAD] dark:text-[#76C7E8]">
                    ₹{card.price_per_night?.toLocaleString() || "3,500"}
                  </p>
                  <p className="text-[10px] text-slate-400">per night</p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                <div className="flex items-center gap-1 text-amber-500 font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  <span>{card.rating || 4.6}</span>
                </div>
                <span>({card.reviews_count || 340} reviews)</span>
                {card.distance && <span>• {card.distance}</span>}
              </div>

              {card.amenities && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {card.amenities.slice(0, 3).map((am, i) => (
                    <span
                      key={i}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    >
                      {am}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => onQuickAction(`Change our hotel to ${card.title} at ₹${card.price_per_night} per night`)}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#168AAD] to-[#102A43] text-white text-xs font-semibold transition-all flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Choose Stay</span>
              </button>
            </div>
          </div>
        </div>
      );

    case "attraction":
      return (
        <div className="bg-white dark:bg-[#07131F] rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 shadow-xs hover:border-[#168AAD]/40 transition-all flex flex-col sm:flex-row gap-3">
          <div className="w-full sm:w-28 h-24 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0">
            <img
              src={card.image_url || "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=300&q=80"}
              alt={card.title}
              className="w-full h-full object-cover"
              onError={(e: any) => {
                e.target.src = "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=300&q=80";
              }}
            />
          </div>

          <div className="flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                  {card.title}
                </h4>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#168AAD]/10 text-[#168AAD] font-semibold">
                  {card.category || "Sightseeing"}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                <div className="flex items-center gap-1 text-amber-500 font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  <span>{card.rating || 4.7}</span>
                </div>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {card.duration_hours || 2} hrs
                </span>
                <span>•</span>
                <span>Est. ₹{card.estimated_cost || 50}</span>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                {card.description}
              </p>
            </div>

            <div className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => onQuickAction(`Add ${card.title} to our itinerary`)}
                className="px-3 py-1.5 rounded-xl bg-[#168AAD] text-white text-xs font-semibold transition-all flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to Itinerary</span>
              </button>
            </div>
          </div>
        </div>
      );

    case "facility":
      return (
        <div className="bg-white dark:bg-[#07131F] rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 shadow-xs flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
              {card.facility_type === "hospital" ? (
                <Hospital className="w-5 h-5" />
              ) : card.facility_type === "fuel" ? (
                <Fuel className="w-5 h-5 text-emerald-500" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-amber-500" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                  {card.title}
                </h4>
                {card.is_open_24_7 && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-500 font-bold border border-emerald-500/20">
                    24/7 OPEN
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {card.distance} • {card.address}
              </p>
              {card.emergency_helpline && (
                <p className="text-xs font-bold text-rose-500 mt-1 flex items-center gap-1">
                  <Phone className="w-3 h-3" />
                  <span>Helpline: {card.emergency_helpline}</span>
                </p>
              )}
            </div>
          </div>

          <div className="shrink-0 flex flex-col gap-1.5">
            {card.contact_number && (
              <a
                href={`tel:${card.contact_number}`}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 hover:bg-emerald-600 transition-all text-center"
              >
                <Phone className="w-3 h-3" />
                <span>Call</span>
              </a>
            )}
            <button
              onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(card.title + " " + card.address)}`, "_blank")}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold flex items-center gap-1 hover:bg-slate-200 transition-all"
            >
              <Navigation className="w-3 h-3" />
              <span>Route</span>
            </button>
          </div>
        </div>
      );

    case "budget_summary":
      return (
        <div className="bg-white dark:bg-[#07131F] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-emerald-500" />
              <span>Live Journey Budget Breakdown</span>
            </h4>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
              ₹{card.remaining_budget?.toLocaleString()} Surplus
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs mb-3">
            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900">
              <p className="text-[10px] text-slate-400 font-semibold">Total Budget</p>
              <p className="font-bold text-slate-800 dark:text-slate-100">
                ₹{card.total_budget?.toLocaleString()}
              </p>
            </div>
            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900">
              <p className="text-[10px] text-slate-400 font-semibold">Estimated Cost</p>
              <p className="font-bold text-slate-800 dark:text-slate-100">
                ₹{card.total_estimated_cost?.toLocaleString()}
              </p>
            </div>
            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900">
              <p className="text-[10px] text-slate-400 font-semibold">Per Person</p>
              <p className="font-bold text-slate-800 dark:text-slate-100">
                ₹{Math.round((card.total_estimated_cost || 0) / (card.num_travellers || 1)).toLocaleString()}
              </p>
            </div>
            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900">
              <p className="text-[10px] text-slate-400 font-semibold">Travelers</p>
              <p className="font-bold text-slate-800 dark:text-slate-100">
                {card.num_travellers} Pax
              </p>
            </div>
          </div>

          {card.breakdown && (
            <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              {Object.entries(card.breakdown).map(([cat, amount], i) => (
                <div key={i} className="flex justify-between text-slate-500 dark:text-slate-400">
                  <span className="capitalize">{cat.replace(/_/g, " ")}:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    ₹{(amount as number).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      );

    case "action_preview":
      return (
        <div className="bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 dark:from-amber-500/20 dark:via-orange-500/20 dark:to-amber-500/20 rounded-2xl border-2 border-amber-500/40 p-4 shadow-md">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                  Action Preview: {card.title}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Please review the proposed itinerary adjustment before applying
                </p>
              </div>
            </div>

            {card.cost_delta_inr !== undefined && (
              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-xl border ${
                  card.cost_delta_inr > 0
                    ? "bg-rose-500/10 text-rose-600 border-rose-500/30"
                    : "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                }`}
              >
                {card.cost_delta_inr > 0 ? `+₹${card.cost_delta_inr}` : `-₹${Math.abs(card.cost_delta_inr)}`}
              </span>
            )}
          </div>

          {card.details && card.details.length > 0 && (
            <div className="my-3 p-3 rounded-xl bg-white/70 dark:bg-slate-900/70 border border-amber-500/20 text-xs space-y-1">
              {card.details.map((d, i) => (
                <div key={i} className="flex items-start gap-1.5 text-slate-700 dark:text-slate-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
                  <span>{d}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2 pt-2 border-t border-amber-500/20">
            <button
              onClick={() => onConfirm(card.action_id || "")}
              disabled={processingActionId === card.action_id}
              className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-1.5"
            >
              {processingActionId === card.action_id ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Applying to Plan...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Confirm & Apply to Journey</span>
                </>
              )}
            </button>

            <button
              onClick={() => onCancel(card.action_id || "")}
              disabled={processingActionId === card.action_id}
              className="py-2 px-3 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition-all flex items-center justify-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </button>
          </div>
        </div>
      );

    default:
      return null;
  }
}
