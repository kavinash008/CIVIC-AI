import React, { useState, useEffect } from "react";
import { CivicIssue, UserProfile } from "../types";
import { CitizenImpactSection } from "./CitizenImpactSection";
import {
  authenticateWithDigiLocker,
  sendMobileOtp,
  verifyMobileOtpAndLogin,
  DIGILOCKER_HELP_GUIDE_TAMIL,
} from "../utils/digilockerService";

interface LoginScreenProps {
  onLoginSuccess: (user: UserProfile) => void;
  user?: UserProfile;
  issues?: CivicIssue[];
  onUpdateUser?: (updatedUser: UserProfile) => void;
}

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
  const [deptEmail, setDeptEmail] = useState<string>("");
  const [deptPassword, setDeptPassword] = useState<string>("");
  const [showDeptPassword, setShowDeptPassword] = useState<boolean>(false);
  const [deptLoginError, setDeptLoginError] = useState<string | null>(null);
  const [isSubmittingDept, setIsSubmittingDept] = useState<boolean>(false);

  // Citizen Authentication State (Mobile OTP & DigiLocker Aadhaar e-KYC)
  const [citizenAuthMode, setCitizenAuthMode] = useState<"mobile_otp" | "digilocker">("mobile_otp");
  const [citizenStep, setCitizenStep] = useState<"mobile" | "otp">("mobile");
  const [citizenMobile, setCitizenMobile] = useState("");
  const [citizenNameInput, setCitizenNameInput] = useState("");
  const [citizenOtp, setCitizenOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpCountdown, setOtpCountdown] = useState(45);
  const [otpSentMessage, setOtpSentMessage] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);

  // DigiLocker State
  const [showDigiLockerConsentModal, setShowDigiLockerConsentModal] = useState(false);
  const [showDigiLockerHelpModal, setShowDigiLockerHelpModal] = useState(false);
  const [selectedDigiLockerPresetId] = useState("");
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
        }),
      });

      const data = await res.json();
      if (data.success && data.user) {
        onLoginSuccess(data.user);
      } else {
        setDeptLoginError(data.error || "Authentication service not connected.");
      }
    } catch {
      setDeptLoginError("Authentication service not connected. Check backend availability.");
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
        setCitizenStep("otp");
        setOtpCountdown(45);
        setTimeout(() => {
          const firstInput = document.getElementById("citizen-otp-0");
          firstInput?.focus();
        }, 150);
      } else {
        setOtpError(res.error || "OTP SMS service not connected.");
      }
    } catch {
      setOtpError("Authentication service not connected.");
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
        setOtpError(res.error || "OTP verification service not connected.");
      }
    } catch {
      setOtpError("Authentication service not connected.");
    } finally {
      setOtpVerifying(false);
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

                <div className="glass-card border border-white/10 rounded-2xl p-6 text-center space-y-2">
                  <span className="material-symbols-outlined text-3xl text-amber-400">lock</span>
                  <h4 className="text-sm font-black text-white">Department Directory Not Connected</h4>
                  <p className="text-xs text-white/60 leading-relaxed">
                    Official government officer accounts require an authorized identity provider. Demo officer presets have been removed.
                  </p>
                </div>
              </div>

              {/* Right Column: Password Authentication Form */}
              <div className="lg:col-span-5">
                <div className="glass-card border border-white/15 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-500 via-amber-400 to-orange-500"></div>

                  <div className="flex items-center gap-3 mb-4 pb-3 border-b border-white/10">
                    <div className="w-12 h-12 rounded-2xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 shrink-0">
                      <span className="material-symbols-outlined text-2xl">shield_person</span>
                    </div>
                    <div>
                      <span className="text-[9px] font-black uppercase text-orange-400 tracking-widest">
                        Department Authority Portal
                      </span>
                      <h3 className="text-sm font-black text-white uppercase tracking-wider">
                        Authentication Service Not Connected
                      </h3>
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
                          placeholder="Enter official email or ID"
                          className="glass-input w-full pl-11 pr-4 py-3 rounded-xl text-xs font-semibold text-white transition-all outline-none border border-white/10 focus:border-orange-500"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-white/60 uppercase tracking-widest mb-1.5">
                        Departmental Security Password (கடவுச்சொல்)
                      </label>
                      <div className="relative">
                        <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40 text-lg">
                          key
                        </span>
                        <input
                          type={showDeptPassword ? "text" : "password"}
                          value={deptPassword}
                          onChange={(e) => setDeptPassword(e.target.value)}
                          placeholder="Enter password"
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

                    <button
                      type="submit"
                      disabled={isSubmittingDept}
                      className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-black font-black text-xs uppercase tracking-widest py-3.5 rounded-xl shadow-[0_0_20px_rgba(249,115,22,0.4)] transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
                    >
                      <span className="material-symbols-outlined text-base">login</span>
                      {isSubmittingDept ? "Checking Authority Service..." : "Sign In"}
                    </button>
                  </form>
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

                      <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-white/60 text-center">
                        DigiLocker Aadhaar e-KYC service is not connected in this build.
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
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
              DigiLocker OAuth credentials are not configured. Authentication service is unavailable.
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

