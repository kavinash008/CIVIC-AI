import React, { useState, useEffect } from "react";
import { CivicIssue, UserProfile } from "../types";
import { CitizenImpactSection } from "./CitizenImpactSection";
import {
  authenticateWithDigiLocker,
  sendMobileOtp,
  verifyMobileOtpAndLogin,
  DIGILOCKER_CITIZEN_PRESETS,
  DIGILOCKER_HELP_GUIDE_TAMIL,
  DigiLockerPresetCitizen,
} from "../utils/digilockerService";

interface LoginScreenProps {
  onLoginSuccess: (user: UserProfile) => void;
  user?: UserProfile;
  issues?: CivicIssue[];
  onUpdateUser?: (updatedUser: UserProfile) => void;
}

interface DepartmentPreset {
  id: string;
  name: string;
  officerName: string;
  designation: string;
  department: string;
  departmentTamil: string;
  email: string;
  defaultPassword: string;
  employeeId: string;
  role: "official" | "admin";
  jurisdiction: string;
  jurisdictionTamil: string;
  badge: string;
  icon: string;
  colorScheme: {
    bg: string;
    border: string;
    text: string;
    glow: string;
    pill: string;
  };
  avatarUrl: string;
}

const DEPARTMENT_PRESETS: DepartmentPreset[] = [
  {
    id: "roads",
    name: "Roads & Highways",
    officerName: "Er. Rajesh Kumar",
    designation: "Chief Executive Engineer (Highways & Municipal Roads)",
    department: "Roads & Municipal Engineering",
    departmentTamil: "நெடுஞ்சாலை & நகராட்சி சாலை பராமரிப்பு துறை",
    email: "roads.head@tn.gov.in",
    defaultPassword: "TnRoads@2026",
    employeeId: "TN-GOV-HWY-1082",
    role: "official",
    jurisdiction: "Potholes, Highway repairs, Bituminous overlays, Pedestrian bridges & Road safety",
    jurisdictionTamil: "சாலை பழுது, பள்ளங்கள், தார் சாலை சீரமைப்பு, மேம்பாலங்கள்",
    badge: "Road Safety Authority",
    icon: "engineering",
    colorScheme: {
      bg: "bg-amber-500/10",
      border: "border-amber-500/30",
      text: "text-amber-400",
      glow: "shadow-[0_0_15px_rgba(245,158,11,0.2)]",
      pill: "bg-amber-500 text-black",
    },
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
  },
  {
    id: "water",
    name: "Water Supply & Sewerage",
    officerName: "Er. P. Sundar",
    designation: "Superintending Engineer (Water Supply & Drainage)",
    department: "Water Supply & Sewerage Board",
    departmentTamil: "சென்னை பெருநகர குடிநீர் வழங்கல் & கழிவுநீரகற்று வாரியம் (CMWSSB)",
    email: "water.head@tn.gov.in",
    defaultPassword: "TnWater@2026",
    employeeId: "TN-GOV-WTR-2041",
    role: "official",
    jurisdiction: "Drinking water contamination, Main pipeline burst, Sewage overflow & Pumping lines",
    jurisdictionTamil: "குடிநீர் விநியோகம், குழாய் உடைப்பு, கழிவுநீர் அடைப்பு & வெளியேற்றம்",
    badge: "Metro Water Directorate",
    icon: "water_drop",
    colorScheme: {
      bg: "bg-cyan-500/10",
      border: "border-cyan-500/30",
      text: "text-cyan-400",
      glow: "shadow-[0_0_15px_rgba(6,182,212,0.2)]",
      pill: "bg-cyan-500 text-black",
    },
    avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80",
  },
  {
    id: "power",
    name: "Electricity (TANGEDCO)",
    officerName: "Er. R. Swaminathan",
    designation: "Executive Engineer (TANGEDCO Distribution & Grid)",
    department: "Electrical Department",
    departmentTamil: "தமிழ்நாடு மின் உற்பத்தி மற்றும் பகிர்மானக் கழகம் (TANGEDCO)",
    email: "tangedco.head@tn.gov.in",
    defaultPassword: "TnPower@2026",
    employeeId: "TN-GOV-TNEB-3199",
    role: "official",
    jurisdiction: "Street lights, Transformer sparks, Fallen power lines & High voltage hazards",
    jurisdictionTamil: "தெருவிளக்குகள், மின்மாற்றி பழுது, மின் கம்பி விபத்து, மின்தடை",
    badge: "TANGEDCO Power Grid",
    icon: "bolt",
    colorScheme: {
      bg: "bg-yellow-500/10",
      border: "border-yellow-500/30",
      text: "text-yellow-400",
      glow: "shadow-[0_0_15px_rgba(234,179,8,0.2)]",
      pill: "bg-yellow-500 text-black",
    },
    avatarUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&auto=format&fit=crop&q=80",
  },
  {
    id: "sanitation",
    name: "Sanitation & Public Health",
    officerName: "Dr. S. Meenakshi",
    designation: "Zonal Health Officer (Public Sanitation & Solid Waste)",
    department: "Sanitation Department",
    departmentTamil: "பொது சுகாதாரம் & திடக்கழிவு மேலாண்மைத் துறை",
    email: "sanitation.head@tn.gov.in",
    defaultPassword: "TnSanitary@2026",
    employeeId: "TN-GOV-SNT-4412",
    role: "official",
    jurisdiction: "Solid waste, Garbage dump clearance, Storm drain desilting, Anti-mosquito fogging",
    jurisdictionTamil: "குப்பை மேலாண்மை, திடக்கழிவு அகற்றுதல், மழைநீர் வடிகால் தூய்மை",
    badge: "Public Health Directorate",
    icon: "cleaning_services",
    colorScheme: {
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/30",
      text: "text-emerald-400",
      glow: "shadow-[0_0_15px_rgba(16,185,129,0.2)]",
      pill: "bg-emerald-500 text-black",
    },
    avatarUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80",
  },
  {
    id: "admin",
    name: "State Super Admin (CM Cell)",
    officerName: "Dr. K. Radhakrishnan IAS",
    designation: "Principal Secretary to Government (State Civic Directorate / CM Cell)",
    department: "All Departments",
    departmentTamil: "மாநில தலைமை செயலகம் & முதலமைச்சர் தனிப்பிரிவு (CM Cell)",
    email: "admin@tn.gov.in",
    defaultPassword: "TnAdmin@2026",
    employeeId: "TN-GOV-IAS-0001",
    role: "admin",
    jurisdiction: "Statewide cross-department command, Inter-agency coordination & Minister escalations",
    jurisdictionTamil: "அனைத்து துறைகள் ஒருங்கிணைப்பு & முதலமைச்சர் அளவிலான தீர்வு",
    badge: "State Civic Directorate",
    icon: "shield_person",
    colorScheme: {
      bg: "bg-blue-500/10",
      border: "border-blue-500/30",
      text: "text-blue-400",
      glow: "shadow-[0_0_15px_rgba(59,130,246,0.2)]",
      pill: "bg-blue-500 text-white",
    },
    avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
  },
];

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  user,
  issues = [],
  onUpdateUser,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<"login" | "profile">("login");
  const [portalMode, setPortalMode] = useState<"department" | "citizen">(
    user?.role === "official" || user?.role === "admin" ? "department" : "citizen"
  );

  // Department Portal State
  const [selectedDeptId, setSelectedDeptId] = useState<string>("roads");
  const [deptEmail, setDeptEmail] = useState<string>("roads.head@tn.gov.in");
  const [deptPassword, setDeptPassword] = useState<string>("TnRoads@2026");
  const [showDeptPassword, setShowDeptPassword] = useState<boolean>(false);
  const [deptLoginError, setDeptLoginError] = useState<string | null>(null);
  const [isSubmittingDept, setIsSubmittingDept] = useState<boolean>(false);

  // Citizen Authentication State (Mobile OTP & DigiLocker Aadhaar e-KYC)
  const [citizenAuthMode, setCitizenAuthMode] = useState<"mobile_otp" | "digilocker">("mobile_otp");
  const [citizenStep, setCitizenStep] = useState<"mobile" | "otp">("mobile");
  const [citizenMobile, setCitizenMobile] = useState("9840122334");
  const [citizenNameInput, setCitizenNameInput] = useState("");
  const [citizenOtp, setCitizenOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpCountdown, setOtpCountdown] = useState(45);
  const [otpSentMessage, setOtpSentMessage] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpDemoCode, setOtpDemoCode] = useState<string | null>("482910");

  // DigiLocker State
  const [showDigiLockerConsentModal, setShowDigiLockerConsentModal] = useState(false);
  const [showDigiLockerHelpModal, setShowDigiLockerHelpModal] = useState(false);
  const [selectedDigiLockerPresetId, setSelectedDigiLockerPresetId] = useState("anitha");
  const [customAadhaarInput, setCustomAadhaarInput] = useState("");
  const [isDigiLockerAuthenticating, setIsDigiLockerAuthenticating] = useState(false);
  const [digiLockerError, setDigiLockerError] = useState<string | null>(null);
  const [activeHelpTopicId, setActiveHelpTopicId] = useState("what_is_it");

  // Forgot Password Modal State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSubmitted, setForgotSubmitted] = useState(false);

  // OTP Countdown Timer
  useEffect(() => {
    let timer: any;
    if (citizenStep === "otp" && otpCountdown > 0) {
      timer = setInterval(() => {
        setOtpCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [citizenStep, otpCountdown]);

  const selectedDeptPreset = DEPARTMENT_PRESETS.find((d) => d.id === selectedDeptId) || DEPARTMENT_PRESETS[0];

  const handleSelectDepartment = (preset: DepartmentPreset) => {
    setSelectedDeptId(preset.id);
    setDeptEmail(preset.email);
    setDeptPassword(preset.defaultPassword);
    setDeptLoginError(null);
  };

  const handleDepartmentLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingDept(true);
    setDeptLoginError(null);

    try {
      const res = await fetch("/api/auth/department-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: deptEmail.trim(),
          password: deptPassword,
          department: selectedDeptPreset.department,
        }),
      });

      const data = await res.json();
      if (data.success && data.user) {
        onLoginSuccess(data.user);
      } else {
        setDeptLoginError(data.error || "Authentication failed. Check credentials.");
      }
    } catch (err: any) {
      setDeptLoginError("Network connection error. Please try again.");
    } finally {
      setIsSubmittingDept(false);
    }
  };

  const handleQuickPresetLogin = async (preset: DepartmentPreset) => {
    handleSelectDepartment(preset);
    setIsSubmittingDept(true);
    setDeptLoginError(null);

    try {
      const res = await fetch("/api/auth/department-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: preset.email,
          password: preset.defaultPassword,
          department: preset.department,
        }),
      });

      const data = await res.json();
      if (data.success && data.user) {
        onLoginSuccess(data.user);
      } else {
        // Fallback to local preset if server call fails
        onLoginSuccess({
          name: preset.officerName,
          email: preset.email,
          mobile: "+91 94440 12345",
          avatarUrl: preset.avatarUrl,
          role: preset.role,
          isLoggedIn: true,
          department: preset.department,
          departmentTamil: preset.departmentTamil,
          designation: preset.designation,
          employeeId: preset.employeeId,
          jurisdiction: preset.jurisdiction,
          badge: preset.badge,
          district: "Chennai Corporation",
        });
      }
    } catch (err) {
      onLoginSuccess({
        name: preset.officerName,
        email: preset.email,
        mobile: "+91 94440 12345",
        avatarUrl: preset.avatarUrl,
        role: preset.role,
        isLoggedIn: true,
        department: preset.department,
        departmentTamil: preset.departmentTamil,
        designation: preset.designation,
        employeeId: preset.employeeId,
        jurisdiction: preset.jurisdiction,
        badge: preset.badge,
        district: "Chennai Corporation",
      });
    } finally {
      setIsSubmittingDept(false);
    }
  };

  // Citizen Authentication: Send OTP to Mobile
  const handleSendMobileOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanNumber = citizenMobile.replace(/[^0-9]/g, "");
    if (cleanNumber.length < 10) {
      setOtpError("தயவுசெய்து சரியான 10-இலக்க அலைபேசி எண்ணை உள்ளிடவும் (Please enter a valid 10-digit mobile number).");
      return;
    }

    setOtpSending(true);
    setOtpError(null);

    try {
      const res = await sendMobileOtp(cleanNumber);
      if (res.success) {
        setOtpSentMessage(res.message || `OTP sent to +91 ${cleanNumber.slice(-10)}`);
        setOtpDemoCode(res.demoOtp || "482910");
        setCitizenStep("otp");
        setOtpCountdown(45);
        // Pre-focus first input
        setTimeout(() => {
          const firstInput = document.getElementById("citizen-otp-0");
          firstInput?.focus();
        }, 150);
      } else {
        setOtpError(res.error || "OTP அனுப்புவதில் சிக்கல் ஏற்பட்டது.");
      }
    } catch (err: any) {
      setOtpError("Network error. Please try again.");
    } finally {
      setOtpSending(false);
    }
  };

  // Citizen Authentication: Verify OTP & Login
  const handleVerifyMobileOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const enteredCode = citizenOtp.join("");
    if (enteredCode.length !== 6) {
      setOtpError("6-இலக்க OTP குறியீட்டை முழுமையாக உள்ளிடவும் (Please enter the complete 6-digit OTP code).");
      return;
    }

    setOtpVerifying(true);
    setOtpError(null);

    try {
      const res = await verifyMobileOtpAndLogin(
        citizenMobile,
        enteredCode,
        citizenNameInput.trim() || undefined
      );
      if (res.success && res.user) {
        onLoginSuccess(res.user);
      } else {
        setOtpError(res.error || "தவறான OTP குறியீடு. மீண்டும் முயற்சிக்கவும்.");
      }
    } catch (err: any) {
      setOtpError("சரிபார்ப்பில் பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.");
    } finally {
      setOtpVerifying(false);
    }
  };

  // Auto-fill demo OTP code for instant testing
  const handleAutoFillDemoOtp = () => {
    if (otpDemoCode && otpDemoCode.length === 6) {
      setCitizenOtp(otpDemoCode.split(""));
      setOtpError(null);
    }
  };

  // Citizen Authentication: DigiLocker Login
  const handleDigiLockerLogin = async (presetId?: string) => {
    setIsDigiLockerAuthenticating(true);
    setDigiLockerError(null);

    try {
      const res = await authenticateWithDigiLocker(
        presetId || selectedDigiLockerPresetId,
        customAadhaarInput
      );

      if (res.success && res.user) {
        setShowDigiLockerConsentModal(false);
        onLoginSuccess(res.user);
      } else {
        setDigiLockerError(res.error || "டிஜிலாக்கர் மூலம் உள்நுழைவதில் சிக்கல்.");
      }
    } catch (err: any) {
      setDigiLockerError("DigiLocker authentication connection error.");
    } finally {
      setIsDigiLockerAuthenticating(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    const cleanVal = value.replace(/[^0-9]/g, "");
    if (cleanVal.length > 1) {
      // Handle paste in single box
      handleOtpPaste(cleanVal);
      return;
    }

    const newOtp = [...citizenOtp];
    newOtp[index] = cleanVal;
    setCitizenOtp(newOtp);

    if (cleanVal && index < 5) {
      const nextInput = document.getElementById(`citizen-otp-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !citizenOtp[index] && index > 0) {
      const prevInput = document.getElementById(`citizen-otp-${index - 1}`);
      prevInput?.focus();
    }
  };

  const handleOtpPaste = (pastedText: string) => {
    const digits = pastedText.replace(/[^0-9]/g, "").slice(0, 6);
    if (!digits) return;
    const newOtp = [...citizenOtp];
    for (let i = 0; i < digits.length; i++) {
      newOtp[i] = digits[i];
    }
    setCitizenOtp(newOtp);
    const targetIdx = Math.min(digits.length, 5);
    const targetInput = document.getElementById(`citizen-otp-${targetIdx}`);
    targetInput?.focus();
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (forgotEmail.trim()) {
      setForgotSubmitted(true);
    }
  };

  return (
    <main className="max-w-[1240px] mx-auto w-full px-4 sm:px-6 py-6 space-y-6 pb-28 md:pb-12 relative z-10 text-white">
      {/* Top Header Mode Toggle */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/90 p-3.5 rounded-3xl border border-white/10 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-orange-500/20 to-amber-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 shrink-0 shadow-[0_0_15px_rgba(249,115,22,0.3)]">
            <span className="material-symbols-outlined text-2xl">account_balance</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-black text-white uppercase tracking-wider">
                Tamil Nadu Department Authority & Citizen Portal
              </h1>
              <span className="bg-orange-500/20 text-orange-400 border border-orange-500/40 text-[9px] font-black uppercase px-2 py-0.5 rounded-full">
                RBAC Security Active
              </span>
            </div>
            <p className="text-xs text-white/60">
              தமிழ்நாடு அரசு • தனித்தனி துறைசார் உயர் அதிகாரி பாதுகாப்பு அங்கீகாரம் & போர்டல்
            </p>
          </div>
        </div>

        {/* Sub-tab pills */}
        <div className="bg-black/50 p-1 rounded-2xl border border-white/10 flex text-xs font-bold uppercase tracking-wider w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveSubTab("login")}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
              activeSubTab === "login"
                ? "bg-orange-500 text-black font-black shadow-[0_0_16px_rgba(249,115,22,0.5)]"
                : "text-white/60 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-sm">login</span>
            Authentication
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab("profile")}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
              activeSubTab === "profile"
                ? "bg-orange-500 text-black font-black shadow-[0_0_16px_rgba(249,115,22,0.5)]"
                : "text-white/60 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-sm">person</span>
            Active Persona
          </button>
        </div>
      </div>

      {activeSubTab === "login" ? (
        <div className="space-y-6">
          {/* Main Portal Selector: Department Higher Authority vs Citizen */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-black/40 p-2 rounded-3xl border border-white/10">
            <button
              type="button"
              onClick={() => setPortalMode("department")}
              className={`p-4 rounded-2xl transition-all text-left flex items-center gap-3.5 cursor-pointer border ${
                portalMode === "department"
                  ? "bg-gradient-to-r from-orange-500/20 via-amber-500/10 to-transparent border-orange-500 text-white shadow-[0_0_20px_rgba(249,115,22,0.2)]"
                  : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10"
              }`}
            >
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                  portalMode === "department"
                    ? "bg-orange-500 text-black border-orange-400 font-black shadow-lg"
                    : "bg-white/10 text-white/60 border-white/10"
                }`}
              >
                <span className="material-symbols-outlined text-2xl">admin_panel_settings</span>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black uppercase tracking-wider text-white">
                    Department Higher Authority Portal
                  </h3>
                  <span className="bg-red-500/20 text-red-400 border border-red-500/40 text-[9px] font-black uppercase px-2 py-0.2 rounded-full">
                    Isolated RBAC
                  </span>
                </div>
                <p className="text-[11px] text-white/60 mt-0.5">
                  துறைசார் உயர் அதிகாரி உள்நுழைவு (Roads, Water, TANGEDCO, Sanitation, State Admin)
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPortalMode("citizen")}
              className={`p-4 rounded-2xl transition-all text-left flex items-center gap-3.5 cursor-pointer border ${
                portalMode === "citizen"
                  ? "bg-gradient-to-r from-orange-500/20 via-amber-500/10 to-transparent border-orange-500 text-white shadow-[0_0_20px_rgba(249,115,22,0.2)]"
                  : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10"
              }`}
            >
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                  portalMode === "citizen"
                    ? "bg-orange-500 text-black border-orange-400 font-black shadow-lg"
                    : "bg-white/10 text-white/60 border-white/10"
                }`}
              >
                <span className="material-symbols-outlined text-2xl">person</span>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black uppercase tracking-wider text-white">
                    Citizen & Public Grievance Portal
                  </h3>
                  <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[9px] font-black uppercase px-2 py-0.2 rounded-full">
                    Public Access
                  </span>
                </div>
                <p className="text-[11px] text-white/60 mt-0.5">
                  பொது குடிமக்கள் புகார் பதிவு, வாட்ஸ்அப் ஏஐ டிரேக்கிங் & சரிபார்ப்பு
                </p>
              </div>
            </button>
          </div>

          {/* DEPARTMENT PORTAL CONTENT */}
          {portalMode === "department" ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Department Selection Cards & 1-Click Fast Switch */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-white/10">
                  <div>
                    <h2 className="text-xs font-black uppercase tracking-widest text-white/90">
                      Step 1: Select Your Civic Department (துறையை தேர்ந்தெடுக்கவும்)
                    </h2>
                    <p className="text-[11px] text-white/60">
                      Each department is strictly isolated: Heads only have authority over their assigned domain.
                    </p>
                  </div>
                  <span className="text-[10px] font-mono text-orange-400 font-bold bg-orange-500/10 border border-orange-500/30 px-2 py-0.5 rounded">
                    5 Departments
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {DEPARTMENT_PRESETS.map((preset) => {
                    const isSelected = selectedDeptId === preset.id;
                    const deptIssuesCount = preset.department === "All Departments"
                      ? issues.filter((i) => i.status !== "Closed").length
                      : issues.filter((i) => i.department.toLowerCase() === preset.department.toLowerCase() && i.status !== "Closed").length;

                    return (
                      <div
                        key={preset.id}
                        onClick={() => handleSelectDepartment(preset)}
                        className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                          isSelected
                            ? `${preset.colorScheme.bg} border-orange-500 ${preset.colorScheme.glow}`
                            : "bg-slate-900/80 border-white/10 hover:border-white/20 hover:bg-slate-900"
                        }`}
                      >
                        {isSelected && (
                          <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-orange-500"></div>
                        )}

                        <div className="flex items-start sm:items-center gap-3 pl-1">
                          <img
                            src={preset.avatarUrl}
                            alt={preset.officerName}
                            className="w-12 h-12 rounded-xl object-cover border border-white/20 shrink-0 shadow"
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-black uppercase tracking-wider text-white">
                                {preset.name}
                              </span>
                              <span className={`text-[9px] font-extrabold uppercase px-2 py-0.2 rounded-full border border-white/20 ${preset.colorScheme.text}`}>
                                {preset.employeeId}
                              </span>
                            </div>

                            <div className="text-xs font-bold text-white/90 mt-0.5">
                              {preset.officerName}
                            </div>
                            <div className="text-[10px] text-white/50 leading-tight">
                              {preset.departmentTamil}
                            </div>
                            <div className="text-[10px] text-orange-400/80 font-medium mt-1">
                              🎯 அதிகார வரம்பு: {preset.jurisdictionTamil}
                            </div>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
                          <span className="bg-white/10 text-white font-mono text-[10px] px-2 py-0.5 rounded">
                            {deptIssuesCount} Active Tickets
                          </span>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleQuickPresetLogin(preset);
                            }}
                            className="bg-orange-500/20 hover:bg-orange-500 text-orange-300 hover:text-black border border-orange-500/40 text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 shadow-sm"
                            title={`Instant 1-Click Login as ${preset.officerName}`}
                          >
                            <span className="material-symbols-outlined text-xs">bolt</span>
                            Quick 1-Click Login
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Password Authentication Form for the Selected Department */}
              <div className="lg:col-span-5">
                <div className="glass-card border border-white/15 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
                  {/* Top Accent Strip */}
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-500 via-amber-400 to-orange-500"></div>

                  <div className="flex items-center gap-3 mb-4 pb-3 border-b border-white/10">
                    <div className="w-12 h-12 rounded-2xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 shrink-0">
                      <span className="material-symbols-outlined text-2xl">{selectedDeptPreset.icon}</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] font-black uppercase text-orange-400 tracking-widest">
                          Official Authority Clearance
                        </span>
                        <span className="bg-emerald-500/20 text-emerald-300 text-[9px] font-bold px-1.5 py-0.2 rounded">
                          SSL 256-Bit
                        </span>
                      </div>
                      <h3 className="text-sm font-black text-white uppercase tracking-wider">
                        {selectedDeptPreset.department}
                      </h3>
                      <p className="text-[11px] text-white/60">
                        Higher Authority: <strong className="text-white">{selectedDeptPreset.officerName}</strong>
                      </p>
                    </div>
                  </div>

                  {deptLoginError && (
                    <div className="mb-4 p-3 rounded-2xl bg-red-500/20 border border-red-500/40 text-red-200 text-xs flex items-start gap-2 animate-in fade-in">
                      <span className="material-symbols-outlined text-base text-red-400 shrink-0 mt-0.5">
                        warning
                      </span>
                      <p className="leading-snug">{deptLoginError}</p>
                    </div>
                  )}

                  <form onSubmit={handleDepartmentLoginSubmit} className="space-y-4">
                    {/* Official Email / Employee ID */}
                    <div>
                      <label className="block text-[10px] font-bold text-white/60 uppercase tracking-widest mb-1.5">
                        Official Officer Email / Employee ID
                      </label>
                      <div className="relative">
                        <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40 text-lg">
                          badge
                        </span>
                        <input
                          type="text"
                          value={deptEmail}
                          onChange={(e) => setDeptEmail(e.target.value)}
                          placeholder="e.g. roads.head@tn.gov.in"
                          className="glass-input w-full pl-11 pr-4 py-3 rounded-xl text-xs font-semibold text-white transition-all outline-none border border-white/10 focus:border-orange-500"
                          required
                        />
                      </div>
                      <span className="text-[10px] text-white/40 mt-1 block">
                        Employee ID: <strong className="text-white/70 font-mono">{selectedDeptPreset.employeeId}</strong>
                      </span>
                    </div>

                    {/* Department Password */}
                    <div>
                      <div className="flex justify-between items-center mb-1.5">
                        <label className="block text-[10px] font-bold text-white/60 uppercase tracking-widest">
                          Departmental Security Password (கடவுச்சொல்)
                        </label>
                        <span className="text-[10px] font-mono text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded">
                          Default: {selectedDeptPreset.defaultPassword}
                        </span>
                      </div>
                      <div className="relative">
                        <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40 text-lg">
                          key
                        </span>
                        <input
                          type={showDeptPassword ? "text" : "password"}
                          value={deptPassword}
                          onChange={(e) => setDeptPassword(e.target.value)}
                          placeholder="Enter department officer password"
                          className="glass-input w-full pl-11 pr-11 py-3 rounded-xl text-xs font-semibold text-white transition-all outline-none border border-white/10 focus:border-orange-500 font-mono"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowDeptPassword(!showDeptPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-lg">
                            {showDeptPassword ? "visibility_off" : "visibility"}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Security Notice Box */}
                    <div className="bg-black/40 border border-white/10 rounded-xl p-3 text-[11px] text-white/70 space-y-1">
                      <div className="flex items-center gap-1.5 text-orange-400 font-bold">
                        <span className="material-symbols-outlined text-sm">gavel</span>
                        <span>அதிகார வரம்பு விதிமுறை (Jurisdiction Protocol):</span>
                      </div>
                      <p className="text-[10px] leading-relaxed">
                        இந்த லாகின் மூலம் நீங்கள் <strong>'{selectedDeptPreset.department}'</strong> குறைபாடுகளை மட்டுமே தீர்க்க முடியும். பிற துறைகளின் (Roads, Water, TANGEDCO, Sanitation) கோப்புகளை கையாள அனுமதியில்லை.
                      </p>
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={isSubmittingDept}
                      className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-black font-black text-xs uppercase tracking-widest py-3.5 rounded-xl shadow-[0_0_20px_rgba(249,115,22,0.4)] transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
                    >
                      <span className="material-symbols-outlined text-base">login</span>
                      {isSubmittingDept
                        ? "Verifying Authority Clearance..."
                        : `Sign In as Head of ${selectedDeptPreset.name}`}
                    </button>
                  </form>

                  {/* 1-Click Fast Switch Section */}
                  <div className="mt-5 pt-4 border-t border-white/10">
                    <span className="text-[9px] font-black uppercase text-white/40 tracking-widest block text-center mb-2">
                      Instant 1-Click Persona Access (No typing needed)
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleQuickPresetLogin(DEPARTMENT_PRESETS[0])}
                        className="bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[10px] font-black uppercase py-2 px-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-xs">engineering</span>
                        Roads Head
                      </button>

                      <button
                        type="button"
                        onClick={() => handleQuickPresetLogin(DEPARTMENT_PRESETS[1])}
                        className="bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-[10px] font-black uppercase py-2 px-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-xs">water_drop</span>
                        Water Head
                      </button>

                      <button
                        type="button"
                        onClick={() => handleQuickPresetLogin(DEPARTMENT_PRESETS[2])}
                        className="bg-yellow-500/10 hover:bg-yellow-500/20 border border-yellow-500/30 text-yellow-300 text-[10px] font-black uppercase py-2 px-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-xs">bolt</span>
                        TANGEDCO Head
                      </button>

                      <button
                        type="button"
                        onClick={() => handleQuickPresetLogin(DEPARTMENT_PRESETS[3])}
                        className="bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[10px] font-black uppercase py-2 px-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-xs">cleaning_services</span>
                        Sanitation Head
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* CITIZEN PORTAL CONTENT */
            <div className="min-h-[50vh] flex items-center justify-center py-2">
              <div className="w-full max-w-xl glass-card border border-white/15 rounded-3xl shadow-2xl p-6 sm:p-8 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500"></div>

                {/* Top Citizen Header */}
                <div className="flex flex-col items-center text-center mb-6 pt-2">
                  <div className="w-16 h-16 bg-gradient-to-br from-orange-500/20 to-amber-500/20 text-orange-400 border border-orange-500/40 rounded-full flex items-center justify-center mb-3 shadow-[0_0_20px_rgba(249,115,22,0.3)]">
                    <span className="material-symbols-outlined text-3xl">verified_user</span>
                  </div>
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-xl font-black text-white tracking-widest uppercase">
                      Citizen Public Portal
                    </h2>
                    <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[9px] font-black uppercase px-2 py-0.5 rounded-full">
                      Verified Access
                    </span>
                  </div>
                  <p className="text-xs text-white/70 max-w-md">
                    பொதுமக்கள் புகார் பதிவு, வாட்ஸ்அப் டிக்கெட் கண்காணிப்பு & தீர்வு சரிபார்ப்பு
                  </p>
                </div>

                {/* 2 Primary Citizen Authentication Tabs */}
                <div className="grid grid-cols-2 gap-2 bg-black/40 p-1.5 rounded-2xl border border-white/10 mb-6 text-xs font-bold uppercase tracking-wider">
                  <button
                    type="button"
                    onClick={() => {
                      setCitizenAuthMode("mobile_otp");
                      setOtpError(null);
                    }}
                    className={`py-2.5 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 text-center ${
                      citizenAuthMode === "mobile_otp"
                        ? "bg-gradient-to-r from-orange-500 to-amber-500 text-black font-black shadow-[0_0_16px_rgba(249,115,22,0.4)]"
                        : "text-white/70 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <span className="material-symbols-outlined text-base">phone_android</span>
                    <span>அலைபேசி எண் & OTP</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCitizenAuthMode("digilocker");
                      setDigiLockerError(null);
                    }}
                    className={`py-2.5 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 text-center ${
                      citizenAuthMode === "digilocker"
                        ? "bg-gradient-to-r from-orange-500 to-amber-500 text-black font-black shadow-[0_0_16px_rgba(249,115,22,0.4)]"
                        : "text-white/70 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <span className="material-symbols-outlined text-base">account_balance</span>
                    <span>DigiLocker (ஆதார்)</span>
                  </button>
                </div>

                {/* TAB 1: MOBILE PHONE & OTP FLOW */}
                {citizenAuthMode === "mobile_otp" ? (
                  <div className="space-y-4">
                    {otpError && (
                      <div className="p-3 rounded-2xl bg-red-500/20 border border-red-500/40 text-red-200 text-xs flex items-start gap-2 animate-in fade-in">
                        <span className="material-symbols-outlined text-base text-red-400 shrink-0 mt-0.5">
                          error
                        </span>
                        <p className="leading-snug">{otpError}</p>
                      </div>
                    )}

                    {citizenStep === "mobile" ? (
                      <form onSubmit={handleSendMobileOtp} className="space-y-4">
                        <div>
                          <label className="block text-[10px] font-bold text-white/70 uppercase tracking-widest mb-1.5">
                            உங்கள் பெயர் (Citizen Name - விருப்பத்தேர்வு / Optional)
                          </label>
                          <div className="relative">
                            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40 text-lg">
                              person
                            </span>
                            <input
                              type="text"
                              value={citizenNameInput}
                              onChange={(e) => setCitizenNameInput(e.target.value)}
                              placeholder="எ.கா. மு. செந்தில்நாதன் (M. Senthilnathan)"
                              className="glass-input w-full pl-11 pr-4 py-3 rounded-xl text-xs font-semibold text-white outline-none border border-white/10 focus:border-orange-500"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between items-center mb-1.5">
                            <label className="block text-[10px] font-bold text-white/70 uppercase tracking-widest">
                              10-இலக்க அலைபேசி எண் (Mobile Number)
                            </label>
                            <span className="text-[10px] text-orange-400 font-bold">
                              SMS மூலம் OTP வரும்
                            </span>
                          </div>

                          <div className="relative">
                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-orange-400 text-sm font-bold flex items-center gap-1 border-r border-white/20 pr-2">
                              <span>🇮🇳</span>
                              <span>+91</span>
                            </span>
                            <input
                              type="tel"
                              value={citizenMobile}
                              onChange={(e) => {
                                const clean = e.target.value.replace(/[^0-9]/g, "").slice(0, 10);
                                setCitizenMobile(clean);
                              }}
                              placeholder="98401 22334"
                              maxLength={10}
                              className="glass-input w-full pl-20 pr-4 py-3.5 rounded-xl text-sm font-bold text-white tracking-wider outline-none border border-white/10 focus:border-orange-500"
                              required
                            />
                          </div>
                        </div>

                        {/* Quick preset mobile numbers for easy testing */}
                        <div>
                          <span className="text-[10px] text-white/50 block mb-1.5 uppercase tracking-wider font-semibold">
                            விரைவு தேர்வு (Quick Mobile Numbers for Testing):
                          </span>
                          <div className="grid grid-cols-3 gap-2">
                            {["9840122334", "9444088990", "9789055667"].map((num) => (
                              <button
                                key={num}
                                type="button"
                                onClick={() => setCitizenMobile(num)}
                                className={`py-1.5 px-2 text-[11px] rounded-lg border font-mono transition-all cursor-pointer ${
                                  citizenMobile === num
                                    ? "bg-orange-500/20 border-orange-500 text-orange-300 font-bold"
                                    : "bg-white/5 border-white/10 text-white/60 hover:text-white hover:bg-white/10"
                                }`}
                              >
                                {num}
                              </button>
                            ))}
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={otpSending || citizenMobile.length < 10}
                          className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 disabled:opacity-50 text-black font-black text-xs uppercase tracking-widest py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(249,115,22,0.4)] mt-2"
                        >
                          {otpSending ? (
                            <>
                              <span className="material-symbols-outlined text-base animate-spin">
                                sync
                              </span>
                              <span>OTP அனுப்பப்படுகிறது...</span>
                            </>
                          ) : (
                            <>
                              <span>OTP பெறுக (Get 6-Digit OTP Code)</span>
                              <span className="material-symbols-outlined text-base">
                                arrow_forward
                              </span>
                            </>
                          )}
                        </button>
                      </form>
                    ) : (
                      /* STEP 2: 6-DIGIT OTP VERIFICATION */
                      <form onSubmit={handleVerifyMobileOtp} className="space-y-4">
                        <div className="text-center bg-white/5 p-3.5 rounded-2xl border border-white/10 space-y-1">
                          <p className="text-xs text-white/70">
                            6-இலக்க OTP குறியீடு அனுப்பப்பட்ட எண்:
                          </p>
                          <div className="flex items-center justify-center gap-2">
                            <span className="text-sm font-black text-orange-400 font-mono">
                              +91 {citizenMobile}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setCitizenStep("mobile");
                                setOtpError(null);
                              }}
                              className="text-[11px] text-white/60 hover:text-white underline cursor-pointer"
                            >
                              (மாற்ற / Edit)
                            </button>
                          </div>

                          {/* Quick Auto-Fill Demo OTP Pill */}
                          {otpDemoCode && (
                            <div className="pt-2">
                              <button
                                type="button"
                                onClick={handleAutoFillDemoOtp}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-mono font-bold hover:bg-emerald-500/30 transition-all cursor-pointer shadow-sm"
                                title="Click to auto-fill demo OTP code"
                              >
                                <span className="material-symbols-outlined text-xs">bolt</span>
                                <span>டெமோ OTP குறியீடு: <strong>{otpDemoCode}</strong></span>
                                <span className="underline ml-1 font-sans text-[10px]">(தானாக நிரப்ப)</span>
                              </button>
                            </div>
                          )}
                        </div>

                        {/* 6 OTP Input Boxes */}
                        <div>
                          <label className="block text-[10px] font-bold text-white/60 uppercase tracking-widest text-center mb-2">
                            Enter 6-Digit Verification Code
                          </label>
                          <div className="flex justify-center gap-1.5 sm:gap-2">
                            {citizenOtp.map((digit, idx) => (
                              <input
                                key={idx}
                                id={`citizen-otp-${idx}`}
                                type="text"
                                inputMode="numeric"
                                maxLength={1}
                                value={digit}
                                onChange={(e) => handleOtpChange(idx, e.target.value)}
                                onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                                onPaste={(e) => {
                                  e.preventDefault();
                                  const text = e.clipboardData.getData("text");
                                  handleOtpPaste(text);
                                }}
                                className={`w-10 h-12 sm:w-12 sm:h-13 text-center text-lg sm:text-xl font-mono font-black rounded-xl text-white outline-none transition-all border ${
                                  digit
                                    ? "border-orange-500 bg-orange-500/10 shadow-[0_0_10px_rgba(249,115,22,0.2)]"
                                    : "border-white/15 bg-white/5 focus:border-orange-500"
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Resend and Countdown */}
                        <div className="flex justify-between items-center text-xs px-1">
                          <span className="text-white/50 text-[11px]">
                            {otpCountdown > 0 ? (
                              <span>மீண்டும் அனுப்ப: <strong className="text-orange-400 font-mono">{otpCountdown}s</strong></span>
                            ) : (
                              <span>OTP வரவில்லையா?</span>
                            )}
                          </span>

                          <button
                            type="button"
                            disabled={otpCountdown > 0 || otpSending}
                            onClick={() => handleSendMobileOtp()}
                            className="text-orange-400 hover:text-orange-300 font-bold disabled:opacity-40 disabled:hover:text-orange-400 underline cursor-pointer text-[11px]"
                          >
                            மீண்டும் OTP அனுப்புக (Resend OTP)
                          </button>
                        </div>

                        <button
                          type="submit"
                          disabled={otpVerifying || citizenOtp.join("").length !== 6}
                          className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 disabled:opacity-50 text-black font-black text-xs uppercase tracking-widest py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(249,115,22,0.4)]"
                        >
                          {otpVerifying ? (
                            <>
                              <span className="material-symbols-outlined text-base animate-spin">
                                sync
                              </span>
                              <span>சரிபார்க்கப்படுகிறது...</span>
                            </>
                          ) : (
                            <>
                              <span className="material-symbols-outlined text-base">check_circle</span>
                              <span>சரிபார்த்து உள்நுழைக (Verify & Sign In)</span>
                            </>
                          )}
                        </button>
                      </form>
                    )}
                  </div>
                ) : (
                  /* TAB 2: DIGILOCKER (AADHAAR e-KYC VERIFIED) FLOW */
                  <div className="space-y-4">
                    {/* DigiLocker Official Identity Card */}
                    <div className="bg-gradient-to-br from-blue-950/60 via-slate-900/90 to-black/80 border border-blue-500/30 rounded-2xl p-4 sm:p-5 relative overflow-hidden shadow-xl">
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-blue-500/20 border border-blue-400/40 flex items-center justify-center text-blue-400 shrink-0 shadow-[0_0_15px_rgba(59,130,246,0.3)]">
                            <span className="material-symbols-outlined text-2xl">account_balance</span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-black text-white uppercase tracking-wider">
                                DigiLocker • ஆதார் e-KYC
                              </h3>
                              <span className="bg-blue-500/20 text-blue-300 border border-blue-400/30 text-[9px] font-black uppercase px-2 py-0.2 rounded-full">
                                MeriPehchaan
                              </span>
                            </div>
                            <p className="text-[11px] text-white/60">
                              மத்திய அரசின் பாதுகாப்பான தேசிய ஆவண தளம் (MeitY & UIDAI)
                            </p>
                          </div>
                        </div>

                        {/* Tamil Nadu Govt Verified Stamp */}
                        <div className="hidden sm:flex flex-col items-end shrink-0">
                          <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
                            ✓ Aadhaar Linked
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-white/80 leading-relaxed bg-black/40 p-3 rounded-xl border border-white/10">
                        டிஜிலாக்கர் கணக்கில் உள்ள சரிபார்க்கப்பட்ட <strong>ஆதார் அட்டை</strong> மூலம் பொதுமக்கள் எளிதாக உள்நுழையலாம். ஆதார் சான்றளிக்கப்பட்ட குறைகளுக்கு அரசு அலுவலர்கள் முன்னுரிமை அளித்து துரித நடவடிக்கை எடுப்பார்கள்.
                      </p>

                      {/* Main DigiLocker Action Buttons */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4">
                        <button
                          type="button"
                          onClick={() => setShowDigiLockerConsentModal(true)}
                          className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs uppercase tracking-wider py-3 px-4 rounded-xl shadow-[0_0_18px_rgba(59,130,246,0.4)] transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-base">verified</span>
                          <span>DigiLocker மூலம் உள்நுழைக</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowDigiLockerHelpModal(true)}
                          className="w-full bg-white/10 hover:bg-white/15 text-orange-400 border border-orange-500/40 font-bold text-xs uppercase tracking-wider py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-base">help</span>
                          <span>❓ DigiLocker உதவி (Tamil Guide)</span>
                        </button>
                      </div>
                    </div>

                    {/* Quick Aadhaar Verified Citizens Presets */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold text-white/80 uppercase tracking-wider flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-sm text-orange-400">touch_app</span>
                          <span>விரைவு 1-கிளிக் ஆதார் சுயவிவரங்கள் (Quick Aadhaar Presets):</span>
                        </span>
                      </div>

                      <div className="space-y-2">
                        {DIGILOCKER_CITIZEN_PRESETS.map((preset) => (
                          <div
                            key={preset.id}
                            onClick={() => handleDigiLockerLogin(preset.id)}
                            className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-blue-400/50 transition-all cursor-pointer flex items-center justify-between gap-3 group"
                          >
                            <div className="flex items-center gap-3">
                              <img
                                src={preset.avatarUrl}
                                alt={preset.name}
                                className="w-10 h-10 rounded-full object-cover border border-white/20 shrink-0"
                              />
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-black text-white group-hover:text-orange-400 transition-colors">
                                    {preset.nameTamil} ({preset.name})
                                  </span>
                                  <span className="bg-emerald-500/20 text-emerald-300 text-[9px] font-mono px-1.5 py-0.2 rounded border border-emerald-500/30">
                                    UIDAI ✓
                                  </span>
                                </div>
                                <div className="text-[10px] text-white/60 flex items-center gap-2 mt-0.5">
                                  <span>ஆதார்: <strong className="font-mono text-white/80">{preset.aadhaarMasked}</strong></span>
                                  <span>•</span>
                                  <span>{preset.district}</span>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              className="bg-blue-500/20 group-hover:bg-blue-600 text-blue-300 group-hover:text-white border border-blue-400/40 text-[10px] font-black uppercase px-3 py-1.5 rounded-lg transition-all shrink-0 flex items-center gap-1"
                            >
                              <span>இணைக்க</span>
                              <span className="material-symbols-outlined text-xs">arrow_forward</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      ) : (
        <div className="space-y-6">
          {user && (
            <CitizenImpactSection
              user={user}
              issues={issues}
              compact={false}
              onUpdateUser={onUpdateUser}
            />
          )}
        </div>
      )}

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="glass-card rounded-3xl border border-orange-500/30 p-6 max-w-md w-full relative shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-orange-400 text-xl">lock_reset</span>
                <h3 className="text-sm font-black text-white uppercase tracking-wider">
                  Reset Password
                </h3>
              </div>
              <button
                onClick={() => setShowForgotModal(false)}
                className="bg-white/10 hover:bg-white/20 text-white p-1.5 rounded-full cursor-pointer transition-all"
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </div>

            {forgotSubmitted ? (
              <div className="text-center py-4 space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mx-auto">
                  <span className="material-symbols-outlined text-2xl">mark_email_read</span>
                </div>
                <h4 className="text-sm font-extrabold text-white">Reset Link Sent!</h4>
                <p className="text-xs text-white/70">
                  Password reset link sent to <span className="text-orange-400 font-bold">{forgotEmail}</span>.
                </p>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="w-full bg-orange-500 text-black font-extrabold text-xs uppercase tracking-wider py-3 rounded-xl hover:bg-orange-400 transition-colors mt-2 cursor-pointer"
                >
                  Return to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <p className="text-xs text-white/70">
                  Enter your registered official or citizen email address.
                </p>
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@tn.gov.in"
                  className="glass-input w-full px-4 py-3 rounded-xl text-xs font-semibold text-white outline-none border border-white/10 focus:border-orange-500"
                  required
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold uppercase cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-black text-xs font-extrabold uppercase shadow cursor-pointer"
                  >
                    Send Reset Link
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      {/* DigiLocker OAuth Consent Modal */}
      {showDigiLockerConsentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="glass-card rounded-3xl border border-blue-500/40 p-6 max-w-lg w-full relative shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex justify-between items-start pb-3 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-500/20 border border-blue-400/40 flex items-center justify-center text-blue-400 shrink-0 shadow-[0_0_15px_rgba(59,130,246,0.3)]">
                  <span className="material-symbols-outlined text-2xl">account_balance</span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-white uppercase tracking-wider">
                      DigiLocker • MeriPehchaan
                    </h3>
                    <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-mono px-2 py-0.2 rounded-full">
                      UIDAI e-KYC
                    </span>
                  </div>
                  <p className="text-[11px] text-white/60">
                    தேசிய ஒற்றை உள்நுழைவு அங்கீகாரம் (National Single Sign-On)
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDigiLockerConsentModal(false)}
                className="bg-white/10 hover:bg-white/20 text-white p-1.5 rounded-full cursor-pointer transition-all"
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </div>

            {/* Application Consent Description */}
            <div className="bg-blue-950/40 border border-blue-500/20 p-3.5 rounded-2xl space-y-1">
              <p className="text-xs text-white/90 font-medium">
                <strong>தமிழ்நாடு அரசு நகர்ப்புற குறைதீர்ப்பு தளம்</strong> உங்கள் டிஜிலாக்கர் கணக்கில் இருந்து கீழ்க்கண்ட தகவல்களைப் பெற அனுமதி கோருகிறது:
              </p>
              <p className="text-[10px] text-white/50">
                Application: TN CivicAI Citizen Portal (Client ID: in.gov.tn.civic.oauth2)
              </p>
            </div>

            {/* Requested Permission Scopes */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-white/50 uppercase tracking-wider block">
                அனுமதிக்கப்படும் ஆவணங்கள் (Verified Scopes):
              </span>

              <div className="space-y-1.5">
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-3">
                  <span className="material-symbols-outlined text-emerald-400 text-lg">check_circle</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">ஆதார் அட்டை (UIDAI e-KYC)</span>
                      <span className="text-[9px] text-orange-400 font-mono">கட்டாயம் (Required)</span>
                    </div>
                    <p className="text-[10px] text-white/60">
                      உண்மையான குடிமகன் என சரிபார்க்க முகவரி மற்றும் மறைக்கப்பட்ட எண் (XXXX-XXXX-4892)
                    </p>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-3">
                  <span className="material-symbols-outlined text-emerald-400 text-lg">check_circle</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">டிஜிலாக்கர் சுயவிவரம் (Profile)</span>
                      <span className="text-[9px] text-emerald-400 font-mono">அங்கீகரிக்கப்பட்டது</span>
                    </div>
                    <p className="text-[10px] text-white/60">
                      முழு பெயர், தொடர்பு அலைபேசி எண் மற்றும் டிஜிட்டல் கையொப்பம்
                    </p>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-3">
                  <span className="material-symbols-outlined text-emerald-400 text-lg">check_circle</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">நகராட்சி மண்டலம் & இருப்பிடம்</span>
                      <span className="text-[9px] text-blue-400 font-mono">மண்டல ஒதுக்கீடு</span>
                    </div>
                    <p className="text-[10px] text-white/60">
                      புகாரை உரிய மண்டல பொறியாளருக்கு உடனே அனுப்ப முகவரி சரிபார்ப்பு
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Select Citizen Account to Authorize */}
            <div className="space-y-2 pt-1">
              <span className="text-[10px] font-bold text-white/70 uppercase tracking-wider block">
                உள்நுழைய வேண்டிய கணக்கை தேர்ந்தெடுக்கவும் (Select Citizen Account):
              </span>

              <div className="grid grid-cols-1 gap-2">
                {DIGILOCKER_CITIZEN_PRESETS.map((preset) => (
                  <label
                    key={preset.id}
                    className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between gap-3 transition-all ${
                      selectedDigiLockerPresetId === preset.id
                        ? "bg-blue-600/20 border-blue-400 shadow-[0_0_12px_rgba(59,130,246,0.2)]"
                        : "bg-white/5 border-white/10 hover:bg-white/10"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="digilocker_preset"
                        checked={selectedDigiLockerPresetId === preset.id}
                        onChange={() => setSelectedDigiLockerPresetId(preset.id)}
                        className="accent-blue-500 w-4 h-4 cursor-pointer"
                      />
                      <img
                        src={preset.avatarUrl}
                        alt={preset.name}
                        className="w-8 h-8 rounded-full object-cover border border-white/20 shrink-0"
                      />
                      <div>
                        <div className="text-xs font-black text-white">
                          {preset.nameTamil} ({preset.name})
                        </div>
                        <div className="text-[10px] text-white/60 flex items-center gap-2">
                          <span className="font-mono text-orange-300">{preset.aadhaarMasked}</span>
                          <span>•</span>
                          <span>{preset.district}</span>
                        </div>
                      </div>
                    </div>

                    <span className="text-[9px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                      சரிபார்க்கப்பட்டது
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Optional Custom Aadhaar Number */}
            <div>
              <label className="block text-[10px] font-bold text-white/60 uppercase tracking-widest mb-1">
                அல்லது தனிப்பட்ட 12-இலக்க ஆதார் எண் (Optional Custom Aadhaar):
              </label>
              <input
                type="text"
                value={customAadhaarInput}
                onChange={(e) => {
                  const clean = e.target.value.replace(/[^0-9]/g, "").slice(0, 12);
                  setCustomAadhaarInput(clean);
                }}
                placeholder="எ.கா. 4892 1082 3158"
                maxLength={12}
                className="glass-input w-full px-3.5 py-2.5 rounded-xl text-xs font-mono font-bold text-white outline-none border border-white/10 focus:border-blue-400"
              />
            </div>

            {digiLockerError && (
              <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-200 text-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-sm text-red-400">warning</span>
                <span>{digiLockerError}</span>
              </div>
            )}

            {/* Security Notice */}
            <div className="flex items-center gap-2 text-[10px] text-white/50 pt-1 border-t border-white/10">
              <span className="material-symbols-outlined text-sm text-emerald-400">lock</span>
              <span>256-Bit SSL என்க்ரிப்ஷன் • UIDAI பாதுகாப்பு வழிகாட்டுதலின்படி முழு ஆதார் எண் சேமிக்கப்படாது.</span>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowDigiLockerConsentModal(false)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold uppercase cursor-pointer text-center"
              >
                மறுக்க (Deny)
              </button>

              <button
                type="button"
                disabled={isDigiLockerAuthenticating}
                onClick={() => handleDigiLockerLogin()}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-black uppercase tracking-wider shadow-[0_0_15px_rgba(59,130,246,0.5)] cursor-pointer flex items-center justify-center gap-2"
              >
                {isDigiLockerAuthenticating ? (
                  <>
                    <span className="material-symbols-outlined text-sm animate-spin">sync</span>
                    <span>சான்றளிக்கப்படுகிறது...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-sm">verified</span>
                    <span>அனுமதித்து உள்நுழைக (Authorize & Login)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DigiLocker Tamil Help Guide Modal */}
      {showDigiLockerHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="glass-card rounded-3xl border border-orange-500/40 p-6 max-w-xl w-full relative shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex justify-between items-start pb-3 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-orange-500/20 border border-orange-400/40 flex items-center justify-center text-orange-400 shrink-0 shadow-[0_0_15px_rgba(249,115,22,0.3)]">
                  <span className="material-symbols-outlined text-2xl">help_center</span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-white uppercase tracking-wider">
                      டிஜிலாக்கர் (DigiLocker) உதவி வழிகாட்டி
                    </h3>
                    <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-[9px] font-bold px-2 py-0.2 rounded-full">
                      தமிழ் கையேடு
                    </span>
                  </div>
                  <p className="text-[11px] text-white/60">
                    பொதுமக்கள் ஆதார் மூலம் எளிதாக உள்நுழைவது எப்படி?
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDigiLockerHelpModal(false)}
                className="bg-white/10 hover:bg-white/20 text-white p-1.5 rounded-full cursor-pointer transition-all"
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </div>

            {/* Tamil Help Topics Accordion/Cards */}
            <div className="space-y-3">
              {DIGILOCKER_HELP_GUIDE_TAMIL.map((topic) => {
                const isActive = activeHelpTopicId === topic.id;
                return (
                  <div
                    key={topic.id}
                    onClick={() => setActiveHelpTopicId(topic.id)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      isActive
                        ? "bg-orange-500/10 border-orange-500/50 shadow-[0_0_15px_rgba(249,115,22,0.15)]"
                        : "bg-white/5 border-white/10 hover:bg-white/10"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-lg bg-orange-500/20 text-orange-400 font-mono text-xs font-black flex items-center justify-center shrink-0">
                          {topic.stepNumber || "•"}
                        </span>
                        <h4 className="text-xs font-black text-white">
                          {topic.questionTamil}
                        </h4>
                      </div>
                      <span className="material-symbols-outlined text-sm text-white/50">
                        {isActive ? "expand_less" : "expand_more"}
                      </span>
                    </div>

                    {isActive && (
                      <p className="text-[11px] text-white/80 mt-2.5 pl-8 leading-relaxed whitespace-pre-line border-t border-white/10 pt-2">
                        {topic.answerTamil}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Alternative Option Prompt */}
            <div className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-orange-500/30 p-3.5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-orange-300">
                  டிஜிலாக்கர் கணக்கு இப்போதைக்கு இல்லையா?
                </p>
                <p className="text-[10px] text-white/60">
                  அலைபேசி எண்ணிற்கு வரும் 6-இலக்க OTP மூலமாகவும் உடனே உள்நுழையலாம்.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowDigiLockerHelpModal(false);
                  setCitizenAuthMode("mobile_otp");
                  setCitizenStep("mobile");
                }}
                className="bg-orange-500 text-black font-black text-[10px] uppercase tracking-wider px-3.5 py-2 rounded-xl hover:bg-orange-400 transition-all cursor-pointer shrink-0 shadow"
              >
                📱 அலைபேசி OTP-க்கு மாறுக
              </button>
            </div>

            {/* Footer Buttons */}
            <div className="flex justify-end pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowDigiLockerHelpModal(false)}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-black text-xs font-black uppercase tracking-wider cursor-pointer shadow"
              >
                புரிந்தது, நன்றி (Got it, Close)
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

