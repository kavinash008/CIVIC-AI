import React from "react";
import { NavigationTab, UserProfile, NotificationItem, CivicIssue } from "../types";
import { NotificationCenter } from "./NotificationCenter";
import { evaluateCitizenBadges } from "../utils/citizenBadgeService";
import { isAuthorizedCommandCenterUser } from "../utils/adminAuthGuard";

interface HeaderProps {
  currentTab: NavigationTab;
  onNavigate: (tab: NavigationTab) => void;
  user: UserProfile;
  onToggleUserRole: () => void;
  notifications?: NotificationItem[];
  onMarkNotificationRead?: (id: string) => void;
  onSelectTicket?: (ticketId: string) => void;
  onOpenWhatsApp?: () => void;
  issues?: CivicIssue[];
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onNavigate,
  user,
  onToggleUserRole,
  issues = [],
  notifications = [],
  onMarkNotificationRead = () => {},
  onSelectTicket,
  onOpenWhatsApp,
}) => {
  const citizenReputation = user.role === "citizen" ? evaluateCitizenBadges(user, issues) : null;
  const topBadge = citizenReputation?.topEquippedBadges?.[0];

  return (
    <header className="bg-[#080c14]/95 backdrop-blur-md border-b border-white/10 sticky top-0 z-50 w-full transition-all text-white">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex justify-between items-center gap-2">
        {/* Emblem & Branding */}
        <button
          onClick={() => onNavigate("home")}
          aria-label="Go to CIVIC AI Home"
          className="flex items-center gap-2.5 group text-left focus:outline-none cursor-pointer min-w-0 min-h-[44px]"
        >
          <div className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white p-0.5 border-2 border-emerald-500/50 shadow-[0_0_16px_rgba(16,185,129,0.35)] group-hover:border-orange-500 group-hover:scale-105 transition-all flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src="/tn_seal.svg"
              alt="Government of Tamil Nadu Official Emblem"
              decoding="async"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5 truncate">
              <h1 className="font-black text-lg sm:text-2xl text-white tracking-[0.06em] uppercase leading-tight">
                Civic<span className="text-orange-500">AI</span>
              </h1>
              <span className="bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0">
                TN GOVT
              </span>
            </div>
            <span className="text-[8.5px] sm:text-[9.5px] font-bold text-white/50 uppercase tracking-[0.12em] -mt-0.5 truncate hidden sm:block">
              {isAuthorizedCommandCenterUser(user)
                ? "Officer Command Portal"
                : "Tamil Nadu Civic Grievance Portal"}
            </span>
          </div>
        </button>

        {/* Center Nav for Desktop */}
        <nav className="hidden lg:flex items-center gap-1 bg-white/5 p-1 rounded-full border border-white/10 backdrop-blur-md">
          <button
            onClick={() => onNavigate("home")}
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.12em] transition-all cursor-pointer ${
              currentTab === "home"
                ? "bg-orange-500 text-black shadow-[0_0_16px_rgba(249,115,22,0.4)] font-black"
                : "text-white/70 hover:text-white hover:bg-white/5"
            }`}
          >
            Home
          </button>
          <button
            onClick={() => onNavigate("report")}
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.12em] transition-all cursor-pointer ${
              currentTab === "report" || currentTab === "analysis"
                ? "bg-orange-500 text-black shadow-[0_0_16px_rgba(249,115,22,0.4)] font-black"
                : "text-white/70 hover:text-white hover:bg-white/5"
            }`}
          >
            Report
          </button>
          <button
            onClick={() => onNavigate("dashboard")}
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.12em] transition-all cursor-pointer ${
              currentTab === "dashboard"
                ? "bg-orange-500 text-black shadow-[0_0_16px_rgba(249,115,22,0.4)] font-black"
                : "text-white/70 hover:text-white hover:bg-white/5"
            }`}
          >
            My Issues
          </button>
          <button
            onClick={() => onNavigate("transparency")}
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.12em] transition-all cursor-pointer ${
              currentTab === "transparency"
                ? "bg-emerald-500 text-black shadow-[0_0_16px_rgba(16,185,129,0.4)] font-black"
                : "text-emerald-400 hover:bg-emerald-500/10"
            }`}
          >
            Transparency
          </button>
          <button
            onClick={() => onNavigate("map")}
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.12em] transition-all cursor-pointer ${
              currentTab === "map"
                ? "bg-orange-500 text-black shadow-[0_0_16px_rgba(249,115,22,0.4)] font-black"
                : "text-white/70 hover:text-white hover:bg-white/5"
            }`}
          >
            Live Map
          </button>
          {isAuthorizedCommandCenterUser(user) && (
            <button
              onClick={() => onNavigate("admin")}
              className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.12em] transition-all cursor-pointer ${
                currentTab === "admin"
                  ? "bg-blue-600 text-white shadow-[0_0_16px_rgba(37,99,235,0.4)] font-black"
                  : "text-blue-400 hover:bg-blue-500/10"
              }`}
            >
              Command Center
            </button>
          )}
          <button
            onClick={() => onNavigate("login")}
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.12em] transition-all cursor-pointer flex items-center gap-1.5 ${
              currentTab === "login"
                ? "bg-orange-500 text-black shadow-[0_0_16px_rgba(249,115,22,0.4)] font-black"
                : "text-white/80 hover:text-white hover:bg-white/5"
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">login</span>
            Account
          </button>
        </nav>

        {/* Right Controls: WhatsApp Quick Trigger + Notifications + Role Toggle + Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* WhatsApp 24/7 AI Button */}
          {onOpenWhatsApp && (
            <button
              onClick={onOpenWhatsApp}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#25D366]/20 hover:bg-[#25D366]/30 border border-[#25D366]/50 text-[#25D366] text-xs font-black transition-all active:scale-95 shadow-[0_0_14px_rgba(37,211,102,0.25)] cursor-pointer"
              title="Launch 24/7 WhatsApp AI Bot (தமிழ் / Tanglish)"
              aria-label="Launch 24/7 WhatsApp AI"
            >
              <span className="material-symbols-outlined text-base">chat</span>
              <span className="hidden sm:inline font-bold">24/7 WhatsApp</span>
            </button>
          )}

          {/* Notification Bell */}
          <NotificationCenter
            notifications={notifications}
            onMarkRead={onMarkNotificationRead}
            onSelectTicket={onSelectTicket}
          />

          {/* Citizen Top Earned Badge (Community Hero, Top Reporter, etc.) */}
          {topBadge && (
            <button
              type="button"
              onClick={() => onNavigate("dashboard")}
              title={`${topBadge.title} (${topBadge.titleTa}): ${topBadge.description}`}
              className={`hidden md:inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border shadow-sm transition-all hover:scale-105 cursor-pointer ${topBadge.badgePillBg}`}
            >
              <span className="material-symbols-outlined text-xs">{topBadge.icon}</span>
              <span>{topBadge.title}</span>
            </button>
          )}

          {/* Role / Account Status Button */}
          <button
            onClick={onToggleUserRole}
            aria-label={`Current role: ${user.role}. Open account settings`}
            title={`Account (${user.role})`}
            className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-bold px-2.5 sm:px-3 min-h-[44px] rounded-full border border-white/15 bg-white/5 hover:border-orange-500/50 transition-all text-white/80 cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-orange-500"></span>
            <span className="hidden sm:inline">Role:</span>
            <span className="capitalize text-orange-400 font-extrabold">{user.role}</span>
          </button>

          {/* Avatar / Account */}
          <button
            onClick={() => onNavigate("login")}
            aria-label={user.isLoggedIn ? `Account profile: ${user.name}` : "Open Login / Account"}
            className="relative group w-11 h-11 rounded-full overflow-hidden border border-white/20 hover:border-orange-500 transition-all focus:outline-none cursor-pointer shrink-0 flex items-center justify-center bg-white/5"
            title={user.isLoggedIn ? `Logged in as ${user.name}` : "Click to Login"}
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              />
            ) : (
              <span className="material-symbols-outlined text-xl text-white/75">person</span>
            )}
            {user.isLoggedIn && (
              <span className="absolute bottom-0.5 right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-black rounded-full"></span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
