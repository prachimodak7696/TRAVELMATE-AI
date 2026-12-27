import React, { useState } from "react";
import { useTrip } from "../context/TripContext";
import { useTheme } from "../context/ThemeContext";
import { useLanguage, Language } from "../context/LanguageContext";
import {
  Compass,
  MapPin,
  Calendar,
  DollarSign,
  Navigation,
  Bot,
  Bookmark,
  RefreshCw,
  Layers,
  Database,
  Sparkles,
  Box,
  Users,
  ShieldAlert,
  Sun,
  Moon,
  Globe,
  Check,
  Zap,
  Menu,
  X,
  Plane,
  Sliders,
  Activity,
  ChevronDown,
  LogIn,
  LogOut,
  UserCheck
} from "lucide-react";

export const Navbar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    currentPlan,
    health,
    setReplanModalOpen,
    replanningNotifications,
    authUser,
    setAuthModalOpen,
    logout
  } = useTrip();

  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const navItems = [
    { id: "home", label: "Home", icon: Compass },
    { id: "planner", label: "Plan a Trip", icon: Sparkles },
    { id: "command-center", label: "Command Center", icon: Activity, badge: replanningNotifications?.length > 0 ? `${replanningNotifications.length}` : "LIVE" },
    { id: "journey-studio", label: "Build Journey", icon: Sliders, badge: "NEW" },
    { id: "destinations", label: "Destinations", icon: MapPin },
    { id: "itinerary", label: "Itinerary", icon: Calendar, badge: currentPlan ? `${currentPlan.itinerary.length}d` : undefined },
    { id: "digital-twin", label: "3D Digital Twin", icon: Box, badge: "3D" },
    { id: "smart-tourism", label: "Smart Tourism", icon: Zap, badge: "AI 2.0" },
    { id: "budget", label: "Budget & What-If", icon: DollarSign },
    { id: "expenses", label: "Expenses", icon: Users },
    { id: "safety", label: "Safety", icon: ShieldAlert },
    { id: "companion", label: "Travel Companion", icon: Bot, badge: "VOICE" },
    { id: "saved", label: "Saved", icon: Bookmark },
  ];

  const languages: { code: Language; name: string; nativeName: string }[] = [
    { code: "en", name: "English", nativeName: "English" },
    { code: "mr", name: "Marathi", nativeName: "मराठी" },
    { code: "hi", name: "Hindi", nativeName: "हिन्दी" }
  ];

  const handleNavClick = (tabId: string) => {
    setActiveTab(tabId);
    setMobileDrawerOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 glass-nav shadow-soft dark:bg-[#0b1928]/95 dark:border-b dark:border-slate-800 transition-colors">
      <div className="max-w-screen-2xl mx-auto px-3 sm:px-6">
        <div className="flex items-center justify-between gap-2 sm:gap-3 h-16">

          {/* Logo & Brand */}
          <div
            onClick={() => handleNavClick("home")}
            className="flex items-center gap-2 sm:gap-3 cursor-pointer group shrink-0 min-w-0"
          >
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-[#168AAD] to-[#76C7E8] flex items-center justify-center text-white shadow-md shadow-[#168AAD]/30 group-hover:scale-105 transition-transform shrink-0">
              <Compass className="w-5 h-5 sm:w-6 sm:h-6 animate-spin-slow" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-black text-sm sm:text-lg tracking-tight bg-gradient-to-r from-[#102A43] via-[#168AAD] to-[#FF9F43] dark:from-white dark:via-[#76C7E8] dark:to-[#FF9F43] bg-clip-text text-transparent whitespace-nowrap">
                  TRAVELMATE AI
                </span>
                <span className="text-[9px] uppercase font-extrabold tracking-widest px-2 py-0.5 rounded-full bg-[#168AAD]/15 text-[#168AAD] dark:text-[#76C7E8] border border-[#168AAD]/30 hidden md:inline whitespace-nowrap">
                  8 AGENTS
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium hidden xl:block whitespace-nowrap">
                Explore More. Plan Less. Let AI Guide Your Journey.
              </p>
            </div>
          </div>

          {/* Desktop Navigation Links (5 Primary + Overflow "More" menu so 1280px–1600px never overlaps) */}
          <nav className="hidden lg:flex items-center justify-center gap-1 min-w-0 flex-1">
            {navItems.slice(0, 5).map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`relative flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${isActive
                    ? "text-[#168AAD] dark:text-[#76C7E8] bg-[#168AAD]/10 dark:bg-[#76C7E8]/10 shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/70"
                    }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-[#168AAD] dark:text-[#76C7E8]" : "text-slate-400"}`} />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="text-[9px] font-black px-1.5 py-0.2 rounded-full bg-[#FF9F43] text-[#102A43] hidden xl:inline">
                      {item.badge}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-[#168AAD] dark:bg-[#76C7E8] rounded-full" />
                  )}
                </button>
              );
            })}

            {/* More Dropdown for Secondary Tools */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreMenuOpen(!moreMenuOpen)}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${navItems.slice(5).some((i) => i.id === activeTab)
                  ? "text-[#168AAD] dark:text-[#76C7E8] bg-[#168AAD]/10 dark:bg-[#76C7E8]/10"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
              >
                <span>More</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {moreMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-[#102A43] shadow-floating border border-slate-200 dark:border-slate-700 py-1.5 z-50"
                  onMouseLeave={() => setMoreMenuOpen(false)}
                >
                  {navItems.slice(5).map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          handleNavClick(item.id);
                          setMoreMenuOpen(false);
                        }}
                        className={`w-full text-left px-3.5 py-2 text-xs font-bold flex items-center justify-between transition cursor-pointer ${isActive
                          ? "bg-[#168AAD]/10 text-[#168AAD] dark:text-[#76C7E8]"
                          : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                          }`}
                      >
                        <span className="flex items-center gap-2">
                          <Icon className="w-3.5 h-3.5" />
                          {item.label}
                        </span>
                        {item.badge && (
                          <span className="text-[9px] font-black px-1.5 py-0.2 rounded-full bg-[#FF9F43] text-[#102A43]">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          {/* Right Action Bar */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">

            {/* Quick Replan Trigger (Visible when trip loaded) */}
            {currentPlan && (
              <button
                onClick={() => setReplanModalOpen(true)}
                className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#168AAD] to-[#102A43] hover:from-[#1a9dc5] hover:to-[#163757] text-white shadow-xs transition cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5 animate-spin-slow" />
                <span>Replan</span>
              </button>
            )}

            {/* Language Selector Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen(!langMenuOpen)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold transition cursor-pointer border border-slate-200 dark:border-slate-700"
                title="Change Language (English, मराठी, हिन्दी)"
              >
                <Globe className="w-3.5 h-3.5 text-[#168AAD] dark:text-[#76C7E8]" />
                <span className="uppercase">{language}</span>
              </button>

              {langMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-36 rounded-2xl bg-white dark:bg-[#102A43] shadow-floating border border-slate-200 dark:border-slate-700 py-1.5 z-50 animate-fade-in"
                  onMouseLeave={() => setLangMenuOpen(false)}
                >
                  <div className="px-3 py-1 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                    Language
                  </div>
                  {languages.map((l) => (
                    <button
                      key={l.code}
                      onClick={() => {
                        setLanguage(l.code);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between transition cursor-pointer ${language === l.code
                        ? "bg-[#168AAD]/10 text-[#168AAD] dark:text-[#76C7E8] font-bold"
                        : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        }`}
                    >
                      <span>{l.nativeName}</span>
                      {language === l.code && <Check className="w-3.5 h-3.5 text-[#168AAD] dark:text-[#76C7E8]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-amber-400 border border-slate-200 dark:border-slate-700 transition cursor-pointer"
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400 transition-transform rotate-0 hover:rotate-90 duration-300" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700 transition-transform rotate-0 hover:-rotate-12 duration-300" />
              )}
            </button>

            {/* Auth Sign In / User Account Control */}
            {authUser ? (
              <div className="hidden sm:flex items-center gap-1.5 pl-2 pr-1 py-1 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800">
                <UserCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span className="text-xs font-bold text-slate-800 dark:text-teal-200 max-w-[90px] truncate">
                  {authUser.name.split(" ")[0]}
                </span>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="p-1 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/50 text-slate-500 hover:text-rose-600 transition cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                aria-label="Sign In"
                title="Sign In"
                className="flex items-center gap-1.5 p-2 sm:px-2.5 sm:py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold border border-slate-200 dark:border-slate-700 transition cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 text-[#168AAD]" />
                <span className="hidden sm:inline">Sign In</span>
              </button>
            )}

            {/* Mobile Hamburger Drawer Button */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(!mobileDrawerOpen)}
              className="lg:hidden p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer"
              title="Toggle Menu"
            >
              {mobileDrawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

          </div>

        </div>
      </div>

      {/* Mobile Drawer Menu Sheet */}
      {mobileDrawerOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1928] px-4 py-4 space-y-2 animate-fade-in shadow-floating">
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`flex items-center gap-2 p-2.5 rounded-xl text-xs font-bold transition text-left cursor-pointer ${isActive
                    ? "bg-[#168AAD] text-white shadow-xs"
                    : "bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="truncate">{item.label}</span>
                  {item.badge && (
                    <span className="ml-auto text-[9px] font-black px-1.5 py-0.2 rounded-full bg-[#FF9F43] text-[#102A43]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            {authUser ? (
              <>
                <span className="text-xs font-bold text-teal-600 dark:text-teal-300">
                  Signed in as {authUser.name}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileDrawerOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950 text-rose-600 text-xs font-bold"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthModalOpen(true);
                  setMobileDrawerOpen(false);
                }}
                className="w-full py-2 rounded-xl bg-[#168AAD] text-white text-xs font-bold"
              >
                Sign In / Create Account
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
