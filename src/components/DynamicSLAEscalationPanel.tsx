import React, { useState, useEffect } from "react";
import {
  CategorySlaConfig,
  CategoryEscalationTier,
  CentralConfigObject,
  AdminSlaConfig,
  EscalationLevelConfig,
  UserProfile,
} from "../types";
import { DEFAULT_ESCALATION_LEVELS } from "../utils/slaEngine";

interface DynamicSLAEscalationPanelProps {
  user?: UserProfile;
  onConfigChange?: () => void;
}

const DEPARTMENT_OPTIONS = [
  "Roads & Municipal Engineering",
  "Water Supply & Sewerage Board (CMWSSB)",
  "Sanitation Department",
  "Electricity Board (TANGEDCO)",
  "Drainage / Public Health Department",
  "Disaster Management & Parks Dept",
  "Traffic Police & Transport Dept",
  "Public Infrastructure & Buildings Dept",
  "Public Health & Veterinary Wing",
  "Municipal Administration",
];

const NOTIFICATION_CHANNELS = ["SMS", "WhatsApp", "Email", "Portal Alert", "CM Dashboard"];

const QUICK_PRESETS = [
  { label: "4h Emergency", hours: 4, desc: "Immediate disaster/electrocution hazard" },
  { label: "12h Urgent", hours: 12, desc: "Critical school/hospital routes" },
  { label: "24h Standard", hours: 24, desc: "Standard municipal complaints" },
  { label: "48h Complex", hours: 48, desc: "Major pipeline or asphalt work" },
  { label: "72h Routine", hours: 72, desc: "Structural inspections" },
  { label: "7 Days (168h)", hours: 168, desc: "Capital infrastructure review" },
];

export const DynamicSLAEscalationPanel: React.FC<DynamicSLAEscalationPanelProps> = ({
  user,
  onConfigChange,
}) => {
  const [categories, setCategories] = useState<CategorySlaConfig[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [globalSla, setGlobalSla] = useState<AdminSlaConfig>({
    criticalSlaHours: 12,
    highSlaHours: 24,
    mediumSlaHours: 48,
    lowSlaHours: 72,
    normalSlaHours: 168,
    autoEscalationEnabled: true,
    warningThresholdHours: 4,
    escalationLevels: DEFAULT_ESCALATION_LEVELS,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDeptFilter, setSelectedDeptFilter] = useState("all");
  const [activeSubTab, setActiveSubTab] = useState<"editor" | "simulator" | "global" | "json">("editor");

  // Simulation State
  const [simPriority, setSimPriority] = useState<"CRITICAL" | "HIGH" | "MEDIUM" | "LOW">("HIGH");
  const [simScore, setSimScore] = useState<number>(88);
  const [simulationResult, setSimulationResult] = useState<any>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // New Category Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatDept, setNewCatDept] = useState(DEPARTMENT_OPTIONS[0]);
  const [newCatBaseHours, setNewCatBaseHours] = useState(24);
  const [newCatIcon, setNewCatIcon] = useState("report_problem");

  // Audit info
  const [lastSavedInfo, setLastSavedInfo] = useState<{ at: number; by: string; version: string }>({
    at: Date.now(),
    by: "State Admin Authority",
    version: "3.2.0-TN-GOV-SLA",
  });

  // Fetch Central Config on mount
  useEffect(() => {
    fetchCentralConfig();
  }, []);

  const fetchCentralConfig = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/central-config");
      const data = await res.json();
      if (data.success && data.centralConfig) {
        const catMap = data.centralConfig.categoryConfigs || {};
        const catList: CategorySlaConfig[] = Object.values(catMap);
        setCategories(catList);
        if (catList.length > 0 && !selectedCategoryId) {
          setSelectedCategoryId(catList[0].id);
        }
        if (data.centralConfig.globalSlaConfig) {
          setGlobalSla(data.centralConfig.globalSlaConfig);
        }
        setLastSavedInfo({
          at: data.centralConfig.lastSavedAt || Date.now(),
          by: data.centralConfig.lastSavedBy || "State Admin Authority",
          version: data.centralConfig.version || "3.2.0-TN-GOV-SLA",
        });
      }
    } catch (err) {
      console.error("Failed to load central config:", err);
      showNotification("Failed to connect to central SLA configuration service.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const showNotification = (text: string, type: "success" | "error") => {
    setStatusMessage({ text, type });
    setTimeout(() => {
      setStatusMessage(null);
    }, 4500);
  };

  const currentCategory = categories.find((c) => c.id === selectedCategoryId) || categories[0];

  // Update field of current category
  const updateCurrentCategoryField = (field: keyof CategorySlaConfig, value: any) => {
    if (!currentCategory) return;
    setCategories((prev) =>
      prev.map((cat) => (cat.id === currentCategory.id ? { ...cat, [field]: value } : cat))
    );
  };

  // Update priority SLA hours
  const updatePriorityHours = (priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW", hours: number) => {
    if (!currentCategory) return;
    const updated = {
      ...currentCategory.prioritySlaHours,
      [priority]: Math.max(1, hours),
    };
    updateCurrentCategoryField("prioritySlaHours", updated);
  };

  // Update Tier in escalation chain
  const updateTierField = (tierIndex: number, field: keyof CategoryEscalationTier, value: any) => {
    if (!currentCategory || !currentCategory.escalationChain) return;
    const newChain = [...currentCategory.escalationChain];
    newChain[tierIndex] = {
      ...newChain[tierIndex],
      [field]: value,
    };
    updateCurrentCategoryField("escalationChain", newChain);
  };

  // Toggle notification channel for tier
  const toggleTierNotificationChannel = (tierIndex: number, channel: string) => {
    if (!currentCategory || !currentCategory.escalationChain) return;
    const tier = currentCategory.escalationChain[tierIndex];
    const channels = tier.notificationChannels || [];
    const updated = channels.includes(channel)
      ? channels.filter((c) => c !== channel)
      : [...channels, channel];
    updateTierField(tierIndex, "notificationChannels", updated);
  };

  // Add new tier to chain
  const handleAddTier = () => {
    if (!currentCategory) return;
    const currentChain = currentCategory.escalationChain || [];
    const nextLevel = currentChain.length + 1;
    const fallbackTemplate =
      DEFAULT_ESCALATION_LEVELS.find((l) => l.level === nextLevel) ||
      DEFAULT_ESCALATION_LEVELS[DEFAULT_ESCALATION_LEVELS.length - 1];

    const newTier: CategoryEscalationTier = {
      tierLevel: nextLevel,
      title: `Level ${nextLevel}: ${fallbackTemplate.title.split(":")[1] || fallbackTemplate.role}`,
      role: fallbackTemplate.role,
      authorityName: fallbackTemplate.authorityName,
      durationHours: 24,
      notificationChannels: ["SMS", "WhatsApp", "Portal Alert"],
      actionMandate: "Mandatory departmental inspection and executive sanction.",
      penaltyWarning: "Adverse service record entry if breached.",
      autoEscalateOnBreach: true,
    };

    updateCurrentCategoryField("escalationChain", [...currentChain, newTier]);
  };

  // Remove tier from chain
  const handleRemoveTier = (index: number) => {
    if (!currentCategory || (currentCategory.escalationChain?.length || 0) <= 1) {
      showNotification("Each category must maintain at least 1 escalation tier.", "error");
      return;
    }
    const updatedChain = currentCategory.escalationChain
      .filter((_, i) => i !== index)
      .map((tier, idx) => ({ ...tier, tierLevel: idx + 1 }));
    updateCurrentCategoryField("escalationChain", updatedChain);
  };

  // Save ALL Changes to Central Configuration Object
  const handleSaveToCentralConfig = async () => {
    setIsSaving(true);
    try {
      const categoryMap: Record<string, CategorySlaConfig> = {};
      categories.forEach((c) => {
        categoryMap[c.id] = {
          ...c,
          lastModifiedAt: Date.now(),
          lastModifiedBy: user?.name ? `${user.name} (${user.role})` : "State System Admin",
        };
      });

      const payload = {
        globalSlaConfig: globalSla,
        categoryConfigs: categoryMap,
        savedBy: user?.name ? `${user.name} (${user.role})` : "State Admin Authority",
      };

      const res = await fetch("/api/admin/central-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        showNotification("Central SLA Configuration and Escalation Chains saved successfully!", "success");
        setLastSavedInfo({
          at: Date.now(),
          by: payload.savedBy,
          version: data.centralConfig?.version || lastSavedInfo.version,
        });
        if (onConfigChange) onConfigChange();
      } else {
        showNotification(data.error || "Failed to persist configuration.", "error");
      }
    } catch (err: any) {
      console.error("Save error:", err);
      showNotification("Network error while saving central configuration.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  // Reset to Statutory State Defaults
  const handleResetToStatutoryDefaults = async () => {
    if (!window.confirm("Are you sure you want to reset all category SLA hours and escalation chains to Tamil Nadu Statutory State Standards?")) {
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/category-sla-configs/reset", { method: "POST" });
      const data = await res.json();
      if (data.success && data.categories) {
        setCategories(data.categories);
        if (data.categories.length > 0) {
          setSelectedCategoryId(data.categories[0].id);
        }
        showNotification("Reset to Tamil Nadu Statutory State Standards complete.", "success");
        if (onConfigChange) onConfigChange();
      }
    } catch (err) {
      console.error("Reset error:", err);
      showNotification("Failed to reset configurations.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  // Create New Category
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    const id = newCatName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "_")
      .substring(0, 24);

    const baseH = Number(newCatBaseHours) || 24;

    const newCategoryObj: CategorySlaConfig = {
      id,
      categoryName: newCatName.trim(),
      shortCode: newCatName.substring(0, 4).toUpperCase(),
      icon: newCatIcon || "build",
      department: newCatDept,
      baseSlaHours: baseH,
      prioritySlaHours: {
        CRITICAL: Math.max(2, Math.round(baseH * 0.25)),
        HIGH: Math.max(4, Math.round(baseH * 0.5)),
        MEDIUM: baseH,
        LOW: Math.round(baseH * 1.5),
      },
      warningThresholdPercent: 75,
      autoEscalationEnabled: true,
      statutoryActReference: "Tamil Nadu Urban Local Bodies Act 1998",
      description: `Civic complaints related to ${newCatName}. Managed by ${newCatDept}.`,
      isActive: true,
      lastModifiedBy: user?.name || "State Admin",
      lastModifiedAt: Date.now(),
      escalationChain: DEFAULT_ESCALATION_LEVELS.map((level) => ({
        tierLevel: level.level,
        title: level.title,
        role: level.role,
        authorityName: level.authorityName,
        durationHours: level.defaultSlaHours,
        notificationChannels: ["SMS", "WhatsApp", "Portal Alert"],
        actionMandate: `Statutory inspection for ${newCatName}`,
        penaltyWarning: "Service record review on non-compliance",
        autoEscalateOnBreach: true,
      })),
    };

    setCategories((prev) => [...prev, newCategoryObj]);
    setSelectedCategoryId(id);
    setShowAddModal(false);
    setNewCatName("");
    showNotification(`New category '${newCategoryObj.categoryName}' created. Remember to click 'Save to Central Config'.`, "success");
  };

  // Delete Category
  const handleDeleteCategory = (catId: string, name: string) => {
    if (categories.length <= 1) {
      showNotification("Cannot delete the only remaining category.", "error");
      return;
    }
    if (!window.confirm(`Are you sure you want to remove '${name}' from dynamic routing?`)) {
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== catId));
    if (selectedCategoryId === catId) {
      const remaining = categories.filter((c) => c.id !== catId);
      if (remaining.length > 0) setSelectedCategoryId(remaining[0].id);
    }
    showNotification(`Category '${name}' deleted. Save changes to persist.`, "success");
  };

  // Run Simulation
  const handleRunSimulation = async () => {
    if (!currentCategory) return;
    setIsSimulating(true);
    try {
      const res = await fetch("/api/admin/category-sla-configs/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: currentCategory.id,
          priority: simPriority,
          priorityScore: simScore,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSimulationResult(data.simulation);
      }
    } catch (err) {
      console.error("Simulation error:", err);
    } finally {
      setIsSimulating(false);
    }
  };

  // Filtered categories list
  const filteredCategories = categories.filter((cat) => {
    const matchesSearch =
      cat.categoryName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cat.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cat.shortCode.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDept = selectedDeptFilter === "all" || cat.department === selectedDeptFilter;
    return matchesSearch && matchesDept;
  });

  return (
    <div id="dynamic-sla-escalation-panel" className="space-y-6">
      {/* Top Header Card */}
      <div className="glass-card rounded-3xl border border-white/10 p-5 sm:p-6 bg-gradient-to-r from-slate-900/90 via-black/80 to-slate-900/90 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-orange-500/20 text-orange-400 border border-orange-500/40 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">admin_panel_settings</span>
                State Administrator Console
              </span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                Live Persistence Active
              </span>
              <span className="text-[10px] text-white/50 font-mono">v{lastSavedInfo.version}</span>
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
              Dynamic SLA & Escalation Hierarchy Panel
            </h1>
            <p className="text-xs text-white/60 max-w-2xl">
              Statutory configuration engine: define category-specific base SLA resolution windows, strict priority-tier matrices, and custom multi-tier escalation chains with automatic notification dispatch.
            </p>
          </div>

          {/* Action Bar */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={handleResetToStatutoryDefaults}
              className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              title="Reset all settings to Tamil Nadu State Statutory standards"
            >
              <span className="material-symbols-outlined text-sm">restart_alt</span>
              Reset Standards
            </button>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="px-3.5 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">add_circle</span>
              New Category
            </button>

            <button
              type="button"
              onClick={handleSaveToCentralConfig}
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider shadow-[0_0_20px_rgba(249,115,22,0.4)] transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-sm">
                {isSaving ? "sync" : "cloud_sync"}
              </span>
              {isSaving ? "Persisting Changes..." : "Save to Central Config"}
            </button>
          </div>
        </div>

        {/* Status notification toast inside card */}
        {statusMessage && (
          <div
            className={`mt-4 p-3 rounded-xl border flex items-center justify-between text-xs font-bold animate-fadeIn ${
              statusMessage.type === "success"
                ? "bg-emerald-950/80 border-emerald-500/50 text-emerald-300"
                : "bg-red-950/80 border-red-500/50 text-red-300"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-base">
                {statusMessage.type === "success" ? "check_circle" : "error"}
              </span>
              <span>{statusMessage.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-white/60 hover:text-white cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          </div>
        )}

        {/* Audit footer */}
        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-white/40 flex-wrap gap-2">
          <div>
            Last persisted:{" "}
            <span className="text-white/70 font-semibold">
              {new Date(lastSavedInfo.at).toLocaleDateString()} at{" "}
              {new Date(lastSavedInfo.at).toLocaleTimeString()}
            </span>
          </div>
          <div>
            Authorized by: <span className="text-orange-400 font-semibold">{lastSavedInfo.by}</span>
          </div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveSubTab("editor")}
          className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeSubTab === "editor"
              ? "bg-orange-500 text-black shadow-[0_0_15px_rgba(249,115,22,0.3)]"
              : "bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
          }`}
        >
          <span className="material-symbols-outlined text-sm">tune</span>
          Category SLA & Escalation Chains ({categories.length})
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveSubTab("simulator");
            handleRunSimulation();
          }}
          className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeSubTab === "simulator"
              ? "bg-orange-500 text-black shadow-[0_0_15px_rgba(249,115,22,0.3)]"
              : "bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
          }`}
        >
          <span className="material-symbols-outlined text-sm">play_circle</span>
          Live SLA & Milestone Simulator
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("global")}
          className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeSubTab === "global"
              ? "bg-orange-500 text-black shadow-[0_0_15px_rgba(249,115,22,0.3)]"
              : "bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
          }`}
        >
          <span className="material-symbols-outlined text-sm">settings_suggest</span>
          Global Fallback Matrix
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("json")}
          className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeSubTab === "json"
              ? "bg-orange-500 text-black shadow-[0_0_15px_rgba(249,115,22,0.3)]"
              : "bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
          }`}
        >
          <span className="material-symbols-outlined text-sm">code</span>
          Raw Config JSON
        </button>
      </div>

      {isLoading ? (
        <div className="glass-card rounded-3xl border border-white/10 p-12 text-center text-white/50 space-y-3">
          <span className="material-symbols-outlined text-4xl animate-spin text-orange-400">
            progress_activity
          </span>
          <p className="text-sm font-bold">Synchronizing Central Configuration Repository...</p>
        </div>
      ) : (
        <>
          {/* TAB 1: CATEGORY SLA & ESCALATION EDITOR */}
          {activeSubTab === "editor" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Categories Selector & Filters (4 cols) */}
              <div className="lg:col-span-4 space-y-4">
                <div className="glass-card rounded-2xl border border-white/10 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-sm text-orange-400">category</span>
                      Complaint Categories
                    </h3>
                    <span className="text-[10px] bg-white/10 text-white/60 font-bold px-2 py-0.5 rounded-full">
                      {filteredCategories.length} available
                    </span>
                  </div>

                  {/* Search input */}
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-2.5 text-white/40 text-sm">
                      search
                    </span>
                    <input
                      type="text"
                      placeholder="Filter category or department..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-white text-xs placeholder:text-white/30 outline-none focus:border-orange-500"
                    />
                  </div>

                  {/* Department filter */}
                  <select
                    value={selectedDeptFilter}
                    onChange={(e) => setSelectedDeptFilter(e.target.value)}
                    className="w-full p-2 rounded-xl bg-slate-900/80 border border-white/10 text-white/80 text-xs outline-none focus:border-orange-500"
                  >
                    <option value="all">All State Departments</option>
                    {DEPARTMENT_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>

                  {/* Category cards list */}
                  <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
                    {filteredCategories.map((cat) => {
                      const isSelected = cat.id === selectedCategoryId;
                      const tiersCount = cat.escalationChain?.length || 0;

                      return (
                        <div
                          key={cat.id}
                          onClick={() => setSelectedCategoryId(cat.id)}
                          className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col gap-2 ${
                            isSelected
                              ? "bg-orange-500/15 border-orange-500/60 shadow-[0_0_15px_rgba(249,115,22,0.15)]"
                              : "bg-black/40 border-white/10 hover:border-white/20 hover:bg-white/5"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <div
                                className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm border ${
                                  isSelected
                                    ? "bg-orange-500 text-black border-orange-400"
                                    : "bg-white/10 text-white/80 border-white/15"
                                }`}
                              >
                                <span className="material-symbols-outlined text-base">
                                  {cat.icon || "build"}
                                </span>
                              </div>
                              <div>
                                <h4 className="text-xs font-bold text-white leading-tight">
                                  {cat.categoryName}
                                </h4>
                                <p className="text-[10px] text-white/50 mt-0.5 line-clamp-1">
                                  {cat.department}
                                </p>
                              </div>
                            </div>

                            <span
                              className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 ${
                                isSelected
                                  ? "bg-orange-500 text-black font-bold"
                                  : "bg-white/10 text-white/70"
                              }`}
                            >
                              {cat.shortCode}
                            </span>
                          </div>

                          {/* Quick SLA Tags */}
                          <div className="flex items-center justify-between text-[10px] pt-1 border-t border-white/5">
                            <div className="flex items-center gap-2">
                              <span className="text-orange-400 font-black">
                                Base: {cat.baseSlaHours}h
                              </span>
                              <span className="text-white/40">•</span>
                              <span className="text-red-400 font-bold">
                                Crit: {cat.prioritySlaHours?.CRITICAL || 12}h
                              </span>
                            </div>
                            <span className="text-blue-400 font-bold bg-blue-500/10 px-1.5 py-0.5 rounded">
                              {tiersCount} Tiers
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column: Deep Configurator for Selected Category (8 cols) */}
              {currentCategory ? (
                <div className="lg:col-span-8 space-y-6">
                  {/* Category Header & Base SLA */}
                  <div className="glass-card rounded-3xl border border-white/10 p-5 sm:p-6 space-y-5 bg-gradient-to-br from-black/80 to-slate-900/60">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-orange-500/20 border border-orange-500/40 text-orange-400 flex items-center justify-center text-xl shrink-0">
                          <span className="material-symbols-outlined">{currentCategory.icon}</span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-base sm:text-lg font-black text-white">
                              {currentCategory.categoryName}
                            </h2>
                            <span className="text-[10px] bg-orange-500/10 text-orange-400 border border-orange-500/30 px-2 py-0.5 rounded-full font-mono font-bold">
                              ID: {currentCategory.id}
                            </span>
                          </div>
                          <p className="text-xs text-white/60 mt-0.5">
                            Jurisdiction: <span className="text-white font-semibold">{currentCategory.department}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(currentCategory.id, currentCategory.categoryName)}
                          className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-sm">delete</span>
                          Delete
                        </button>
                      </div>
                    </div>

                    {/* Basic Category Settings */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[11px] font-black text-white/70 uppercase tracking-wider block mb-1.5">
                          Department Jurisdiction
                        </label>
                        <select
                          value={currentCategory.department}
                          onChange={(e) => updateCurrentCategoryField("department", e.target.value)}
                          className="w-full p-2.5 rounded-xl bg-slate-900 border border-white/20 text-white text-xs font-bold outline-none focus:border-orange-500"
                        >
                          {DEPARTMENT_OPTIONS.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-black text-white/70 uppercase tracking-wider block mb-1.5">
                          Statutory Act / Govt Order Citation
                        </label>
                        <input
                          type="text"
                          value={currentCategory.statutoryActReference || ""}
                          onChange={(e) => updateCurrentCategoryField("statutoryActReference", e.target.value)}
                          placeholder="e.g. Tamil Nadu Municipal Act 1920 § 134"
                          className="w-full p-2.5 rounded-xl bg-slate-900 border border-white/20 text-white text-xs font-mono outline-none focus:border-orange-500"
                        />
                      </div>
                    </div>

                    {/* Base SLA Hours Section */}
                    <div className="bg-black/60 rounded-2xl p-4 border border-orange-500/30 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <span className="text-xs font-black text-orange-400 uppercase tracking-wider flex items-center gap-1">
                            <span className="material-symbols-outlined text-sm">timer</span>
                            Base Resolution SLA (Standard Priority)
                          </span>
                          <p className="text-[11px] text-white/60">
                            Primary baseline resolution window applied upon complaint classification.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="1"
                            max="720"
                            value={currentCategory.baseSlaHours}
                            onChange={(e) =>
                              updateCurrentCategoryField("baseSlaHours", Math.max(1, Number(e.target.value)))
                            }
                            className="w-20 p-2 rounded-xl bg-slate-900 border border-orange-500/60 text-orange-400 font-black text-base text-center outline-none focus:border-orange-400"
                          />
                          <span className="text-xs font-bold text-white/70">Hours</span>
                        </div>
                      </div>

                      {/* Quick Presets */}
                      <div className="pt-2">
                        <span className="text-[10px] text-white/40 uppercase tracking-wider font-bold block mb-1.5">
                          Apply Statutory Preset:
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5">
                          {QUICK_PRESETS.map((preset) => (
                            <button
                              key={preset.hours}
                              type="button"
                              onClick={() => updateCurrentCategoryField("baseSlaHours", preset.hours)}
                              className={`p-1.5 rounded-lg border text-center transition-all cursor-pointer ${
                                currentCategory.baseSlaHours === preset.hours
                                  ? "bg-orange-500 text-black border-orange-400 font-black text-xs"
                                  : "bg-white/5 hover:bg-white/10 border-white/10 text-white/70 text-[11px] font-bold"
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Priority-Specific SLA Breakdown Matrix */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-sm text-yellow-400">speed</span>
                          Priority-Specific SLA Overrides
                        </h3>
                        <span className="text-[10px] text-white/50">
                          Enforced based on AI priority assessment
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                        {/* Critical */}
                        <div className="p-3 rounded-2xl bg-red-950/30 border border-red-500/40 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-red-400">🚨 CRITICAL</span>
                            <span className="text-[9px] bg-red-500/20 text-red-300 px-1.5 py-0.5 rounded font-bold">
                              Score 90-100
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min="1"
                              max="168"
                              value={currentCategory.prioritySlaHours?.CRITICAL || 12}
                              onChange={(e) => updatePriorityHours("CRITICAL", Number(e.target.value))}
                              className="w-full p-2 rounded-xl bg-slate-900 border border-red-500/30 text-white font-black text-sm text-center outline-none focus:border-red-500"
                            />
                            <span className="text-xs font-bold text-white/60">h</span>
                          </div>
                        </div>

                        {/* High */}
                        <div className="p-3 rounded-2xl bg-orange-950/30 border border-orange-500/40 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-orange-400">⚡ HIGH</span>
                            <span className="text-[9px] bg-orange-500/20 text-orange-300 px-1.5 py-0.5 rounded font-bold">
                              Score 80-89
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min="1"
                              max="168"
                              value={currentCategory.prioritySlaHours?.HIGH || 24}
                              onChange={(e) => updatePriorityHours("HIGH", Number(e.target.value))}
                              className="w-full p-2 rounded-xl bg-slate-900 border border-orange-500/30 text-white font-black text-sm text-center outline-none focus:border-orange-500"
                            />
                            <span className="text-xs font-bold text-white/60">h</span>
                          </div>
                        </div>

                        {/* Medium */}
                        <div className="p-3 rounded-2xl bg-yellow-950/30 border border-yellow-500/40 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-yellow-400">🟡 MEDIUM</span>
                            <span className="text-[9px] bg-yellow-500/20 text-yellow-300 px-1.5 py-0.5 rounded font-bold">
                              Score 70-79
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min="1"
                              max="168"
                              value={currentCategory.prioritySlaHours?.MEDIUM || 48}
                              onChange={(e) => updatePriorityHours("MEDIUM", Number(e.target.value))}
                              className="w-full p-2 rounded-xl bg-slate-900 border border-yellow-500/30 text-white font-black text-sm text-center outline-none focus:border-yellow-500"
                            />
                            <span className="text-xs font-bold text-white/60">h</span>
                          </div>
                        </div>

                        {/* Low */}
                        <div className="p-3 rounded-2xl bg-blue-950/30 border border-blue-500/40 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-blue-400">🔵 LOW</span>
                            <span className="text-[9px] bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded font-bold">
                              Score &lt;70
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min="1"
                              max="336"
                              value={currentCategory.prioritySlaHours?.LOW || 72}
                              onChange={(e) => updatePriorityHours("LOW", Number(e.target.value))}
                              className="w-full p-2 rounded-xl bg-slate-900 border border-blue-500/30 text-white font-black text-sm text-center outline-none focus:border-blue-500"
                            />
                            <span className="text-xs font-bold text-white/60">h</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Pre-Breach Early Warning Threshold */}
                    <div className="p-3.5 rounded-2xl bg-purple-950/30 border border-purple-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-black text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-sm">notifications_active</span>
                          Pre-Breach Early Warning Notification
                        </span>
                        <p className="text-[11px] text-white/60">
                          Dispatches automated SMS/WhatsApp alerts when SLA window reaches percentage elapsed.
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min="50"
                          max="95"
                          step="5"
                          value={currentCategory.warningThresholdPercent || 75}
                          onChange={(e) =>
                            updateCurrentCategoryField("warningThresholdPercent", Number(e.target.value))
                          }
                          className="w-28 accent-purple-500 cursor-pointer"
                        />
                        <span className="text-xs font-black text-purple-300 bg-purple-500/20 px-2.5 py-1 rounded-xl border border-purple-500/30">
                          {currentCategory.warningThresholdPercent || 75}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Dynamic Escalation Chain Builder */}
                  <div className="glass-card rounded-3xl border border-white/10 p-5 sm:p-6 space-y-5 bg-black/70">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
                      <div>
                        <h3 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                          <span className="material-symbols-outlined text-orange-400">account_tree</span>
                          Configurable Escalation Chain ({currentCategory.escalationChain?.length || 0} Tiers)
                        </h3>
                        <p className="text-xs text-white/60">
                          Designated hierarchy path followed when SLA timers breach without verified action evidence.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddTier}
                        className="px-3.5 py-2 rounded-xl bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/40 text-orange-400 text-xs font-black transition-all flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-sm">add</span>
                        Append Authority Tier
                      </button>
                    </div>

                    {/* Step-by-Step Tiers List */}
                    <div className="space-y-4">
                      {currentCategory.escalationChain?.map((tier, index) => {
                        const isApex = tier.tierLevel === 7;
                        const isSenior = tier.tierLevel >= 5;

                        return (
                          <div
                            key={tier.tierLevel}
                            className={`rounded-2xl border p-4 sm:p-5 transition-all space-y-3.5 relative ${
                              isApex
                                ? "bg-red-950/20 border-red-500/40 shadow-[0_0_20px_rgba(239,68,68,0.1)]"
                                : isSenior
                                ? "bg-orange-950/20 border-orange-500/30"
                                : "bg-slate-900/60 border-white/10"
                            }`}
                          >
                            {/* Tier Header */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 flex-wrap">
                                <div
                                  className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center border ${
                                    isApex
                                      ? "bg-red-500 text-white border-red-400"
                                      : isSenior
                                      ? "bg-orange-500 text-black border-orange-400"
                                      : "bg-blue-500/20 text-blue-400 border-blue-500/30"
                                  }`}
                                >
                                  L{tier.tierLevel}
                                </div>
                                <span className="text-xs font-black text-white uppercase tracking-wider">
                                  {tier.title}
                                </span>
                                {isApex && (
                                  <span className="text-[9px] bg-red-500 text-white font-black px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse">
                                    Supreme Apex Authority
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2 self-end sm:self-auto">
                                <div className="flex items-center gap-1.5 bg-black/60 px-2.5 py-1 rounded-xl border border-white/10">
                                  <span className="text-[10px] text-white/50 font-bold uppercase">
                                    Allocated SLA:
                                  </span>
                                  <input
                                    type="number"
                                    min="1"
                                    max="168"
                                    value={tier.durationHours}
                                    onChange={(e) =>
                                      updateTierField(index, "durationHours", Math.max(1, Number(e.target.value)))
                                    }
                                    className="w-12 text-center bg-transparent text-orange-400 font-black text-xs outline-none"
                                  />
                                  <span className="text-[10px] text-white/70 font-bold">h</span>
                                </div>

                                {currentCategory.escalationChain.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveTier(index)}
                                    className="w-7 h-7 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 flex items-center justify-center transition-all cursor-pointer"
                                    title="Remove this tier"
                                  >
                                    <span className="material-symbols-outlined text-xs">close</span>
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Designation & Officer Name Inputs */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="text-[10px] font-black text-white/50 uppercase tracking-wider block mb-1">
                                  Designated Authority Title / Role
                                </label>
                                <input
                                  type="text"
                                  value={tier.role}
                                  onChange={(e) => updateTierField(index, "role", e.target.value)}
                                  className="w-full p-2 rounded-xl bg-black/50 border border-white/10 text-white text-xs font-semibold outline-none focus:border-orange-500"
                                  placeholder="e.g. Junior Engineer / Field Inspector"
                                />
                              </div>

                              <div>
                                <label className="text-[10px] font-black text-white/50 uppercase tracking-wider block mb-1">
                                  Designated Officer / Authority Name
                                </label>
                                <input
                                  type="text"
                                  value={tier.authorityName}
                                  onChange={(e) => updateTierField(index, "authorityName", e.target.value)}
                                  className="w-full p-2 rounded-xl bg-black/50 border border-white/10 text-orange-300 text-xs font-bold outline-none focus:border-orange-500"
                                  placeholder="e.g. K. Vignesh (Ward Field Engineer)"
                                />
                              </div>
                            </div>

                            {/* Action Mandate & Penalty Note */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="text-[10px] font-black text-white/50 uppercase tracking-wider block mb-1">
                                  Statutory Action Mandate
                                </label>
                                <input
                                  type="text"
                                  value={tier.actionMandate || ""}
                                  onChange={(e) => updateTierField(index, "actionMandate", e.target.value)}
                                  className="w-full p-2 rounded-xl bg-black/50 border border-white/10 text-white/90 text-xs outline-none focus:border-orange-500"
                                  placeholder="e.g. Mandatory On-site GPS barricading & work order"
                                />
                              </div>

                              <div>
                                <label className="text-[10px] font-black text-white/50 uppercase tracking-wider block mb-1">
                                  Service Record Penalty Warning
                                </label>
                                <input
                                  type="text"
                                  value={tier.penaltyWarning || ""}
                                  onChange={(e) => updateTierField(index, "penaltyWarning", e.target.value)}
                                  className="w-full p-2 rounded-xl bg-black/50 border border-white/10 text-red-300/80 text-xs outline-none focus:border-red-500"
                                  placeholder="e.g. Adverse citation in Monthly Performance Audit"
                                />
                              </div>
                            </div>

                            {/* Notification Channels Selection */}
                            <div className="pt-1 flex items-center justify-between flex-wrap gap-2">
                              <span className="text-[10px] font-bold text-white/40 uppercase tracking-wider">
                                Automated Dispatch Channels:
                              </span>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {NOTIFICATION_CHANNELS.map((ch) => {
                                  const isChecked = (tier.notificationChannels || []).includes(ch);
                                  return (
                                    <button
                                      key={ch}
                                      type="button"
                                      onClick={() => toggleTierNotificationChannel(index, ch)}
                                      className={`px-2 py-1 rounded-lg text-[10px] font-black border transition-all cursor-pointer ${
                                        isChecked
                                          ? "bg-orange-500/20 text-orange-400 border-orange-500/40"
                                          : "bg-white/5 text-white/40 border-white/10 hover:text-white/70"
                                      }`}
                                    >
                                      {isChecked ? `✓ ${ch}` : ch}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* TAB 2: LIVE SLA & ESCALATION SIMULATOR */}
          {activeSubTab === "simulator" && (
            <div className="glass-card rounded-3xl border border-white/10 p-5 sm:p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div>
                  <h2 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                    <span className="material-symbols-outlined text-orange-400">speed</span>
                    Live SLA & Authority Escalation Progression Simulator
                  </h2>
                  <p className="text-xs text-white/60">
                    Simulate real complaint filing with configured SLA parameters to verify timeline deadlines, warning triggers, and exact authority dispatch milestones.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleRunSimulation}
                  disabled={isSimulating}
                  className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-black font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-[0_0_15px_rgba(249,115,22,0.3)]"
                >
                  <span className="material-symbols-outlined text-sm">play_arrow</span>
                  {isSimulating ? "Calculating Path..." : "Run Simulation Test"}
                </button>
              </div>

              {/* Simulation Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-black/60 border border-white/10">
                <div>
                  <label className="text-[11px] font-black text-white/70 uppercase tracking-wider block mb-1.5">
                    Target Category
                  </label>
                  <select
                    value={selectedCategoryId}
                    onChange={(e) => setSelectedCategoryId(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-white/20 text-white text-xs font-bold outline-none focus:border-orange-500"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.categoryName} ({c.department})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-black text-white/70 uppercase tracking-wider block mb-1.5">
                    Priority Tier Classification
                  </label>
                  <select
                    value={simPriority}
                    onChange={(e) => setSimPriority(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-white/20 text-white text-xs font-bold outline-none focus:border-orange-500"
                  >
                    <option value="CRITICAL">🚨 CRITICAL (Emergency / Hazard)</option>
                    <option value="HIGH">⚡ HIGH (Major Impact)</option>
                    <option value="MEDIUM">🟡 MEDIUM (Standard Issue)</option>
                    <option value="LOW">🔵 LOW (Routine)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-black text-white/70 uppercase tracking-wider block mb-1.5">
                    Civic Priority Score (0-100)
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="10"
                      max="100"
                      value={simScore}
                      onChange={(e) => setSimScore(Number(e.target.value))}
                      className="w-full accent-orange-500 cursor-pointer"
                    />
                    <span className="text-sm font-black text-orange-400 font-mono w-10 text-right">
                      {simScore}
                    </span>
                  </div>
                </div>
              </div>

              {/* Simulation Output Dashboard */}
              {simulationResult && (
                <div className="space-y-5 animate-fadeIn">
                  {/* Summary Metric Strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="p-4 rounded-2xl bg-black/60 border border-orange-500/40 space-y-1">
                      <span className="text-[10px] font-black text-white/50 uppercase tracking-wider">
                        Initial SLA Deadline
                      </span>
                      <div className="text-xl font-black text-orange-400">
                        {simulationResult.calculatedSlaHours} Hours
                      </div>
                      <p className="text-[11px] text-white/60 font-mono">
                        Expires: {simulationResult.deadlineFormatted}
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-black/60 border border-purple-500/40 space-y-1">
                      <span className="text-[10px] font-black text-white/50 uppercase tracking-wider">
                        Pre-Breach Warning Alert
                      </span>
                      <div className="text-xl font-black text-purple-400">
                        Active Pre-Ping
                      </div>
                      <p className="text-[11px] text-white/60 font-mono">
                        Alert at: {simulationResult.warningTimeFormatted}
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-black/60 border border-blue-500/40 space-y-1">
                      <span className="text-[10px] font-black text-white/50 uppercase tracking-wider">
                        Total Escalation Scope
                      </span>
                      <div className="text-xl font-black text-blue-400">
                        {simulationResult.chainMilestones?.length || 0} Tiers
                      </div>
                      <p className="text-[11px] text-white/60 font-mono">
                        Max Window: {simulationResult.totalEscalationWindowHours}h
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-black/60 border border-emerald-500/40 space-y-1">
                      <span className="text-[10px] font-black text-white/50 uppercase tracking-wider">
                        Assigned Department
                      </span>
                      <div className="text-xs font-black text-emerald-400 line-clamp-1">
                        {simulationResult.department}
                      </div>
                      <p className="text-[11px] text-white/60">
                        Smart Auto-Assignment
                      </p>
                    </div>
                  </div>

                  {/* Visual Milestone Progression */}
                  <div className="p-5 rounded-2xl bg-black/70 border border-white/10 space-y-4">
                    <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                      <span className="material-symbols-outlined text-sm text-orange-400">timeline</span>
                      Time-Bound Authority Progression Timeline
                    </h3>

                    <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-orange-500 before:via-blue-500 before:to-red-500">
                      {simulationResult.chainMilestones?.map((tier: any, i: number) => {
                        const isApex = tier.tierLevel === 7;

                        return (
                          <div key={tier.tierLevel} className="relative group">
                            {/* Step Node Dot */}
                            <div
                              className={`absolute -left-6 top-1 w-5 h-5 rounded-full border-2 flex items-center justify-center text-[9px] font-black ${
                                isApex
                                  ? "bg-red-500 border-white text-white"
                                  : "bg-slate-900 border-orange-500 text-orange-400"
                              }`}
                            >
                              {tier.tierLevel}
                            </div>

                            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-white/10 space-y-1.5">
                              <div className="flex items-center justify-between flex-wrap gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-black text-white uppercase tracking-wider">
                                    {tier.title}
                                  </span>
                                  <span className="text-[10px] bg-orange-500/20 text-orange-300 px-2 py-0.5 rounded font-bold">
                                    {tier.role}
                                  </span>
                                </div>

                                <span className="text-[11px] font-mono text-orange-400 font-bold">
                                  +{tier.durationHours}h Window (Escalates at {tier.escalationTimeFormatted})
                                </span>
                              </div>

                              <p className="text-xs text-white/80 font-medium">
                                Designated Officer: <span className="text-white font-bold">{tier.authorityName}</span>
                              </p>

                              <div className="flex items-center justify-between text-[11px] text-white/60 pt-1 border-t border-white/5 flex-wrap gap-2">
                                <span>Mandate: {tier.actionMandate}</span>
                                <div className="flex items-center gap-1">
                                  <span className="text-white/40">Channels:</span>
                                  <span className="text-blue-400 font-bold">
                                    {tier.notificationChannels.join(", ")}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: GLOBAL FALLBACK MATRIX */}
          {activeSubTab === "global" && (
            <div className="glass-card rounded-3xl border border-white/10 p-5 sm:p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div>
                  <h2 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                    <span className="material-symbols-outlined text-orange-400">settings_suggest</span>
                    Global Fallback SLA Parameters
                  </h2>
                  <p className="text-xs text-white/60">
                    Applied when a complaint does not match any specific category SLA override.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-black/60 border border-red-500/30 space-y-2">
                  <span className="text-xs font-black text-red-400 uppercase tracking-wider">
                    Critical Priority SLA
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max="168"
                      value={globalSla.criticalSlaHours}
                      onChange={(e) => setGlobalSla({ ...globalSla, criticalSlaHours: Number(e.target.value) })}
                      className="w-24 p-2 rounded-xl bg-slate-900 border border-white/20 text-white font-black text-sm"
                    />
                    <span className="text-xs font-bold text-white/70">Hours</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-black/60 border border-orange-500/30 space-y-2">
                  <span className="text-xs font-black text-orange-400 uppercase tracking-wider">
                    High Priority SLA
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max="168"
                      value={globalSla.highSlaHours}
                      onChange={(e) => setGlobalSla({ ...globalSla, highSlaHours: Number(e.target.value) })}
                      className="w-24 p-2 rounded-xl bg-slate-900 border border-white/20 text-white font-black text-sm"
                    />
                    <span className="text-xs font-bold text-white/70">Hours</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-black/60 border border-yellow-500/30 space-y-2">
                  <span className="text-xs font-black text-yellow-400 uppercase tracking-wider">
                    Medium Priority SLA
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max="168"
                      value={globalSla.mediumSlaHours}
                      onChange={(e) => setGlobalSla({ ...globalSla, mediumSlaHours: Number(e.target.value) })}
                      className="w-24 p-2 rounded-xl bg-slate-900 border border-white/20 text-white font-black text-sm"
                    />
                    <span className="text-xs font-bold text-white/70">Hours</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-black/60 border border-blue-500/30 space-y-2">
                  <span className="text-xs font-black text-blue-400 uppercase tracking-wider">
                    Low Priority SLA
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max="336"
                      value={globalSla.lowSlaHours}
                      onChange={(e) => setGlobalSla({ ...globalSla, lowSlaHours: Number(e.target.value) })}
                      className="w-24 p-2 rounded-xl bg-slate-900 border border-white/20 text-white font-black text-sm"
                    />
                    <span className="text-xs font-bold text-white/70">Hours</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-black/60 border border-purple-500/30 space-y-2">
                  <span className="text-xs font-black text-purple-400 uppercase tracking-wider">
                    Pre-Breach Warning
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max="24"
                      value={globalSla.warningThresholdHours}
                      onChange={(e) => setGlobalSla({ ...globalSla, warningThresholdHours: Number(e.target.value) })}
                      className="w-24 p-2 rounded-xl bg-slate-900 border border-white/20 text-white font-black text-sm"
                    />
                    <span className="text-xs font-bold text-white/70">Hours Before Timeout</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-black/60 border border-emerald-500/30 space-y-2 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-black text-emerald-400 uppercase tracking-wider">
                      Auto-Escalation Engine
                    </span>
                    <p className="text-[11px] text-white/60">
                      Automatic authority shift on deadline breach.
                    </p>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={globalSla.autoEscalationEnabled}
                      onChange={(e) => setGlobalSla({ ...globalSla, autoEscalationEnabled: e.target.checked })}
                      className="w-4 h-4 rounded accent-orange-500"
                    />
                    <span className="text-xs font-bold text-white">
                      {globalSla.autoEscalationEnabled ? "Enabled (Active)" : "Disabled"}
                    </span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: RAW CONFIG JSON */}
          {activeSubTab === "json" && (
            <div className="glass-card rounded-3xl border border-white/10 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <span className="material-symbols-outlined text-orange-400">code</span>
                  Central Configuration Object
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([JSON.stringify({ globalSlaConfig: globalSla, categoryConfigs: categories }, null, 2)], {
                      type: "application/json",
                    });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `civicai-sla-config-${Date.now()}.json`;
                    a.click();
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">download</span>
                  Export JSON
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-black border border-white/10 font-mono text-xs text-emerald-400 overflow-x-auto max-h-[500px]">
                <pre>
                  {JSON.stringify(
                    {
                      metadata: lastSavedInfo,
                      globalSlaConfig: globalSla,
                      categoryConfigs: categories.reduce((acc, cat) => ({ ...acc, [cat.id]: cat }), {}),
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            </div>
          )}
        </>
      )}

      {/* CREATE NEW CATEGORY MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-slate-900 border border-white/20 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                <span className="material-symbols-outlined text-orange-400">add_circle</span>
                Add New Complaint Category
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-4">
              <div>
                <label className="text-xs font-black text-white/70 uppercase tracking-wider block mb-1">
                  Category Name & Issue Type
                </label>
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="e.g. Open Borewell Hazard (ஆழ்துளை கிணறு ஆபத்து)"
                  className="w-full p-3 rounded-xl bg-black border border-white/20 text-white text-xs font-bold outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="text-xs font-black text-white/70 uppercase tracking-wider block mb-1">
                  Responsible Department
                </label>
                <select
                  value={newCatDept}
                  onChange={(e) => setNewCatDept(e.target.value)}
                  className="w-full p-3 rounded-xl bg-black border border-white/20 text-white text-xs font-bold outline-none focus:border-orange-500"
                >
                  {DEPARTMENT_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-white/70 uppercase tracking-wider block mb-1">
                    Base SLA (Hours)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="720"
                    required
                    value={newCatBaseHours}
                    onChange={(e) => setNewCatBaseHours(Number(e.target.value))}
                    className="w-full p-3 rounded-xl bg-black border border-white/20 text-orange-400 text-xs font-black outline-none focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-black text-white/70 uppercase tracking-wider block mb-1">
                    Icon Symbol
                  </label>
                  <select
                    value={newCatIcon}
                    onChange={(e) => setNewCatIcon(e.target.value)}
                    className="w-full p-3 rounded-xl bg-black border border-white/20 text-white text-xs font-bold outline-none focus:border-orange-500"
                  >
                    <option value="report_problem">⚠️ Warning (report_problem)</option>
                    <option value="construction">🚧 Road/Civil (construction)</option>
                    <option value="water_drop">💧 Water (water_drop)</option>
                    <option value="bolt">⚡ Electric (bolt)</option>
                    <option value="delete_sweep">🗑️ Sanitation (delete_sweep)</option>
                    <option value="water_damage">🌊 Drainage (water_damage)</option>
                    <option value="park">🌳 Parks/Trees (park)</option>
                    <option value="traffic">🚦 Traffic (traffic)</option>
                    <option value="health_and_safety">🏥 Public Health (health_and_safety)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-black text-xs font-black uppercase tracking-wider cursor-pointer"
                >
                  Add Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
