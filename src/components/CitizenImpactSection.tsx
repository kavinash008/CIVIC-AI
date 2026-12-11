import React, { useState } from "react";
import { CivicIssue, UserProfile } from "../types";
import {
  CitizenBadge,
  evaluateCitizenBadges,
} from "../utils/citizenBadgeService";

interface CitizenImpactSectionProps {
  user: UserProfile;
  issues: CivicIssue[];
  compact?: boolean;
  onUpdateUser?: (updatedUser: UserProfile) => void;
}

export type { CitizenBadge as ImpactBadge };

export const CitizenImpactSection: React.FC<CitizenImpactSectionProps> = ({
  user,
  issues,
  compact = false,
  onUpdateUser,
}) => {
  const [activeTab, setActiveTab] = useState<"all" | "unlocked" | "locked">("all");
  const [selectedBadgeForInspect, setSelectedBadgeForInspect] = useState<CitizenBadge | null>(null);

  // Edit Profile Modal States
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState(user.name || "");
  const [editEmail, setEditEmail] = useState(user.email || "");
  const [editMobile, setEditMobile] = useState(user.mobile || "");
  const [editDistrict, setEditDistrict] = useState(user.district || "Chennai Corporation");
  const [editAddress, setEditAddress] = useState(user.address || "");
  const [editPincode, setEditPincode] = useState(user.pincode || "");
  const [editBio, setEditBio] = useState(user.bio || "");
  const [editAvatarUrl, setEditAvatarUrl] = useState(user.avatarUrl || "");
  const [saveSuccessMsg, setSaveSuccessMsg] = useState(false);

  const presetAvatars = [
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBVpPwVPV6fl-R7ZdKSNTlJrhmXqkdhl7-na-GrzyzOY5_1FN_tX206sEf3_6FWgzOu-gg9mqSALJ0zQrqeGnQFpawDbXcuM3c4m3Bo3YM8QILc4eYUFpcIHlbLna1jVTj8zFdVYy7FbuMrdVL27x1MYDbX-loE1y_VYsCiQz2tq5HchLY2ZNt05TdfiVRXy9kiNoEXb6y2Og5vakUcCXIgvOgzj1Q93cvZP4S_WVT6aC_i6ZbheRy6",
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBsiVWurosgMAzbAKgcKDyVO9Oo1lzxA3lKCioBr_Z0X2PM2RsuOZpbR3L-d1Ga9szFTZ1Bp4ppUOLajQbxPTSyuY2HeWI4y57G40H5fgpuSamQij6Q3EmT3CsrCGq1s2RbE6m2W6_mncoh_ieJWf1X3ijGseRSORqlZQHUbEJwyIXBDsKRRKt0BAI3GBEpfpkRqOrkhKKeBxTsyOijKtZ1dD2GpnyWvXJI-DOftV2T-KwzG7FyGwpo",
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
  ];

  const tnDistricts = [
    "Chennai Corporation",
    "Coimbatore Corporation",
    "Madurai Corporation",
    "Tiruchirappalli Corporation",
    "Salem Corporation",
    "Tirunelveli Corporation",
    "Erode Corporation",
    "Vellore Corporation",
    "Thanjavur Corporation",
    "Dindigul Corporation",
    "Kanchipuram District",
    "Cuddalore District",
    "Other Tamil Nadu Municipality",
  ];

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === "string") {
          setEditAvatarUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedUser: UserProfile = {
      ...user,
      name: editName.trim() || user.name,
      email: editEmail.trim() || user.email,
      mobile: editMobile.trim() || user.mobile,
      avatarUrl: editAvatarUrl || user.avatarUrl,
      district: editDistrict.trim(),
      address: editAddress.trim(),
      pincode: editPincode.trim(),
      bio: editBio.trim(),
    };

    if (onUpdateUser) {
      onUpdateUser(updatedUser);
    }
    setSaveSuccessMsg(true);
    setTimeout(() => {
      setSaveSuccessMsg(false);
      setIsEditingProfile(false);
    }, 1200);
  };

  // Dynamic Citizen Reputation & Badge Evaluation
  const reputation = evaluateCitizenBadges(user, issues);
  const {
    totalSubmitted,
    resolvedCount,
    inProgressCount,
    emergencyCount,
    resolutionRate,
    impactScore: impactPoints,
    citizenLevel,
    levelTitle,
    levelTitleTa,
    nextLevelPoints,
    levelProgress,
    badges,
    topEquippedBadges,
  } = reputation;

  const filteredBadges = badges.filter((b) => {
    if (activeTab === "unlocked") return b.unlocked;
    if (activeTab === "locked") return !b.unlocked;
    return true;
  });

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  if (compact) {
    return (
      <div className="glass-card rounded-2xl border border-orange-500/30 p-4 relative overflow-hidden bg-gradient-to-r from-orange-950/30 via-black to-emerald-950/20">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 font-black text-xs">
              <span className="material-symbols-outlined text-sm">military_tech</span>
            </div>
            <div>
              <h3 className="text-xs font-black text-white uppercase tracking-wider">
                Citizen Impact & Honors
              </h3>
              <p className="text-[10px] text-white/60">
                Level {citizenLevel} • {levelTitle} ({levelTitleTa})
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-lg font-black text-orange-400">{impactPoints}</span>
            <span className="text-[9px] text-white/50 block font-bold uppercase tracking-widest">
              Impact Pts
            </span>
          </div>
        </div>

        {/* Unlocked Badges Horizontal Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {badges.map((badge) => (
            <button
              type="button"
              key={badge.id}
              onClick={() => setSelectedBadgeForInspect(badge)}
              title={`${badge.title} (${badge.titleTa}): ${badge.description}`}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 border transition-all cursor-pointer ${
                badge.unlocked
                  ? `${badge.color} ${badge.borderColor} ${badge.bgGlow}`
                  : "text-white/30 border-white/10 bg-white/5 grayscale"
              }`}
            >
              <span className="material-symbols-outlined text-xs">{badge.icon}</span>
              <span>{badge.title}</span>
              {badge.unlocked && (
                <span className="material-symbols-outlined text-[10px] text-emerald-400">
                  check_circle
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section className="glass-card rounded-3xl border border-white/15 p-5 sm:p-7 space-y-6 relative overflow-hidden bg-gradient-to-b from-white/5 via-black/60 to-black/90 shadow-2xl">
      {/* Decorative Background Orb */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-orange-500/10 rounded-full blur-3xl pointer-events-none"></div>

      {/* Citizen Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-5 border-b border-white/10 relative z-10">
        <div className="flex items-center gap-4">
          <div className="relative group">
            <img
              src={user.avatarUrl}
              alt={user.name}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-orange-500/50 shadow-[0_0_20px_rgba(249,115,22,0.3)]"
            />
            <div className="absolute -bottom-2 -right-2 bg-gradient-to-r from-orange-500 to-amber-500 text-black font-black text-[10px] px-2 py-0.5 rounded-full uppercase tracking-widest shadow-md">
              Lvl {citizenLevel}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-wide">
                {user.name}
              </h2>
              {user.isAadhaarVerified ? (
                <span className="bg-blue-500/20 text-blue-300 border border-blue-400/40 text-[9px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-widest flex items-center gap-1 shadow-sm">
                  <span className="material-symbols-outlined text-[11px] text-emerald-400">verified</span>
                  <span>DigiLocker ஆதார் ({user.aadhaarNumberMasked || "UIDAI"})</span>
                </span>
              ) : (
                <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-widest flex items-center gap-1">
                  <span className="material-symbols-outlined text-[11px]">phone_android</span>
                  <span>{user.authMethod === "mobile_otp" ? "அலைபேசி சரிபார்க்கப்பட்டது" : "Verified Citizen"}</span>
                </span>
              )}
              {user.district && (
                <span className="bg-orange-500/20 text-orange-300 border border-orange-500/40 text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-widest flex items-center gap-1">
                  <span className="material-symbols-outlined text-[10px]">location_on</span>
                  {user.district}
                </span>
              )}
            </div>

            <p className="text-xs text-orange-400 font-bold uppercase tracking-wider mt-0.5">
              {levelTitle} • {levelTitleTa} • Government of Tamil Nadu Civic Network
            </p>

            {/* Top Equipped Badges Row */}
            {topEquippedBadges.length > 0 && (
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-white/50">
                  Top Badges:
                </span>
                {topEquippedBadges.map((badge) => (
                  <button
                    key={badge.id}
                    type="button"
                    onClick={() => setSelectedBadgeForInspect(badge)}
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border cursor-pointer hover:scale-105 transition-all ${badge.badgePillBg}`}
                  >
                    <span className="material-symbols-outlined text-xs">{badge.icon}</span>
                    <span>{badge.title}</span>
                  </button>
                ))}
              </div>
            )}

            <p className="text-[11px] text-white/50 mt-1 flex flex-wrap items-center gap-2">
              <span>{user.email}</span> • <span>{user.mobile}</span>
              {user.pincode && <span>• PIN: {user.pincode}</span>}
            </p>
            {user.bio && (
              <p className="text-xs text-white/70 italic mt-1.5 bg-white/5 px-2.5 py-1 rounded-lg border border-white/5 max-w-lg">
                "{user.bio}"
              </p>
            )}
          </div>
        </div>

        {/* Action Controls & Progression */}
        <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-stretch sm:items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setEditName(user.name || "");
              setEditEmail(user.email || "");
              setEditMobile(user.mobile || "");
              setEditDistrict(user.district || "Chennai Corporation");
              setEditAddress(user.address || "");
              setEditPincode(user.pincode || "");
              setEditBio(user.bio || "");
              setEditAvatarUrl(user.avatarUrl || "");
              setIsEditingProfile(true);
            }}
            className="bg-orange-500 hover:bg-orange-400 text-black font-extrabold text-xs uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all shadow-[0_0_16px_rgba(249,115,22,0.4)] flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-base">edit</span>
            Edit Profile
          </button>

          {/* Level Progression Card */}
          <div className="glass-card p-3.5 rounded-2xl border border-white/10 min-w-[220px]">
            <div className="flex justify-between items-center text-xs font-bold text-white mb-1.5">
              <span className="text-white/60 uppercase tracking-widest text-[10px]">
                Level {citizenLevel} Progress
              </span>
              <span className="text-orange-400 font-extrabold">{impactPoints} / {nextLevelPoints} Pts</span>
            </div>
            <div className="w-full bg-white/10 h-2.5 rounded-full overflow-hidden p-0.5 border border-white/10">
              <div
                className="bg-gradient-to-r from-orange-500 to-amber-400 h-full rounded-full transition-all duration-500 shadow-[0_0_12px_rgba(249,115,22,0.6)]"
                style={{ width: `${levelProgress}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-[9px] text-white/40 font-bold uppercase tracking-widest mt-1.5">
              <span>Level {citizenLevel}</span>
              <span>Next: Level {citizenLevel + 1}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Citizen Impact Stats Bento */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass-card p-4 rounded-2xl border border-white/10 flex flex-col justify-between">
          <div className="flex items-center justify-between text-white/60">
            <span className="text-[10px] font-extrabold uppercase tracking-widest">
              Impact Score
            </span>
            <span className="material-symbols-outlined text-orange-400 text-lg">
              military_tech
            </span>
          </div>
          <span className="text-2xl font-black text-orange-400 mt-2">
            {impactPoints} <span className="text-xs font-bold text-white/50">pts</span>
          </span>
        </div>

        <div className="glass-card p-4 rounded-2xl border border-white/10 flex flex-col justify-between">
          <div className="flex items-center justify-between text-white/60">
            <span className="text-[10px] font-extrabold uppercase tracking-widest">
              Issues Reported
            </span>
            <span className="material-symbols-outlined text-blue-400 text-lg">
              assignment_turned_in
            </span>
          </div>
          <span className="text-2xl font-black text-blue-400 mt-2">
            {totalSubmitted} <span className="text-xs font-bold text-white/50">filed</span>
          </span>
        </div>

        <div className="glass-card p-4 rounded-2xl border border-white/10 flex flex-col justify-between">
          <div className="flex items-center justify-between text-white/60">
            <span className="text-[10px] font-extrabold uppercase tracking-widest">
              Resolved & Verified
            </span>
            <span className="material-symbols-outlined text-emerald-400 text-lg">
              task_alt
            </span>
          </div>
          <span className="text-2xl font-black text-emerald-400 mt-2">
            {resolvedCount}{" "}
            <span className="text-xs font-bold text-white/50">
              ({resolutionRate}%)
            </span>
          </span>
        </div>

        <div className="glass-card p-4 rounded-2xl border border-white/10 flex flex-col justify-between">
          <div className="flex items-center justify-between text-white/60">
            <span className="text-[10px] font-extrabold uppercase tracking-widest">
              Badges Earned
            </span>
            <span className="material-symbols-outlined text-amber-400 text-lg">
              stars
            </span>
          </div>
          <span className="text-2xl font-black text-amber-400 mt-2">
            {unlockedCount} / {badges.length}
          </span>
        </div>
      </div>

      {/* Badges & Civic Honors Section */}
      <div className="space-y-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-black text-white flex items-center gap-2">
              <span className="material-symbols-outlined text-orange-400">workspace_premium</span>
              <span>Civic Badges & Community Honors</span>
              <span className="text-xs font-semibold text-white/50 hidden sm:inline">
                • சமூக விருதுகள் & நற்பெயர் பேட்ஜ்கள்
              </span>
            </h3>
            <p className="text-xs text-white/60 mt-0.5">
              Badges dynamically earned from verified complaint submissions, swift resolutions, and civic monitoring.
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1.5 bg-white/5 p-1 rounded-full border border-white/10 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider cursor-pointer transition-all ${
                activeTab === "all"
                  ? "bg-orange-500 text-black shadow-md"
                  : "text-white/60 hover:text-white"
              }`}
            >
              All ({badges.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("unlocked")}
              className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider cursor-pointer transition-all ${
                activeTab === "unlocked"
                  ? "bg-emerald-500 text-black shadow-md"
                  : "text-white/60 hover:text-white"
              }`}
            >
              Unlocked ({unlockedCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("locked")}
              className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider cursor-pointer transition-all ${
                activeTab === "locked"
                  ? "bg-white/20 text-white shadow-md"
                  : "text-white/60 hover:text-white"
              }`}
            >
              Locked ({badges.length - unlockedCount})
            </button>
          </div>
        </div>

        {/* Badges Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredBadges.map((badge) => {
            const tierEmoji =
              badge.tier === "diamond"
                ? "⭐"
                : badge.tier === "platinum"
                ? "🛡️"
                : badge.tier === "gold"
                ? "🏆"
                : badge.tier === "silver"
                ? "⚡"
                : "🥉";

            return (
              <div
                key={badge.id}
                onClick={() => setSelectedBadgeForInspect(badge)}
                className={`glass-card p-4 rounded-2xl border transition-all duration-200 relative overflow-hidden flex flex-col justify-between cursor-pointer ${
                  badge.unlocked
                    ? `${badge.borderColor} ${badge.bgGlow} hover:scale-[1.02] bg-gradient-to-b from-white/5 to-black/60`
                    : "border-white/10 bg-white/5 opacity-65 hover:opacity-90 hover:border-white/20"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border relative shadow-md ${
                          badge.unlocked
                            ? `${badge.color} ${badge.borderColor} bg-white/5 ${badge.bgGlow}`
                            : "text-white/30 border-white/10 bg-white/5"
                        }`}
                      >
                        <span className="material-symbols-outlined text-2xl">
                          {badge.icon}
                        </span>
                        <span className="absolute -top-1.5 -right-1.5 text-xs">
                          {tierEmoji}
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="text-sm font-extrabold text-white">
                            {badge.title}
                          </h4>
                          <span
                            className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded ${
                              badge.tier === "diamond"
                                ? "bg-amber-500/20 text-amber-300 border border-amber-400/40"
                                : badge.tier === "platinum"
                                ? "bg-rose-500/20 text-rose-300 border border-rose-400/40"
                                : badge.tier === "gold"
                                ? "bg-yellow-500/20 text-yellow-300 border border-yellow-400/40"
                                : badge.tier === "silver"
                                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                                : "bg-purple-500/20 text-purple-300 border border-purple-400/40"
                            }`}
                          >
                            {badge.tier}
                          </span>
                        </div>
                        <span className="text-[10px] text-orange-400/90 font-medium block">
                          {badge.titleTa}
                        </span>
                      </div>
                    </div>

                    {badge.unlocked ? (
                      <span className="material-symbols-outlined text-emerald-400 text-lg shrink-0">
                        verified
                      </span>
                    ) : (
                      <span className="material-symbols-outlined text-white/30 text-lg shrink-0">
                        lock
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-white/80 leading-relaxed mb-1.5">
                    {badge.description}
                  </p>
                  <p className="text-[10px] text-white/50 leading-relaxed mb-3 italic">
                    {badge.descriptionTa}
                  </p>
                </div>

                {/* Progress Bar / Unlocked Status */}
                <div className="pt-2 border-t border-white/10">
                  {badge.unlocked ? (
                    <div className="flex justify-between items-center text-[10px] font-bold text-emerald-400">
                      <span className="uppercase tracking-widest flex items-center gap-1">
                        <span className="material-symbols-outlined text-xs">check_circle</span>
                        Unlocked • {badge.progressText}
                      </span>
                      <span className="text-white/50">{badge.unlockedDate || "Verified"}</span>
                    </div>
                  ) : (
                    <div>
                      <div className="flex justify-between items-center text-[9px] font-bold text-white/50 mb-1">
                        <span>Goal: {badge.criteriaDescription}</span>
                        <span className="text-orange-400 font-mono">
                          {badge.currentValue} / {badge.targetValue} ({badge.progress}%)
                        </span>
                      </div>
                      <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden p-0.5">
                        <div
                          className="bg-gradient-to-r from-orange-500 to-amber-400 h-full rounded-full transition-all duration-300"
                          style={{ width: `${badge.progress}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Badge Inspection / Detail Modal */}
      {selectedBadgeForInspect && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="glass-card rounded-3xl border border-white/20 p-6 sm:p-7 max-w-md w-full relative shadow-2xl space-y-5 bg-gradient-to-b from-gray-900 to-black">
            <div className="flex justify-between items-start">
              <span
                className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border ${selectedBadgeForInspect.badgePillBg}`}
              >
                {selectedBadgeForInspect.tier.toUpperCase()} TIER • {selectedBadgeForInspect.rarityText || "CIVIC HONOR"}
              </span>
              <button
                type="button"
                onClick={() => setSelectedBadgeForInspect(null)}
                className="bg-white/10 hover:bg-white/20 text-white p-1.5 rounded-full cursor-pointer transition-all"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <div className="text-center space-y-3 pt-2">
              <div
                className={`w-20 h-20 rounded-3xl mx-auto flex items-center justify-center border-2 shadow-2xl relative ${
                  selectedBadgeForInspect.unlocked
                    ? `${selectedBadgeForInspect.color} ${selectedBadgeForInspect.borderColor} ${selectedBadgeForInspect.bgGlow}`
                    : "text-white/30 border-white/10 bg-white/5"
                }`}
              >
                <span className="material-symbols-outlined text-4xl">
                  {selectedBadgeForInspect.icon}
                </span>
                {selectedBadgeForInspect.unlocked && (
                  <span className="absolute -top-2 -right-2 bg-emerald-500 text-black rounded-full p-1 shadow-md">
                    <span className="material-symbols-outlined text-sm block">verified</span>
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-xl font-black text-white">
                  {selectedBadgeForInspect.title}
                </h3>
                <p className="text-xs font-bold text-orange-400 mt-0.5">
                  {selectedBadgeForInspect.titleTa}
                </p>
              </div>

              <p className="text-xs text-white/80 leading-relaxed px-2">
                {selectedBadgeForInspect.description}
              </p>
              <p className="text-[11px] text-white/50 leading-relaxed italic px-2">
                {selectedBadgeForInspect.descriptionTa}
              </p>
            </div>

            {/* Criteria Breakdown */}
            <div className="bg-white/5 rounded-2xl p-4 border border-white/10 space-y-2">
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="text-white/60 uppercase tracking-widest text-[10px]">
                  Achievement Progress
                </span>
                <span className={selectedBadgeForInspect.unlocked ? "text-emerald-400" : "text-orange-400"}>
                  {selectedBadgeForInspect.progressText}
                </span>
              </div>
              <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden p-0.5">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    selectedBadgeForInspect.unlocked
                      ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                      : "bg-gradient-to-r from-orange-500 to-amber-400"
                  }`}
                  style={{ width: `${selectedBadgeForInspect.progress}%` }}
                ></div>
              </div>
              <p className="text-[10px] text-white/60">
                <strong className="text-white/80">Requirement:</strong> {selectedBadgeForInspect.criteriaDescription}
              </p>
              <p className="text-[10px] text-white/50 italic">
                {selectedBadgeForInspect.criteriaDescriptionTa}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] font-bold text-white/50">
                {selectedBadgeForInspect.unlocked
                  ? "Status: Earned & Displayed on Profile"
                  : "Status: Locked • Submit civic issues to unlock"}
              </span>
              <button
                type="button"
                onClick={() => setSelectedBadgeForInspect(null)}
                className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-black text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {isEditingProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200 overflow-y-auto">
          <div className="glass-card rounded-3xl border border-orange-500/30 p-6 sm:p-8 max-w-xl w-full relative shadow-2xl my-8 space-y-6">
            {/* Top Accent Line */}
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500 rounded-t-3xl"></div>

            {/* Modal Header */}
            <div className="flex justify-between items-center pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 shrink-0">
                  <span className="material-symbols-outlined text-xl">manage_accounts</span>
                </div>
                <div>
                  <h3 className="text-base font-black text-white uppercase tracking-wider">
                    Edit Citizen Profile
                  </h3>
                  <p className="text-xs text-white/60">
                    Update your official Tamil Nadu civic profile details
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="bg-white/10 hover:bg-white/20 text-white p-2 rounded-full cursor-pointer transition-all"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            {/* Success Banner */}
            {saveSuccessMsg && (
              <div className="bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 px-4 py-3 rounded-2xl flex items-center gap-3 text-xs font-bold animate-in fade-in">
                <span className="material-symbols-outlined text-xl text-emerald-400">check_circle</span>
                <span>Profile updated successfully! Refreshing details...</span>
              </div>
            )}

            {/* Profile Edit Form */}
            <form onSubmit={handleSaveProfile} className="space-y-5">
              {/* Avatar Selection Section */}
              <div className="space-y-3 bg-white/5 p-4 rounded-2xl border border-white/10">
                <label className="block text-[10px] font-black text-white/60 uppercase tracking-widest">
                  Profile Photo & Avatar
                </label>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="relative shrink-0">
                    <img
                      src={editAvatarUrl || user.avatarUrl}
                      alt="Avatar Preview"
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-orange-500 shadow-lg"
                    />
                    <span className="absolute -bottom-1 -right-1 bg-orange-500 text-black text-[9px] font-black p-1 rounded-full">
                      <span className="material-symbols-outlined text-xs">photo_camera</span>
                    </span>
                  </div>

                  <div className="flex-1 space-y-2 w-full">
                    <span className="text-xs font-bold text-white/80 block">Choose Preset Avatar or Upload Custom Photo</span>
                    
                    {/* Preset Avatars Row */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {presetAvatars.map((url, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setEditAvatarUrl(url)}
                          className={`w-9 h-9 rounded-xl overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                            editAvatarUrl === url ? "border-orange-500 scale-105" : "border-white/20 opacity-70 hover:opacity-100"
                          }`}
                        >
                          <img src={url} alt={`Preset ${idx}`} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="text-[11px] font-bold text-orange-400 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 px-3 py-1.5 rounded-xl cursor-pointer transition-all inline-flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-sm">upload_file</span>
                        Upload Local Photo
                        <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                      </label>
                      {editAvatarUrl !== user.avatarUrl && (
                        <button
                          type="button"
                          onClick={() => setEditAvatarUrl(user.avatarUrl)}
                          className="text-[10px] text-white/50 hover:text-white underline"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Name & Mobile (Readonly / Mobile OTP) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-white/60 uppercase tracking-widest mb-1.5">
                    Full Name (முழு பெயர்)
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                    className="glass-input w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-white outline-none border border-white/10 focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-white/60 uppercase tracking-widest mb-1.5">
                    Mobile Number (அலைபேசி எண்)
                  </label>
                  <input
                    type="tel"
                    value={editMobile}
                    onChange={(e) => setEditMobile(e.target.value)}
                    required
                    placeholder="+91 98765 43210"
                    className="glass-input w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-white outline-none border border-white/10 focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Email & District */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-white/60 uppercase tracking-widest mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="glass-input w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-white outline-none border border-white/10 focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-white/60 uppercase tracking-widest mb-1.5">
                    District / Corporation (மாவட்டம் / மாநகராட்சி)
                  </label>
                  <select
                    value={editDistrict}
                    onChange={(e) => setEditDistrict(e.target.value)}
                    className="glass-input w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-white outline-none border border-white/10 focus:border-orange-500 bg-neutral-900"
                  >
                    {tnDistricts.map((d) => (
                      <option key={d} value={d} className="bg-neutral-900 text-white">
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Address & Pincode */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-white/60 uppercase tracking-widest mb-1.5">
                    Street Address / Ward Number
                  </label>
                  <input
                    type="text"
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    placeholder="e.g. Ward 102, Anna Nagar West"
                    className="glass-input w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-white outline-none border border-white/10 focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-white/60 uppercase tracking-widest mb-1.5">
                    Pincode
                  </label>
                  <input
                    type="text"
                    value={editPincode}
                    onChange={(e) => setEditPincode(e.target.value)}
                    placeholder="600040"
                    maxLength={6}
                    className="glass-input w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-white outline-none border border-white/10 focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Bio / Civic Commitment */}
              <div>
                <label className="block text-[10px] font-bold text-white/60 uppercase tracking-widest mb-1.5">
                  Civic Mission & Bio
                </label>
                <textarea
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Share your goals for community improvement and local neighborhood cleanliness..."
                  rows={2}
                  className="glass-input w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-white outline-none border border-white/10 focus:border-orange-500 resize-none"
                />
              </div>

              {/* Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-black text-xs font-extrabold uppercase tracking-wider shadow-[0_0_16px_rgba(249,115,22,0.4)] cursor-pointer transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-base">save</span>
                  Save Profile Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
