import React from "react";
import { NavigationTab, UserProfile } from "../types";
import { isAuthorizedCommandCenterUser } from "../utils/adminAuthGuard";

interface BottomNavProps {
  currentTab: NavigationTab;
  onNavigate: (tab: NavigationTab) => void;
  activeIssueCount?: number;
  user?: UserProfile;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentTab,
  onNavigate,
  activeIssueCount = 0,
  user,
}) => {
  return (
    <nav
      aria-label="Mobile navigation"
      className="hide-on-keyboard bg-[#080c14]/95 backdrop-blur-md border-t border-white/10 shadow-[0_-10px_32px_rgba(0,0,0,0.85)] fixed bottom-0 left-0 w-full z-40 flex justify-between items-center px-1 sm:px-3 pb-safe pt-1 md:hidden transition-all"
    >
      {/* Home Tab */}
      <button
        onClick={() => onNavigate("home")}
        aria-current={currentTab === "home" ? "page" : undefined}
        aria-label="Home"
        className={`flex-1 min-w-0 min-h-[48px] flex flex-col items-center justify-center py-1 rounded-xl transition-all duration-150 cursor-pointer ${
          currentTab === "home"
            ? "text-orange-500 font-black scale-105"
            : "text-white/60 hover:text-white"
        }`}
      >
        <span
          className="material-symbols-outlined text-[22px]"
          style={{ fontVariationSettings: currentTab === "home" ? "'FILL' 1" : "'FILL' 0" }}
        >
          home
        </span>
        <span className="text-[9.5px] uppercase tracking-wider font-bold mt-0.5 truncate">Home</span>
      </button>

      {/* Report Tab */}
      <button
        onClick={() => onNavigate("report")}
        aria-current={currentTab === "report" || currentTab === "analysis" ? "page" : undefined}
        aria-label="Report Civic Issue"
        className={`flex-1 min-w-0 min-h-[48px] flex flex-col items-center justify-center py-1 rounded-xl transition-all duration-150 cursor-pointer ${
          currentTab === "report" || currentTab === "analysis"
            ? "text-orange-500 font-black scale-105"
            : "text-white/60 hover:text-white"
        }`}
      >
        <span
          className="material-symbols-outlined text-[22px]"
          style={{
            fontVariationSettings:
              currentTab === "report" || currentTab === "analysis" ? "'FILL' 1" : "'FILL' 0",
          }}
        >
          add_circle
        </span>
        <span className="text-[9.5px] uppercase tracking-wider font-bold mt-0.5 truncate">Report</span>
      </button>

      {/* My Issues Tab */}
      <button
        onClick={() => onNavigate("dashboard")}
        aria-current={currentTab === "dashboard" ? "page" : undefined}
        aria-label="My Issues"
        className={`flex-1 min-w-0 min-h-[48px] flex flex-col items-center justify-center py-1 rounded-xl transition-all duration-150 relative cursor-pointer ${
          currentTab === "dashboard"
            ? "text-orange-500 font-black scale-105"
            : "text-white/60 hover:text-white"
        }`}
      >
        <div className="relative">
          <span
            className="material-symbols-outlined text-[22px]"
            style={{ fontVariationSettings: currentTab === "dashboard" ? "'FILL' 1" : "'FILL' 0" }}
          >
            assignment
          </span>
          {activeIssueCount > 0 && (
            <span className="absolute -top-1 -right-2 w-4 h-4 bg-orange-500 text-black text-[9px] font-black rounded-full flex items-center justify-center shadow-[0_0_8px_rgba(249,115,22,0.8)]">
              {activeIssueCount}
            </span>
          )}
        </div>
        <span className="text-[9.5px] uppercase tracking-wider font-bold mt-0.5 truncate">Issues</span>
      </button>

      {/* Map Tab */}
      <button
        onClick={() => onNavigate("map")}
        aria-current={currentTab === "map" ? "page" : undefined}
        aria-label="Live Map"
        className={`flex-1 min-w-0 min-h-[48px] flex flex-col items-center justify-center py-1 rounded-xl transition-all duration-150 cursor-pointer ${
          currentTab === "map"
            ? "text-orange-500 font-black scale-105"
            : "text-white/60 hover:text-white"
        }`}
      >
        <span
          className="material-symbols-outlined text-[22px]"
          style={{ fontVariationSettings: currentTab === "map" ? "'FILL' 1" : "'FILL' 0" }}
        >
          map
        </span>
        <span className="text-[9.5px] uppercase tracking-wider font-bold mt-0.5 truncate">Map</span>
      </button>

      {/* Admin / Officer Tab (authorized official/admin only) */}
      {isAuthorizedCommandCenterUser(user) && (
        <button
          onClick={() => onNavigate("admin")}
          aria-current={currentTab === "admin" ? "page" : undefined}
          aria-label="Command Center"
          className={`flex-1 min-w-0 min-h-[48px] flex flex-col items-center justify-center py-1 rounded-xl transition-all duration-150 cursor-pointer ${
            currentTab === "admin"
              ? "text-blue-400 font-black scale-105"
              : "text-white/60 hover:text-white"
          }`}
        >
          <span
            className="material-symbols-outlined text-[22px]"
            style={{ fontVariationSettings: currentTab === "admin" ? "'FILL' 1" : "'FILL' 0" }}
          >
            admin_panel_settings
          </span>
          <span className="text-[9.5px] uppercase tracking-wider font-bold mt-0.5 truncate">Command</span>
        </button>
      )}

      {/* Login / Profile Tab */}
      <button
        onClick={() => onNavigate("login")}
        aria-current={currentTab === "login" ? "page" : undefined}
        aria-label="Account"
        className={`flex-1 min-w-0 min-h-[48px] flex flex-col items-center justify-center py-1 rounded-xl transition-all duration-150 cursor-pointer ${
          currentTab === "login"
            ? "text-orange-500 font-black scale-105"
            : "text-white/60 hover:text-white"
        }`}
      >
        <span
          className="material-symbols-outlined text-[22px]"
          style={{ fontVariationSettings: currentTab === "login" ? "'FILL' 1" : "'FILL' 0" }}
        >
          account_circle
        </span>
        <span className="text-[9.5px] uppercase tracking-wider font-bold mt-0.5 truncate">Account</span>
      </button>
    </nav>
  );
};
