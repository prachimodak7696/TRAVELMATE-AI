import React from "react";
import { Compass, Sparkles, Heart, Shield, Cpu, MapPin, Globe, ArrowRight, Mail, Share2 } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useTrip } from "../context/TripContext";

export const Footer: React.FC = () => {
  const { t } = useLanguage();
  const { setActiveTab } = useTrip();

  return (
    <footer className="bg-[#102A43] text-slate-300 border-t border-slate-800 mt-20 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-96 h-96 bg-[#168AAD]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">

          {/* Brand Info & Tagline */}
          <div className="space-y-4 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#168AAD] to-[#76C7E8] flex items-center justify-center text-white font-bold shadow-md shadow-[#168AAD]/30">
                <Compass className="w-5 h-5 animate-spin-slow" />
              </div>
              <span className="font-black text-xl text-white tracking-tight">
                TRAVELMATE AI
              </span>
            </div>
            <p className="text-xs text-[#76C7E8] italic font-medium">
              "Explore More. Plan Less. Let AI Guide Your Journey."
            </p>
            <p className="text-xs text-slate-300 leading-relaxed">
              Autonomous multi-agent travel orchestration powered by LangGraph. Enforces 100% strict budget adherence, 3D WebGL terrain preview, and real-time weather replanning.
            </p>
            <div className="flex items-center gap-3 pt-2 text-slate-400">
              <span className="p-2 rounded-xl bg-slate-800/80 hover:text-white transition cursor-pointer"><Globe className="w-4 h-4" /></span>
              <span className="p-2 rounded-xl bg-slate-800/80 hover:text-white transition cursor-pointer"><Share2 className="w-4 h-4" /></span>
              <span className="p-2 rounded-xl bg-slate-800/80 hover:text-white transition cursor-pointer"><Mail className="w-4 h-4" /></span>
            </div>
          </div>

          {/* 8 Specialized Agents */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-[#168AAD]" />
              Multi-Agent Mesh
            </h4>
            <ul className="text-xs space-y-1.5 text-slate-400">
              <li className="hover:text-slate-200 transition">• Preference Agent</li>
              <li className="hover:text-slate-200 transition">• Destination Agent</li>
              <li className="hover:text-slate-200 transition">• Budget Agent</li>
              <li className="hover:text-slate-200 transition">• Transport Agent</li>
              <li className="hover:text-slate-200 transition">• Hotel Agent</li>
              <li className="hover:text-slate-200 transition">• Weather & Safety Agent</li>
              <li className="hover:text-slate-200 transition">• Itinerary Agent</li>
              <li className="hover:text-slate-200 transition">• Optimization Agent</li>
            </ul>
          </div>

          {/* Quick Navigation Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#FF9F43]" />
              Explore Platform
            </h4>
            <ul className="text-xs space-y-2 text-slate-400">
              <li>
                <button onClick={() => setActiveTab("home")} className="hover:text-white transition cursor-pointer">
                  → Home & Search
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab("planner")} className="hover:text-white transition cursor-pointer">
                  → AI Trip Planner Wizard
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab("digital-twin")} className="hover:text-white transition cursor-pointer">
                  → 3D WebGL Digital Twin
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab("smart-tourism")} className="hover:text-white transition cursor-pointer">
                  → Smart Tourism Hub (AI 2.0)
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab("expenses")} className="hover:text-white transition cursor-pointer">
                  → Splitwise Expense Splitter
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab("safety")} className="hover:text-white transition cursor-pointer">
                  → 24x7 Safety Radar & SOS
                </button>
              </li>
            </ul>
          </div>

          {/* Architecture & Tech Stack */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#52B69A]" />
              Engineering Core
            </h4>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-cyan-200 border border-slate-700 font-semibold">LangGraph State Machine</span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 border border-slate-700 font-semibold">FastAPI Backend</span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 border border-slate-700 font-semibold">React 19 + TypeScript</span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 border border-slate-700 font-semibold">Three.js WebGL</span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 border border-slate-700 font-semibold">Tailwind CSS</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed pt-1">
              Supports English, Marathi (मराठी), and Hindi (हिन्दी) natively with Dark Mode & offline JSON fallback.
            </p>
          </div>

        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>© 2026 TRAVELMATE AI. All rights reserved.</p>
          <div className="flex items-center gap-4 text-[11px]">
            <span>Privacy Policy</span>
            <span>•</span>
            <span>Terms of Service</span>
            <span>•</span>
            <span className="text-[#76C7E8] font-bold">Autonomous LangGraph 8-Agent Mesh</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
