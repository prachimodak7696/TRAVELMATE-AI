import React from "react";
import { TripProvider, useTrip } from "./context/TripContext";
import { ThemeProvider } from "./context/ThemeContext";
import { LanguageProvider } from "./context/LanguageContext";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { ReplanningModal } from "./components/ReplanningModal";
import { AuthModal } from "./components/AuthModal";
import { LandingPage } from "./pages/LandingPage";
import { PlannerDashboard } from "./pages/PlannerDashboard";
import { DestinationsView } from "./pages/DestinationsView";
import { ItineraryView } from "./pages/ItineraryView";
import { BudgetView } from "./pages/BudgetView";
import { MapView } from "./pages/MapView";
import { TravelCompanionView } from "./pages/TravelCompanionView";
import { SavedTripsView } from "./pages/SavedTripsView";
import { DigitalTwinView } from "./pages/DigitalTwinView";
import { ExpenseSplitterView } from "./pages/ExpenseSplitterView";
import { SafetyAssistantView } from "./pages/SafetyAssistantView";
import { SmartTourismView } from "./pages/SmartTourismView";
import { BuildMyJourneyView } from "./pages/BuildMyJourneyView";
import { JourneyCommandCenter } from "./pages/JourneyCommandCenter";
import { CheckCircle2, AlertCircle } from "lucide-react";

const AppContent: React.FC = () => {
  const { activeTab, notification } = useTrip();

  const renderActiveTab = () => {
    switch (activeTab) {
      case "home":
        return <LandingPage />;
      case "planner":
        return <PlannerDashboard />;
      case "build-journey":
      case "journey-studio":
        return <BuildMyJourneyView />;
      case "command-center":
      case "replanning":
        return <JourneyCommandCenter />;
      case "destinations":
        return <DestinationsView />;
      case "itinerary":
        return <ItineraryView />;
      case "budget":
        return <BudgetView />;
      case "digital-twin":
        return <DigitalTwinView />;
      case "smart-tourism":
        return <SmartTourismView />;
      case "expenses":
        return <ExpenseSplitterView />;
      case "safety":
        return <SafetyAssistantView />;
      case "map":
        return <MapView />;
      case "companion":
      case "assistant":
        return <TravelCompanionView />;
      case "saved":
        return <SavedTripsView />;
      default:
        return <LandingPage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200">
      
      {/* Toast Notification */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce">
          <div className={`flex items-center gap-2 px-4 py-3 rounded-2xl text-white text-xs font-semibold shadow-floating border ${
            /error|fail|unauthorized|denied|invalid/i.test(notification)
              ? "bg-rose-950 border-rose-700"
              : "bg-slate-900 dark:bg-slate-800 border-slate-700"
          }`}>
            {/error|fail|unauthorized|denied|invalid/i.test(notification) ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
            )}
            <span>{notification}</span>
          </div>
        </div>
      )}

      {/* Navigation */}
      <Navbar />

      {/* Main View */}
      <main className="flex-1">
        {renderActiveTab()}
      </main>

      {/* Dynamic Replanning Drawer/Modal */}
      <ReplanningModal />
      <AuthModal />

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <TripProvider>
          <AppContent />
        </TripProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
