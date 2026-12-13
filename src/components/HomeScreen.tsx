import React from "react";
import { CivicIssue, NavigationTab } from "../types";

interface HomeScreenProps {
  onNavigate: (tab: NavigationTab) => void;
  issues?: CivicIssue[];
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate, issues = [] }) => {
  const totalSaved = issues.length;
  const resolvedCount = issues.filter(
    (i) => i.status === "Resolved" || i.status === "Closed"
  ).length;
  const latestIssue = issues[0] ?? null;
  return (
    <div className="flex-1 pb-32 md:pb-14 max-w-[1440px] mx-auto w-full relative z-10 px-3 sm:px-6">
      {/* Hero Section */}
      <section className="pt-6 sm:pt-10 pb-8 sm:pb-12 relative overflow-hidden">
        <div className="flex flex-col items-center text-center gap-4 sm:gap-5 z-10 relative max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/30 backdrop-blur-md">
            <span className="material-symbols-outlined text-[16px] sm:text-[18px]">auto_awesome</span>
            <span className="font-extrabold text-[10px] sm:text-xs uppercase tracking-[0.18em]">
              AI-Powered Civic Intelligence • Tamil Nadu
            </span>
          </div>

          <h1 className="font-black text-3xl sm:text-5xl md:text-6xl text-white tracking-tight leading-tight sm:leading-none">
            Turn Civic Problems Into{" "}
            <span className="text-gradient-orange">Government Action</span>.
          </h1>

          <p className="text-white/70 text-xs sm:text-base md:text-lg max-w-xl leading-relaxed px-1">
            Multimodal AI analyzes citizen photo & voice complaints, detects urban hazards, and automatically routes issues to the right Tamil Nadu municipal engineer with enforceable SLAs.
          </p>

          <div className="flex flex-col sm:flex-row w-full max-w-md gap-3 mt-2">
            <button
              onClick={() => onNavigate("report")}
              className="bg-orange-500 text-black font-black text-xs sm:text-sm uppercase tracking-[0.14em] py-3.5 sm:py-4 px-6 rounded-2xl w-full flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(249,115,22,0.4)] hover:bg-orange-400 active:scale-[0.98] transition-all cursor-pointer touch-target"
            >
              <span className="material-symbols-outlined text-[20px]">add_circle</span>
              <span>Report a Civic Issue</span>
            </button>

            <button
              onClick={() => onNavigate("map")}
              className="bg-white/5 backdrop-blur-md text-white border border-white/15 font-bold text-xs sm:text-sm uppercase tracking-[0.14em] py-3.5 sm:py-4 px-6 rounded-2xl w-full flex items-center justify-center gap-2 hover:bg-white/10 hover:border-orange-500/40 active:scale-[0.98] transition-all cursor-pointer touch-target"
            >
              <span className="material-symbols-outlined text-[20px]">map</span>
              <span>View Live Civic Map</span>
            </button>
          </div>
        </div>

        {/* Hero Visual Card (Offline-safe local asset + genuine local storage status) */}
        <div className="mt-8 sm:mt-12 relative rounded-3xl overflow-hidden shadow-2xl border border-white/15 max-w-4xl mx-auto group glass-card bg-[#050811]">
          <div className="absolute inset-0 bg-gradient-to-t from-[#080c14] via-transparent to-transparent z-10 pointer-events-none"></div>
          <img
            src="/civic_ai_poster.jpg"
            alt="CIVIC AI Tamil Nadu Poster"
            decoding="async"
            className="w-full h-[240px] sm:h-[380px] md:h-[420px] object-contain mx-auto opacity-95"
          />

          <div className="absolute bottom-4 left-4 right-4 sm:right-auto z-20 glass-panel p-3.5 sm:p-4 rounded-2xl flex items-center gap-3 sm:gap-4 shadow-2xl border border-white/20 max-w-sm">
            <span className="material-symbols-outlined text-orange-400 bg-orange-500/20 p-2.5 sm:p-3 rounded-xl text-xl sm:text-2xl shrink-0">
              {latestIssue ? "assignment" : "verified_user"}
            </span>
            <div className="min-w-0">
              <p className="text-[9px] sm:text-[10px] font-black text-orange-400 uppercase tracking-[0.18em] mb-0.5 truncate">
                {latestIssue ? `Latest Local Record • ${latestIssue.ticketId}` : "Offline-First Device Storage"}
              </p>
              <p className="text-xs sm:text-sm font-bold text-white truncate">
                {latestIssue ? latestIssue.title : "No complaints saved on this device yet"}
              </p>
            </div>
          </div>
        </div>

        {/* Genuine Local Stats Bento Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mt-6 sm:mt-8 max-w-4xl mx-auto">
          <div className="glass-card p-4 sm:p-6 rounded-2xl flex flex-col items-center text-center border border-white/10">
            <span className="text-2xl sm:text-4xl font-black text-orange-400">{totalSaved}</span>
            <span className="text-[10px] sm:text-xs font-bold text-white/60 uppercase tracking-wider mt-1">
              Saved On Device
            </span>
          </div>

          <div className="glass-card p-4 sm:p-6 rounded-2xl flex flex-col items-center text-center border border-white/10">
            <span className="text-2xl sm:text-4xl font-black text-emerald-400">{resolvedCount}</span>
            <span className="text-[10px] sm:text-xs font-bold text-white/60 uppercase tracking-wider mt-1">
              Verified Resolved
            </span>
          </div>

          <div className="glass-card p-4 sm:p-6 rounded-2xl flex flex-col items-center text-center col-span-2 sm:col-span-1 border border-white/10">
            <span className="text-2xl sm:text-4xl font-black text-blue-400">SQLite</span>
            <span className="text-[10px] sm:text-xs font-bold text-white/60 uppercase tracking-wider mt-1">
              Offline-First Storage
            </span>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-8 sm:py-12 my-2 sm:my-4 max-w-3xl mx-auto">
        <div className="mb-6 sm:mb-8 text-center">
          <h2 className="text-xl sm:text-3xl font-black text-white tracking-tight uppercase">
            How It Works
          </h2>
          <p className="text-[11px] sm:text-xs text-white/60 uppercase tracking-[0.16em] mt-1.5 font-semibold">
            Automated workflow from report to municipal verification
          </p>
        </div>

        <div className="flex flex-col gap-3 relative">
          {/* Vertical Connecting Line */}
          <div className="absolute left-[18px] top-4 bottom-4 w-0.5 bg-gradient-to-b from-orange-500 via-orange-500/30 to-blue-500/20"></div>

          {/* Step 1 */}
          <div className="flex gap-3 relative z-10 items-start">
            <div className="w-9 h-9 rounded-full bg-orange-500 text-black flex items-center justify-center shrink-0 font-black text-sm shadow-[0_0_12px_rgba(249,115,22,0.5)]">
              1
            </div>
            <div className="glass-card p-4 rounded-2xl flex-1 border border-white/10">
              <h3 className="font-extrabold text-white text-sm uppercase tracking-wider">Report</h3>
              <p className="text-xs text-white/70 mt-1">
                Citizen submits a photo, title, and location description using text or Tamil voice.
              </p>
            </div>
          </div>

          {/* Step 2 */}
          <div className="flex gap-3 relative z-10 items-start">
            <div className="w-9 h-9 rounded-full bg-orange-500 text-black flex items-center justify-center shrink-0 font-black text-sm shadow-[0_0_12px_rgba(249,115,22,0.5)]">
              2
            </div>
            <div className="glass-card p-4 rounded-2xl flex-1 border border-white/10">
              <h3 className="font-extrabold text-white text-sm uppercase tracking-wider">AI Analysis</h3>
              <p className="text-xs text-white/70 mt-1">
                Gemini Vision & NLP extract severity, community hazard level, and exact issue category.
              </p>
            </div>
          </div>

          {/* Step 3 */}
          <div className="flex gap-3 relative z-10 items-start">
            <div className="w-9 h-9 rounded-full bg-white/10 text-white flex items-center justify-center shrink-0 font-extrabold text-sm border border-white/20">
              3
            </div>
            <div className="glass-card p-4 rounded-2xl flex-1 border border-white/10">
              <h3 className="font-extrabold text-white text-sm uppercase tracking-wider">Prioritize</h3>
              <p className="text-xs text-white/70 mt-1">
                Calculates Priority Score (0-100), assigns strict SLA hours (12h-48h), and triggers WhatsApp follow-up.
              </p>
            </div>
          </div>

          {/* Step 4 */}
          <div className="flex gap-3 relative z-10 items-start">
            <div className="w-9 h-9 rounded-full bg-white/10 text-white flex items-center justify-center shrink-0 font-extrabold text-sm border border-white/20">
              4
            </div>
            <div className="glass-card p-4 rounded-2xl flex-1 border border-white/10">
              <h3 className="font-extrabold text-white text-sm uppercase tracking-wider">Route</h3>
              <p className="text-xs text-white/70 mt-1">
                Complaint is dispatched directly to the responsible department head (Roads, Water, TANGEDCO, Sanitation).
              </p>
            </div>
          </div>

          {/* Step 5 */}
          <div className="flex gap-3 relative z-10 items-start">
            <div className="w-9 h-9 rounded-full bg-white/10 text-white flex items-center justify-center shrink-0 font-extrabold text-sm border border-white/20">
              5
            </div>
            <div className="glass-card p-4 rounded-2xl flex-1 border border-white/10">
              <h3 className="font-extrabold text-white text-sm uppercase tracking-wider">Resolve & Verify</h3>
              <p className="text-xs text-white/70 mt-1">
                Officers upload Before/After proof photos. Citizen verifies on-site satisfaction to award reputation badges.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* AI Capabilities Section */}
      <section className="py-8 max-w-4xl mx-auto">
        <div className="mb-6">
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight uppercase">
            AI Capabilities
          </h2>
          <p className="text-[11px] sm:text-xs text-white/60 uppercase tracking-[0.16em] mt-1 font-semibold">
            Google Gemini Multimodal Vision, Speech & NLP
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="glass-card p-3.5 sm:p-4 rounded-2xl border-l-4 border-l-orange-500">
            <span className="material-symbols-outlined text-orange-400 mb-1.5 text-2xl">
              visibility
            </span>
            <h3 className="font-extrabold text-xs uppercase tracking-wider text-white">
              Computer Vision
            </h3>
            <p className="text-[10px] text-white/50 mt-0.5">Detects potholes, clogs, leaks</p>
          </div>

          <div className="glass-card p-3.5 sm:p-4 rounded-2xl border-l-4 border-l-orange-500">
            <span className="material-symbols-outlined text-orange-400 mb-1.5 text-2xl">
              record_voice_over
            </span>
            <h3 className="font-extrabold text-xs uppercase tracking-wider text-white">
              Tamil Speech AI
            </h3>
            <p className="text-[10px] text-white/50 mt-0.5">Direct Tamil & Tanglish input</p>
          </div>

          <div className="glass-card p-3.5 sm:p-4 rounded-2xl border-l-4 border-l-orange-500">
            <span className="material-symbols-outlined text-orange-400 mb-1.5 text-2xl">
              priority_high
            </span>
            <h3 className="font-extrabold text-xs uppercase tracking-wider text-white">
              Priority Engine
            </h3>
            <p className="text-[10px] text-white/50 mt-0.5">Automated hazard scoring</p>
          </div>

          <div className="glass-card p-3.5 sm:p-4 rounded-2xl border-l-4 border-l-orange-500">
            <span className="material-symbols-outlined text-orange-400 mb-1.5 text-2xl">
              content_copy
            </span>
            <h3 className="font-extrabold text-xs uppercase tracking-wider text-white">
              Duplicate Guard
            </h3>
            <p className="text-[10px] text-white/50 mt-0.5">GPS proximity radar</p>
          </div>
        </div>

        {/* Supported Categories */}
        <div className="glass-card p-5 sm:p-6 rounded-3xl border border-white/10">
          <h3 className="font-extrabold text-sm sm:text-base text-white uppercase tracking-wider mb-3">
            Supported Civic Categories
          </h3>
          <div className="flex flex-wrap gap-2">
            {[
              "Potholes & Road Damage",
              "Drinking Water Pipeline Bursts",
              "Drainage & Sewage Overflows",
              "Dark Streetlights",
              "Garbage Clearance & Dumping",
              "TANGEDCO Electric Hazards",
              "Traffic Signals & Signage",
              "+ More Municipal Issues",
            ].map((tag, idx) => (
              <span
                key={idx}
                className="bg-white/5 text-white/80 px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider border border-white/10"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Footer Content */}
      <footer className="py-8 text-center glass-panel mt-8 rounded-3xl max-w-4xl mx-auto border border-white/10">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center font-black text-black text-xs italic">
            C
          </div>
          <span className="text-lg font-black tracking-widest uppercase text-white">
            Civic<span className="text-orange-500">AI</span>
          </span>
        </div>
        <p className="text-xs text-white/60 uppercase tracking-widest">
          Government of Tamil Nadu Civic Action Initiative
        </p>
        <div className="mt-4 pt-3 border-t border-white/10">
          <p className="text-[10px] text-white/40 uppercase tracking-widest">
            © 2026 Tamil Nadu Urban Development & Local Administration
          </p>
        </div>
      </footer>
    </div>
  );
};
