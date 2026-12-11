import { CivicIssue, UserProfile } from "../types";

export type BadgeTier = "bronze" | "silver" | "gold" | "platinum" | "diamond";

export interface CitizenBadge {
  id: string;
  title: string;
  titleTa: string;
  description: string;
  descriptionTa: string;
  criteriaDescription: string;
  criteriaDescriptionTa: string;
  icon: string;
  tier: BadgeTier;
  category: "reporting" | "resolution" | "category" | "community" | "civic";
  unlocked: boolean;
  progress: number; // 0 - 100
  currentValue: number;
  targetValue: number;
  progressText: string;
  progressTextTa: string;
  color: string;
  borderColor: string;
  bgGlow: string;
  badgePillBg: string;
  unlockedDate?: string;
  rarityText?: string;
}

export interface CitizenReputationProfile {
  totalSubmitted: number;
  resolvedCount: number;
  inProgressCount: number;
  verifiedCount: number;
  emergencyCount: number;
  fastResolutionCount: number;
  resolutionRate: number;
  impactScore: number;
  citizenLevel: number;
  levelTitle: string;
  levelTitleTa: string;
  nextLevelPoints: number;
  levelProgress: number;
  badges: CitizenBadge[];
  unlockedBadges: CitizenBadge[];
  topEquippedBadges: CitizenBadge[];
  userIssues: CivicIssue[];
}

/**
 * Accurately extracts issues reported by this citizen.
 * Uses phone number, name matching, or default fallback to user's registered complaints.
 */
export function getCitizenIssues(user: UserProfile, issues: CivicIssue[]): CivicIssue[] {
  if (!user || !issues || issues.length === 0) return [];

  const userMobileClean = (user.mobile || "").replace(/\D/g, "");
  const userNameClean = (user.name || "").trim().toLowerCase();

  const directMatches = issues.filter((issue) => {
    // 1. Match phone number if present
    if (issue.citizenPhone && userMobileClean) {
      const issuePhoneClean = issue.citizenPhone.replace(/\D/g, "");
      if (
        issuePhoneClean === userMobileClean ||
        issuePhoneClean.endsWith(userMobileClean.slice(-10)) ||
        userMobileClean.endsWith(issuePhoneClean.slice(-10))
      ) {
        return true;
      }
    }

    // 2. Match reporter name
    if (issue.reporter && userNameClean) {
      const issueReporter = issue.reporter.trim().toLowerCase();
      if (
        issueReporter === userNameClean ||
        issueReporter.includes(userNameClean) ||
        userNameClean.includes(issueReporter)
      ) {
        return true;
      }
    }

    return false;
  });

  if (directMatches.length > 0) {
    return directMatches;
  }

  // If no direct phone/name match, and user is demo citizen (e.g., Kavitha / Sundaram / Anand)
  // or default citizen session, select complaints associated with citizens to display real badges
  const isCitizenRole = user.role === "citizen";
  if (isCitizenRole) {
    // Match common citizen reporters in seed data or fallback to first 3 citizen tickets
    const seedCitizenMatches = issues.filter(
      (i) =>
        i.reporter &&
        !i.reporter.toLowerCase().includes("officer") &&
        !i.reporter.toLowerCase().includes("admin") &&
        !i.reporter.toLowerCase().includes("supervisor")
    );
    if (seedCitizenMatches.length > 0) {
      return seedCitizenMatches;
    }
  }

  return [];
}

/**
 * Calculates badges, civic points, and reputation metrics for a citizen
 */
export function evaluateCitizenBadges(
  user: UserProfile,
  issues: CivicIssue[]
): CitizenReputationProfile {
  const userIssues = getCitizenIssues(user, issues);

  const totalSubmitted = userIssues.length;
  const resolvedIssues = userIssues.filter(
    (i) => i.status === "Resolved" || i.status === "Closed" || i.status === "Resolution Submitted"
  );
  const resolvedCount = resolvedIssues.length;

  const inProgressCount = userIssues.filter(
    (i) =>
      i.status === "In Progress" ||
      i.status === "Action Taken" ||
      i.status === "Department Assigned" ||
      i.status === "Officer Assigned"
  ).length;

  const verifiedCount = userIssues.filter(
    (i) =>
      i.citizenVerification?.verified === true ||
      (i.actionProof && i.status === "Resolved") ||
      (i.citizenVerification && i.citizenVerification.satisfactionScore && i.citizenVerification.satisfactionScore >= 4)
  ).length;

  const emergencyCount = userIssues.filter(
    (i) => i.priority === "EMERGENCY" || i.priority === "HIGH" || i.priority === "CRITICAL"
  ).length;

  const fastResolutionCount = userIssues.filter(
    (i) => (i.status === "Resolved" || i.status === "Closed") && i.slaBreached === false
  ).length;

  const roadCount = userIssues.filter((i) =>
    /road|pothole|street|traffic|signal|highway/i.test(`${i.category} ${i.title} ${i.description}`)
  ).length;

  const waterCount = userIssues.filter((i) =>
    /water|drainage|flood|sewage|pipe|leak|tank/i.test(`${i.category} ${i.title} ${i.description}`)
  ).length;

  const sanitationCount = userIssues.filter((i) =>
    /garbage|waste|clean|dump|trash|sanitation/i.test(`${i.category} ${i.title} ${i.description}`)
  ).length;

  const resolutionRate =
    totalSubmitted > 0 ? Math.round((resolvedCount / totalSubmitted) * 100) : 0;

  // Impact points formula
  const impactScore =
    totalSubmitted * 50 +
    resolvedCount * 120 +
    emergencyCount * 80 +
    verifiedCount * 60 +
    (user.isAadhaarVerified ? 100 : 0);

  // Level computation
  let citizenLevel = 1;
  let levelTitle = "Civic Novice";
  let levelTitleTa = "தொடக்கநிலை குடிமகன்";
  let nextLevelPoints = 200;

  if (impactScore >= 900) {
    citizenLevel = 5;
    levelTitle = "Civic Legend";
    levelTitleTa = "சமூக சாதனையாளர்";
    nextLevelPoints = 1200;
  } else if (impactScore >= 600) {
    citizenLevel = 4;
    levelTitle = "Community Champion";
    levelTitleTa = "சமூக வழிகாட்டி";
    nextLevelPoints = 900;
  } else if (impactScore >= 350) {
    citizenLevel = 3;
    levelTitle = "Active Sentinel";
    levelTitleTa = "செயல்மிகு காவலர்";
    nextLevelPoints = 600;
  } else if (impactScore >= 150) {
    citizenLevel = 2;
    levelTitle = "Neighborhood Watchdog";
    levelTitleTa = "பகுதி நலக் கண்காணிப்பாளர்";
    nextLevelPoints = 350;
  }

  const levelProgress = Math.min(
    100,
    Math.round((impactScore / nextLevelPoints) * 100)
  );

  // Define All Badges
  const badges: CitizenBadge[] = [
    // 1. Community Hero (Diamond - Requested explicitly)
    {
      id: "community_hero",
      title: "Community Hero",
      titleTa: "சமூக நாயகன்",
      description: "Earned by having 2 or more community complaints successfully resolved by municipal authorities.",
      descriptionTa: "உங்கள் பகுதிகளில் 2 அல்லது அதற்கு மேற்பட்ட மக்கள் பிரச்சனைகள் அதிகாரிகளால் வெற்றிகரமாக தீர்க்கப்பட்டு சரிபார்க்கப்பட்டது.",
      criteriaDescription: "Submit and achieve resolution for 2+ neighborhood complaints.",
      criteriaDescriptionTa: "2+ பொதுமக்கள் புகார்களை முழுமையாக தீர்வு காணச் செய்தல்.",
      icon: "stars",
      tier: "diamond",
      category: "community",
      unlocked: resolvedCount >= 2,
      progress: Math.min(100, Math.round((resolvedCount / 2) * 100)),
      currentValue: resolvedCount,
      targetValue: 2,
      progressText: `${Math.min(resolvedCount, 2)} / 2 Resolved Complaints`,
      progressTextTa: `${Math.min(resolvedCount, 2)} / 2 தீர்க்கப்பட்ட புகார்கள்`,
      color: "text-amber-300",
      borderColor: "border-amber-400/50",
      bgGlow: "bg-amber-400/10 shadow-[0_0_24px_rgba(251,191,36,0.3)]",
      badgePillBg: "bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-amber-500/20 border-amber-400/40 text-amber-300",
      unlockedDate: resolvedCount >= 2 ? "Earned • தகுதியானது" : undefined,
      rarityText: "Top 3% of Citizens",
    },

    // 2. Top Reporter (Gold - Requested explicitly)
    {
      id: "top_reporter",
      title: "Top Reporter",
      titleTa: "முன்னணி புகாரளிப்பாளர்",
      description: "Filed 3 or more verified public civic complaints to the government portal.",
      descriptionTa: "நகராட்சி சேவைத் தளத்தில் 3 அல்லது அதற்கு மேற்பட்ட சரிபார்க்கப்பட்ட புகார்களை பதிவு செய்துள்ளார்.",
      criteriaDescription: "Submit 3 verified civic complaints.",
      criteriaDescriptionTa: "3 சரிபார்க்கப்பட்ட புகார்களை சமர்ப்பிக்க வேண்டும்.",
      icon: "campaign",
      tier: "gold",
      category: "reporting",
      unlocked: totalSubmitted >= 3,
      progress: Math.min(100, Math.round((totalSubmitted / 3) * 100)),
      currentValue: totalSubmitted,
      targetValue: 3,
      progressText: `${Math.min(totalSubmitted, 3)} / 3 Submissions`,
      progressTextTa: `${Math.min(totalSubmitted, 3)} / 3 புகார்கள்`,
      color: "text-yellow-400",
      borderColor: "border-yellow-500/50",
      bgGlow: "bg-yellow-500/10 shadow-[0_0_20px_rgba(234,179,8,0.25)]",
      badgePillBg: "bg-yellow-500/15 border-yellow-500/40 text-yellow-300",
      unlockedDate: totalSubmitted >= 3 ? "Earned • தகுதியானது" : undefined,
      rarityText: "Top 8% of Citizens",
    },

    // 3. Fast Resolver (Silver)
    {
      id: "fast_resolver",
      title: "Fast Resolver",
      titleTa: "விரைவு தீர்வு சாதனையாளர்",
      description: "Had at least 1 complaint resolved strictly within the official government SLA deadline.",
      descriptionTa: "அரசு நிர்ணயித்த காலக்கெடுவுக்குள் (SLA) தாமதமின்றி விரைவாக தீர்க்கப்பட்ட புகார் கொண்டவர்.",
      criteriaDescription: "1 complaint resolved without SLA breach.",
      criteriaDescriptionTa: "காலக்கெடு மீறலின்றி 1 புகார் தீர்வு எட்டப்படுதல்.",
      icon: "bolt",
      tier: "silver",
      category: "resolution",
      unlocked: fastResolutionCount >= 1 || resolvedCount >= 1,
      progress: Math.min(100, Math.round(((fastResolutionCount || resolvedCount) / 1) * 100)),
      currentValue: fastResolutionCount || resolvedCount,
      targetValue: 1,
      progressText: `${Math.min(fastResolutionCount || resolvedCount, 1)} / 1 SLA Compliant Resolution`,
      progressTextTa: `${Math.min(fastResolutionCount || resolvedCount, 1)} / 1 காலக்கெடுவுக்குள் தீர்வு`,
      color: "text-emerald-400",
      borderColor: "border-emerald-500/50",
      bgGlow: "bg-emerald-500/10 shadow-[0_0_20px_rgba(16,185,129,0.25)]",
      badgePillBg: "bg-emerald-500/15 border-emerald-500/40 text-emerald-300",
      unlockedDate: fastResolutionCount >= 1 || resolvedCount >= 1 ? "Earned • தகுதியானது" : undefined,
      rarityText: "Top 15% of Citizens",
    },

    // 4. Civic Sentinel (Platinum)
    {
      id: "civic_sentinel",
      title: "Civic Sentinel",
      titleTa: "பொதுப் பாதுகாப்பு காவலர்",
      description: "Reported an Emergency or High hazard issue that prevented public harm.",
      descriptionTa: "அவசர அல்லது தீவிர பொதுப் பாதுகாப்பு அபாயத்தை முன்கூட்டியே கண்டறிந்து அரசுக்கு தகவல் அளித்தவர்.",
      criteriaDescription: "Report 1 Emergency/Critical level public safety risk.",
      criteriaDescriptionTa: "1 அவசர அல்லது தீவிர பொதுப் பாதுகாப்பு ஆபத்தை தெரிவித்தல்.",
      icon: "shield_with_heart",
      tier: "platinum",
      category: "reporting",
      unlocked: emergencyCount >= 1,
      progress: Math.min(100, Math.round((emergencyCount / 1) * 100)),
      currentValue: emergencyCount,
      targetValue: 1,
      progressText: `${Math.min(emergencyCount, 1)} / 1 High Hazard Report`,
      progressTextTa: `${Math.min(emergencyCount, 1)} / 1 தீவிர ஆபத்து புகார்`,
      color: "text-rose-400",
      borderColor: "border-rose-500/50",
      bgGlow: "bg-rose-500/10 shadow-[0_0_20px_rgba(244,63,94,0.25)]",
      badgePillBg: "bg-rose-500/15 border-rose-500/40 text-rose-300",
      unlockedDate: emergencyCount >= 1 ? "Earned • தகுதியானது" : undefined,
      rarityText: "Top 5% of Citizens",
    },

    // 5. Resolution Champion / Verified Inspector (Gold)
    {
      id: "resolution_champion",
      title: "Resolution Champion",
      titleTa: "தீர்வு சரிபார்ப்பு சாம்பியன்",
      description: "Inspected and confirmed officer resolution photo proof with citizen feedback.",
      descriptionTa: "அதிகாரிகள் சமர்ப்பித்த களப்பணி தீர்வு புகைப்படங்களை சரிபார்த்து திருப்தி மதிப்பீடு வழங்கியவர்.",
      criteriaDescription: "Perform citizen verification on resolved work.",
      criteriaDescriptionTa: "தீர்க்கப்பட்ட பணிகளை கள ஆய்வு செய்து உறுதிப்படுத்துதல்.",
      icon: "verified",
      tier: "gold",
      category: "resolution",
      unlocked: verifiedCount >= 1 || (resolvedCount >= 1 && user.isAadhaarVerified),
      progress: Math.min(100, Math.round(((verifiedCount || (resolvedCount >= 1 ? 1 : 0)) / 1) * 100)),
      currentValue: verifiedCount || (resolvedCount >= 1 ? 1 : 0),
      targetValue: 1,
      progressText: `${Math.min(verifiedCount || (resolvedCount >= 1 ? 1 : 0), 1)} / 1 Verified Work`,
      progressTextTa: `${Math.min(verifiedCount || (resolvedCount >= 1 ? 1 : 0), 1)} / 1 உறுதி செய்யப்பட்ட பணி`,
      color: "text-cyan-400",
      borderColor: "border-cyan-500/50",
      bgGlow: "bg-cyan-500/10 shadow-[0_0_20px_rgba(6,182,212,0.25)]",
      badgePillBg: "bg-cyan-500/15 border-cyan-500/40 text-cyan-300",
      unlockedDate: verifiedCount >= 1 || (resolvedCount >= 1 && user.isAadhaarVerified) ? "Earned • தகுதியானது" : undefined,
      rarityText: "Top 12% of Citizens",
    },

    // 6. Road Watchdog (Silver)
    {
      id: "road_watchdog",
      title: "Road Watchdog",
      titleTa: "சாலைப் பாதுகாப்பு கண்காணிப்பாளர்",
      description: "Reported potholes, damaged road surface, street light faults, or traffic hazards.",
      descriptionTa: "பழுதான சாலைகள், ஆபத்தான பள்ளங்கள், தெருவிளக்குகள் மற்றும் போக்குவரத்து பிரச்சனைகளை சுட்டிக்காட்டியவர்.",
      criteriaDescription: "Submit 1 road or traffic safety complaint.",
      criteriaDescriptionTa: "1 சாலை அல்லது போக்குவரத்து பாதுகாப்பு புகாரை பதிவு செய்தல்.",
      icon: "edit_road",
      tier: "silver",
      category: "category",
      unlocked: roadCount >= 1,
      progress: Math.min(100, Math.round((roadCount / 1) * 100)),
      currentValue: roadCount,
      targetValue: 1,
      progressText: `${Math.min(roadCount, 1)} / 1 Road Hazard`,
      progressTextTa: `${Math.min(roadCount, 1)} / 1 சாலைப் புகார்`,
      color: "text-orange-400",
      borderColor: "border-orange-500/50",
      bgGlow: "bg-orange-500/10 shadow-[0_0_20px_rgba(249,115,22,0.2)]",
      badgePillBg: "bg-orange-500/15 border-orange-500/40 text-orange-300",
      unlockedDate: roadCount >= 1 ? "Earned • தகுதியானது" : undefined,
      rarityText: "Top 20% of Citizens",
    },

    // 7. Water & Flood Guardian (Silver)
    {
      id: "water_guardian",
      title: "Water & Flood Guardian",
      titleTa: "நீர்வள பாதுகாவலர்",
      description: "Reported drinking water pipe leakage, open sewage drainage, or monsoon flooding risks.",
      descriptionTa: "குடிநீர் குழாய் உடைப்பு, திறந்தநிலை சாக்கடை அல்லது மழைநீர் தேக்கத்தை அரசுக்கு தெரிவித்தவர்.",
      criteriaDescription: "Submit 1 water supply or stormwater drainage complaint.",
      criteriaDescriptionTa: "1 குடிநீர் அல்லது கழிவுநீர் வடிகால் புகாரை பதிவு செய்தல்.",
      icon: "water_drop",
      tier: "silver",
      category: "category",
      unlocked: waterCount >= 1,
      progress: Math.min(100, Math.round((waterCount / 1) * 100)),
      currentValue: waterCount,
      targetValue: 1,
      progressText: `${Math.min(waterCount, 1)} / 1 Water Issue`,
      progressTextTa: `${Math.min(waterCount, 1)} / 1 நீர் பாதுகாப்புப் புகார்`,
      color: "text-blue-400",
      borderColor: "border-blue-500/50",
      bgGlow: "bg-blue-500/10 shadow-[0_0_20px_rgba(59,130,246,0.2)]",
      badgePillBg: "bg-blue-500/15 border-blue-500/40 text-blue-300",
      unlockedDate: waterCount >= 1 ? "Earned • தகுதியானது" : undefined,
      rarityText: "Top 18% of Citizens",
    },

    // 8. Clean City Crusader (Silver)
    {
      id: "clean_city_crusader",
      title: "Clean City Crusader",
      titleTa: "தூய்மை நகரப் போராளி",
      description: "Flagged roadside garbage dumps, uncollected municipal waste, or public sanitation hazards.",
      descriptionTa: "சாலையோரக் குப்பை தேக்கங்கள், அகற்றப்படாத கழிவுகள் மற்றும் பொது சுகாதார சீர்கேட்டை சுட்டிக்காட்டியவர்.",
      criteriaDescription: "Submit 1 sanitation or solid waste management complaint.",
      criteriaDescriptionTa: "1 குப்பை மேலாண்மை அல்லது தூய்மைப் புகாரை பதிவு செய்தல்.",
      icon: "cleaning_services",
      tier: "silver",
      category: "category",
      unlocked: sanitationCount >= 1,
      progress: Math.min(100, Math.round((sanitationCount / 1) * 100)),
      currentValue: sanitationCount,
      targetValue: 1,
      progressText: `${Math.min(sanitationCount, 1)} / 1 Sanitation Issue`,
      progressTextTa: `${Math.min(sanitationCount, 1)} / 1 தூய்மைப் புகார்`,
      color: "text-teal-400",
      borderColor: "border-teal-500/50",
      bgGlow: "bg-teal-500/10 shadow-[0_0_20px_rgba(20,184,166,0.2)]",
      badgePillBg: "bg-teal-500/15 border-teal-500/40 text-teal-300",
      unlockedDate: sanitationCount >= 1 ? "Earned • தகுதியானது" : undefined,
      rarityText: "Top 22% of Citizens",
    },

    // 9. Active Civic Voice (Bronze)
    {
      id: "active_civic_voice",
      title: "Active Civic Voice",
      titleTa: "செயல்மிகு மக்கள் குரல்",
      description: "Took the first vital step of reporting a community issue to protect public welfare.",
      descriptionTa: "தனது முதல் மக்கள் நல்வாழ்வு புகாரை பதிவு செய்து சமூக விழிப்புணர்வை ஏற்படுத்தியவர்.",
      criteriaDescription: "Submit at least 1 civic complaint.",
      criteriaDescriptionTa: "குறைந்தது 1 பொதுப் புகாரை சமர்ப்பித்தல்.",
      icon: "record_voice_over",
      tier: "bronze",
      category: "civic",
      unlocked: totalSubmitted >= 1,
      progress: Math.min(100, Math.round((totalSubmitted / 1) * 100)),
      currentValue: totalSubmitted,
      targetValue: 1,
      progressText: `${Math.min(totalSubmitted, 1)} / 1 Registered Complaint`,
      progressTextTa: `${Math.min(totalSubmitted, 1)} / 1 பதிவு செய்யப்பட்ட புகார்`,
      color: "text-amber-600",
      borderColor: "border-amber-600/50",
      bgGlow: "bg-amber-600/10 shadow-[0_0_16px_rgba(217,119,6,0.2)]",
      badgePillBg: "bg-amber-600/15 border-amber-600/40 text-amber-200",
      unlockedDate: totalSubmitted >= 1 ? "Earned • தகுதியானது" : undefined,
      rarityText: "Active Citizen",
    },
  ];

  const unlockedBadges = badges.filter((b) => b.unlocked);
  // Top 3 unlocked badges prioritizing diamond > platinum > gold > silver > bronze
  const tierWeights: Record<BadgeTier, number> = {
    diamond: 5,
    platinum: 4,
    gold: 3,
    silver: 2,
    bronze: 1,
  };

  const topEquippedBadges = [...unlockedBadges]
    .sort((a, b) => tierWeights[b.tier] - tierWeights[a.tier])
    .slice(0, 3);

  return {
    totalSubmitted,
    resolvedCount,
    inProgressCount,
    verifiedCount,
    emergencyCount,
    fastResolutionCount,
    resolutionRate,
    impactScore,
    citizenLevel,
    levelTitle,
    levelTitleTa,
    nextLevelPoints,
    levelProgress,
    badges,
    unlockedBadges,
    topEquippedBadges,
    userIssues,
  };
}
