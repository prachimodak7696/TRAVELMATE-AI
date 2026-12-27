import React, { useState, useEffect, useRef } from "react";
import { useTrip } from "../context/TripContext";
import { chatAssistant } from "../services/api";
import {
  Bot,
  Send,
  Sparkles,
  User,
  CheckCircle2,
  ArrowRight,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Compass,
  DollarSign,
  MapPin,
  Route,
  Zap,
  Activity
} from "lucide-react";

interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  time: string;
  planUpdated?: boolean;
}

export const AssistantView: React.FC = () => {
  const { currentPlan, replanCurrentTrip, setActiveTab, setReplanModalOpen } = useTrip();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "msg_init",
      sender: "assistant",
      text: currentPlan
        ? `Hello! I'm your TRAVELMATE AI Companion. I'm actively synced with your **${currentPlan.selected_destination.name}** itinerary for ${currentPlan.user_requirements.num_travellers || 2} travelers (Budget: ₹${currentPlan.budget_breakdown.user_budget_inr.toLocaleString()}). You can talk to me via voice or text to adjust budgets, swap attractions, re-route for rain, or ask for local food advice!`
        : "Hello! I am TRAVELMATE AI. Please generate a travel plan on the Planner Dashboard, or ask me any question to discover amazing destinations!",
      time: "Just now"
    }
  ]);

  const [inputMsg, setInputMsg] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  // Setup Web Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-IN';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputMsg(transcript);
        setIsListening(false);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const toggleVoiceInput = () => {
    if (!recognitionRef.current) {
      alert("Voice input is not supported by your current browser. Please use Chrome or Edge.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const speakText = (id: string, text: string) => {
    if (!('speechSynthesis' in window)) return;

    if (speakingId === id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = text.replace(/[*_#`]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onend = () => {
      setSpeakingId(null);
    };

    utterance.onerror = () => {
      setSpeakingId(null);
    };

    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  };

  const quickPrompts = [
    "Reduce total budget by ₹3,000",
    "Find nearby strawberry cream spots at sunset",
    "Replace Arthur's Seat with Mapro chocolate factory due to rain",
    "Add one extra day for Pratapgad trekking",
    "Switch transport to private AC Cab from Pune",
    "How do we split expenses among 5 friends?"
  ];

  const handleSend = async (textToSend?: string) => {
    const query = textToSend || inputMsg;
    if (!query.trim()) return;

    const userEntry: ChatMessage = {
      id: `msg_${Date.now()}_u`,
      sender: "user",
      text: query,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userEntry]);
    setInputMsg("");
    setLoading(true);

    try {
      const res = await chatAssistant(query, currentPlan || ({} as any));
      const botEntry: ChatMessage = {
        id: `msg_${Date.now()}_b`,
        sender: "assistant",
        text: res.reply,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        planUpdated: res.plan_updated
      };
      setMessages((prev) => [...prev, botEntry]);

      if (res.plan_updated && res.updated_plan) {
        replanCurrentTrip("assistant_mutation", res.updated_plan);
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg_${Date.now()}_err`,
          sender: "assistant",
          text: `I encountered an issue connecting to the multi-agent mesh: ${err.message}`,
          time: "Now"
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#168AAD]/10 text-[#168AAD] dark:text-[#76C7E8] text-xs font-bold mb-2">
            <Bot className="w-3.5 h-3.5" />
            <span>Voice & Text AI Travel Concierge</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            AI Travel Assistant
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Voice and conversational interface connected to the active LangGraph trip state.
          </p>
        </div>

        {currentPlan && (
          <button
            onClick={() => setActiveTab("itinerary")}
            className="px-4 py-2 rounded-xl bg-[#168AAD] hover:bg-[#102A43] text-white font-bold text-xs transition cursor-pointer flex items-center gap-1.5 shadow-xs"
          >
            <span>View Updated Itinerary</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* 3 Prominent Quick Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          onClick={() => {
            if (currentPlan) {
              setReplanModalOpen(true);
            } else {
              handleSend("I would like to change my budget to ₹18,000");
            }
          }}
          className="p-3.5 rounded-2xl bg-white dark:bg-[#102A43] border border-slate-200/80 dark:border-slate-800 shadow-soft hover:shadow-premium text-left transition flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <DollarSign className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-extrabold text-xs text-slate-900 dark:text-white">Change My Budget</h4>
            <p className="text-[10px] text-slate-500">Fine-tune target caps</p>
          </div>
        </button>

        <button
          onClick={() => handleSend("Find top nearby viewpoints and hidden gems")}
          className="p-3.5 rounded-2xl bg-white dark:bg-[#102A43] border border-slate-200/80 dark:border-slate-800 shadow-soft hover:shadow-premium text-left transition flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-[#168AAD]/15 text-[#168AAD] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-extrabold text-xs text-slate-900 dark:text-white">Find Nearby Attractions</h4>
            <p className="text-[10px] text-slate-500">Query top attractions</p>
          </div>
        </button>

        <button
          onClick={() => {
            if (currentPlan) {
              replanCurrentTrip("route_opt", {});
            } else {
              handleSend("Optimize my itinerary routes to reduce travel time");
            }
          }}
          className="p-3.5 rounded-2xl bg-white dark:bg-[#102A43] border border-slate-200/80 dark:border-slate-800 shadow-soft hover:shadow-premium text-left transition flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Route className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-extrabold text-xs text-slate-900 dark:text-white">Optimize My Itinerary</h4>
            <p className="text-[10px] text-slate-500">Cluster travel routes</p>
          </div>
        </button>
      </div>

      {/* Main Chatbot Window */}
      <div className="bg-white dark:bg-[#102A43] rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-premium overflow-hidden flex flex-col h-[560px]">

        {/* Chat Messages Area */}
        <div ref={chatScrollRef} className="flex-1 p-6 overflow-y-auto space-y-4 custom-scrollbar">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex items-start gap-3 ${
                m.sender === "user" ? "flex-row-reverse" : "flex-row"
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold text-xs shadow-xs ${
                  m.sender === "user"
                    ? "bg-[#168AAD] text-white"
                    : "bg-gradient-to-tr from-[#102A43] to-[#168AAD] text-white border border-white/20"
                }`}
              >
                {m.sender === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4 text-[#FF9F43]" />}
              </div>

              {/* Message Bubble */}
              <div
                className={`max-w-[82%] rounded-2xl p-4 text-xs space-y-2 leading-relaxed ${
                  m.sender === "user"
                    ? "bg-[#168AAD] text-white rounded-tr-none shadow-xs"
                    : "bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-800 rounded-tl-none shadow-soft"
                }`}
              >
                <div className="whitespace-pre-line font-medium leading-relaxed">
                  {m.text}
                </div>

                {m.planUpdated && (
                  <div className="pt-2 border-t border-emerald-500/20 flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-lg">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Trip State Mutated & Synchronized in LangGraph</span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 text-[10px] text-slate-400 dark:text-slate-500">
                  <span>{m.time}</span>
                  {m.sender === "assistant" && (
                    <button
                      onClick={() => speakText(m.id, m.text)}
                      className="hover:text-[#168AAD] transition flex items-center gap-1 cursor-pointer"
                      title={speakingId === m.id ? "Stop Speech" : "Listen to Response"}
                    >
                      {speakingId === m.id ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                          <span className="text-rose-500 font-bold">Speaking...</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5 text-slate-400" />
                          <span>Listen</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* Typing Indicator */}
          {loading && (
            <div className="flex items-center gap-2 text-xs font-semibold text-[#168AAD] dark:text-[#76C7E8] bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800 p-3 rounded-2xl w-fit animate-pulse">
              <Activity className="w-4 h-4 animate-spin text-[#168AAD]" />
              <span>Multi-agent mesh is analyzing and updating your itinerary...</span>
            </div>
          )}
        </div>

        {/* Suggested Question Chips */}
        <div className="p-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 overflow-x-auto flex items-center gap-2 custom-scrollbar">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-1">
            Suggested Prompts:
          </span>
          {quickPrompts.map((qp, i) => (
            <button
              key={i}
              onClick={() => handleSend(qp)}
              disabled={loading}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-[#168AAD] text-slate-700 dark:text-slate-300 text-[11px] font-medium whitespace-nowrap transition shadow-xs cursor-pointer shrink-0"
            >
              ⚡ {qp}
            </button>
          ))}
        </div>

        {/* Input Bar with Voice Toggle */}
        <div className="p-4 bg-white dark:bg-[#102A43] border-t border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
          {/* Voice Input Button */}
          <button
            type="button"
            onClick={toggleVoiceInput}
            disabled={loading}
            className={`p-3 rounded-xl border transition flex items-center justify-center cursor-pointer ${
              isListening
                ? 'bg-rose-600 text-white border-rose-500 animate-pulse'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:text-slate-900'
            }`}
            title={isListening ? "Listening... click to stop" : "Click to speak via voice input"}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            type="text"
            value={inputMsg}
            onChange={(e) => setInputMsg(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder={
              isListening
                ? "Listening to voice input..."
                : currentPlan
                ? "Ask anything or request trip changes (e.g. 'Reduce budget by 2k', 'Swap hotel')..."
                : "Ask any question or describe where you'd like to travel..."
            }
            disabled={loading}
            className="flex-1 px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-[#168AAD] text-xs font-semibold text-slate-900 dark:text-white placeholder-slate-400"
          />

          <button
            onClick={() => handleSend()}
            disabled={loading || !inputMsg.trim()}
            className="px-5 py-3 rounded-xl bg-[#168AAD] hover:bg-[#102A43] text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <span>Send</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>
    </div>
  );
};
