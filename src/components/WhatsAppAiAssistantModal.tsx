import React, { useState, useEffect, useRef } from "react";
import { CivicIssue, WhatsAppChatMessage } from "../types";

interface WhatsAppAiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticketId?: string;
  issue?: CivicIssue | null;
  citizenPhone?: string;
  initialMessagePrompt?: string;
  onIssueUpdated?: (updatedIssue: CivicIssue) => void;
  onIssueCreated?: (newIssue: CivicIssue) => void;
  onNavigateToDashboard?: () => void;
}

export type IntakeStage =
  | "AWAITING_INITIAL"
  | "AWAITING_LOCATION"
  | "AWAITING_DETAILS"
  | "AWAITING_IMPACT"
  | "COMPLETED";

export type ViewMode = "compact" | "wide" | "fullscreen";
export type FontSize = "normal" | "large" | "xlarge";

export const WhatsAppAiAssistantModal: React.FC<WhatsAppAiAssistantModalProps> = ({
  isOpen,
  onClose,
  ticketId,
  issue,
  citizenPhone = "+91 98765 43210",
  onIssueUpdated,
  onIssueCreated,
  onNavigateToDashboard,
}) => {
  // Mode selection: "chat" | "real_whatsapp" | "webhook"
  const [activeTab, setActiveTab] = useState<"chat" | "real_whatsapp" | "webhook">("chat");

  // Screen size mode: "wide" (default presentation scale) | "fullscreen" (full theater) | "compact" (mobile phone)
  const [viewMode, setViewMode] = useState<ViewMode>("wide");
  // Font scale mode: "normal" | "large" (default large for crisp legibility) | "xlarge" (audience presentation)
  const [fontSize, setFontSize] = useState<FontSize>("large");
  // Side Presentation Inspector toggle in wide/fullscreen modes
  const [showInspector, setShowInspector] = useState<boolean>(true);
  const [copiedTranscript, setCopiedTranscript] = useState<boolean>(false);

  // Bot official number
  const [botPhone, setBotPhone] = useState("+91 94440 42322");
  const cleanBotPhone = botPhone.replace(/[^0-9]/g, "");

  const isNewGrievanceMode = !ticketId && !issue;
  const [activeTicketId, setActiveTicketId] = useState<string>(
    ticketId || issue?.ticketId || issue?.id || "CIV-2026-NEW"
  );

  const [messages, setMessages] = useState<WhatsAppChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // Guided Multi-step Intake Stage
  const [intakeStage, setIntakeStage] = useState<IntakeStage>(
    isNewGrievanceMode ? "AWAITING_INITIAL" : "COMPLETED"
  );

  // Web Speech API States
  const [isListening, setIsListening] = useState(false);
  const [speechLanguage, setSpeechLanguage] = useState<"ta-IN" | "en-IN">("ta-IN");
  const [interimTranscript, setInterimTranscript] = useState<string>("");
  const [speechSupported, setSpeechSupported] = useState<boolean>(true);
  const [speechDuration, setSpeechDuration] = useState(0);
  const recognitionRef = useRef<any>(null);
  const speechTimerRef = useRef<any>(null);

  const [suggestedReplies, setSuggestedReplies] = useState<string[]>([
    "ரோடு பள்ளம் & சேதம் (Road Pothole)",
    "குடிநீர் வரவில்லை / குழாய் கசிவு (Water Leak)",
    "சாக்கடை நீர் தேக்கம் (Drainage Overflow)",
    "குப்பை அள்ளப்படவில்லை (Garbage Dump)",
    "தெரு விளக்கு எரியவில்லை (Dark Street Light)",
    "மின்கம்பி ஆபத்து! (Live Wire Hazard - Urgent)",
  ]);

  const [impactVerifiedBadge, setImpactVerifiedBadge] = useState<{
    scope?: string;
    people?: number;
    elevated?: boolean;
    ticketId?: string;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, interimTranscript]);

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen && activeTab === "chat") {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen, activeTab]);

  // Fetch bot config on mount
  useEffect(() => {
    if (!isOpen) return;
    fetch("/api/whatsapp/config")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.config?.botPhoneNumber) {
          setBotPhone(data.config.botPhoneNumber);
        }
      })
      .catch((err) => console.warn("Failed to load WhatsApp bot config:", err));
  }, [isOpen]);

  // Initialize Web Speech Recognition
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = speechLanguage;

      recognition.onstart = () => {
        setIsListening(true);
        setSpeechDuration(0);
        speechTimerRef.current = setInterval(() => {
          setSpeechDuration((prev) => prev + 1);
        }, 1000);
      };

      recognition.onresult = (event: any) => {
        let currentInterim = "";
        let finalChunk = "";

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const piece = event.results[i][0]?.transcript || "";
          if (event.results[i].isFinal) {
            finalChunk += piece + " ";
          } else {
            currentInterim += piece;
          }
        }

        if (finalChunk.trim()) {
          setInputText((prev) => {
            const trimmed = prev.trim();
            return trimmed ? `${trimmed} ${finalChunk.trim()}` : finalChunk.trim();
          });
          setInterimTranscript("");
        } else {
          setInterimTranscript(currentInterim);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn("Speech recognition error:", event.error);
        if (event.error === "not-allowed") {
          setIsListening(false);
          clearInterval(speechTimerRef.current);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        clearInterval(speechTimerRef.current);
      };

      recognitionRef.current = recognition;
    } catch (err) {
      console.warn("Speech Recognition init error:", err);
      setSpeechSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (_) {}
      }
      clearInterval(speechTimerRef.current);
    };
  }, [speechLanguage]);

  // Toggle Live Speech Recording
  const handleToggleVoiceRecord = () => {
    if (isListening) {
      // Stop listening and if we have recognized text, prompt sending
      try {
        recognitionRef.current?.stop();
      } catch (_) {}
      setIsListening(false);
      clearInterval(speechTimerRef.current);

      if (interimTranscript.trim() && !inputText.trim()) {
        const textFromInterim = interimTranscript.trim();
        setInputText(textFromInterim);
        setInterimTranscript("");
        handleSendMessage(textFromInterim, true, `0:0${Math.max(3, speechDuration)}`);
      }
    } else {
      if (!speechSupported) {
        // Fallback simulation if speech recognition is not supported in environment
        setIsListening(true);
        setSpeechDuration(0);
        speechTimerRef.current = setInterval(() => {
          setSpeechDuration((prev) => prev + 1);
        }, 1000);
        return;
      }

      try {
        setInterimTranscript("");
        recognitionRef.current?.start();
      } catch (err) {
        console.warn("Could not start speech recognition:", err);
      }
    }
  };

  // Dispatch Voice Audio Simulation or Voice Chunk
  const handleSendVoiceNote = (customVoiceText?: string) => {
    const voiceText =
      customVoiceText ||
      inputText.trim() ||
      interimTranscript.trim() ||
      "எங்கள் தெருவில் சாலை மிகவும் பள்ளமாக சேதமடைந்துள்ளது. (Voice note: Road heavily damaged with potholes)";

    const durationSeconds = Math.max(3, speechDuration || 5);
    const durationFormatted = `0:${durationSeconds < 10 ? "0" : ""}${durationSeconds}`;

    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch (_) {}
      setIsListening(false);
      clearInterval(speechTimerRef.current);
    }

    setInterimTranscript("");
    handleSendMessage(voiceText, true, durationFormatted);
  };

  // Initialize or fetch session when modal opens
  useEffect(() => {
    if (!isOpen) return;

    if (ticketId && ticketId !== "new" && ticketId !== "CIV-2026-NEW") {
      fetch(`/api/whatsapp/session/${ticketId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.session && data.session.messages?.length > 0) {
            setMessages(data.session.messages);
            if (data.session.intakeStage) {
              setIntakeStage(data.session.intakeStage);
            }
            if (data.session.communityImpactVerified) {
              setImpactVerifiedBadge({
                scope: "community",
                people: data.session.affectedPeopleEstimate || 500,
                elevated: true,
                ticketId: ticketId,
              });
            }
          } else {
            initiateSession();
          }
        })
        .catch(() => initiateSession());
    } else {
      // Universal new issue intake session
      initiateSession();
    }
  }, [isOpen, ticketId]);

  const initiateSession = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/whatsapp/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketId: isNewGrievanceMode ? undefined : ticketId,
          phone: citizenPhone,
          title: issue?.title || "Civic Complaint",
          department: issue?.department || "Municipal Administration",
          locationName: issue?.locationName || "Tamil Nadu",
          category: issue?.category || "Civic Issue",
        }),
      });

      const data = await res.json();
      if (data.success && data.initialMessage) {
        setMessages([data.initialMessage]);
        if (data.initialMessage.suggestedReplies) {
          setSuggestedReplies(data.initialMessage.suggestedReplies);
        }
        if (data.intakeStage) {
          setIntakeStage(data.intakeStage);
        }
      }
    } catch (err) {
      console.warn("Failed to initiate WhatsApp session:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Send message to AI
  const handleSendMessage = async (textToSend?: string, isAudio?: boolean, audioDuration?: string) => {
    const text = (textToSend || inputText).trim();
    if ((!text && !selectedImage) || isLoading) return;

    setInputText("");
    setInterimTranscript("");
    const attachedImage = selectedImage;
    setSelectedImage(null);

    const now = Date.now();
    const userMsg: WhatsAppChatMessage = {
      id: `user-${now}`,
      sender: "user",
      text: text || "📸 [புகைப்படம் இணைக்கப்பட்டுள்ளது]",
      timestamp: now,
      status: "sent",
      imageUrl: attachedImage || undefined,
      audioNote: Boolean(isAudio),
      audioDuration: audioDuration || "0:06",
      voiceTranscript: isAudio ? text : undefined,
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const history = messages.map((m) => ({ sender: m.sender, text: m.text }));

      const res = await fetch("/api/whatsapp/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketId: issue ? activeTicketId : undefined,
          phone: citizenPhone,
          message: text,
          history,
          imageBase64: attachedImage || undefined,
          isAudio: Boolean(isAudio),
          audioDuration: audioDuration || "0:06",
          voiceTranscript: text,
        }),
      });

      const data = await res.json();

      if (data.success && data.botMessage) {
        setMessages((prev) => [...prev, data.botMessage]);

        if (data.sessionStage) {
          setIntakeStage(data.sessionStage);
        }

        if (data.suggestedReplies && data.suggestedReplies.length > 0) {
          setSuggestedReplies(data.suggestedReplies);
        }

        // If a new ticket was officially created & registered!
        if (data.createdIssue) {
          setActiveTicketId(data.createdIssue.ticketId);
          setIntakeStage("COMPLETED");

          setImpactVerifiedBadge({
            scope: data.impactAssessment?.affectedScope || "community",
            people: data.impactAssessment?.estimatedPeople || 500,
            elevated: true,
            ticketId: data.createdIssue.ticketId,
          });

          if (onIssueCreated) {
            onIssueCreated(data.createdIssue);
          }
        } else if (data.impactAssessment) {
          setImpactVerifiedBadge({
            scope: data.impactAssessment.affectedScope,
            people: data.impactAssessment.estimatedPeople,
            elevated: data.impactAssessment.priorityElevated,
            ticketId: activeTicketId,
          });
        }

        if (data.updatedIssue && onIssueUpdated) {
          onIssueUpdated(data.updatedIssue);
        }
      } else {
        // Fallback response
        const fallbackBot: WhatsAppChatMessage = {
          id: `bot-${Date.now()}`,
          sender: "bot",
          text: `🏛️ தமிழ்நாடு அரசு 24/7 AI முகவர்:\n\nதகவலுக்கு நன்றி. உங்கள் விவரங்கள் அரசு மையத்தில் பதிவு செய்யப்பட்டன. கள அதிகாரிகள் உடனடியாக நடவடிக்கை எடுக்க உத்தரவிடப்பட்டுள்ளது.`,
          timestamp: Date.now(),
          status: "read",
        };
        setMessages((prev) => [...prev, fallbackBot]);
      }
    } catch (err) {
      console.error("Error communicating with WhatsApp AI bot:", err);
      const errorBot: WhatsAppChatMessage = {
        id: `bot-err-${Date.now()}`,
        sender: "bot",
        text: `🏛️ உங்கள் பதில் பதிவு செய்யப்பட்டது. கள ஆய்வாளர் விரைவில் தொடர்பு கொள்வார்.`,
        timestamp: Date.now(),
        status: "read",
      };
      setMessages((prev) => [...prev, errorBot]);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Photo File Pick
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setSelectedImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Generate dynamic Real WhatsApp URL
  const getRealWhatsAppUrl = (customText?: string) => {
    const defaultText = issue
      ? `*Tamil Nadu Civic Grievance 24/7 Portal*\nTicket ID: #${activeTicketId}\nTitle: ${issue?.title || "Civic Complaint"}\nDepartment: ${issue?.department || "Municipal Administration"}\nLocation: ${issue?.locationName || "Tamil Nadu"}\n\nவணக்கம், என் புகாருக்கான 24/7 AI உதவியை வாட்ஸ்அப் மூலம் தொடர விரும்புகிறேன்.`
      : `*தமிழ்நாடு அரசு 24/7 மக்கள் குறைதீர்ப்பு வாட்ஸ்அப் உதவி மையம்*\n\nவணக்கம்! என் பகுதியில் உள்ள பிரச்சனையை பதிவு செய்ய விரும்புகிறேன்:\n\n• பிரச்சனை: \n• இடம்/தெரு: \n• பாதிக்கப்பட்ட மக்கள்: `;

    const textToEncode = customText || defaultText;
    return `https://wa.me/${cleanBotPhone}?text=${encodeURIComponent(textToEncode)}`;
  };

  const handleOpenRealWhatsApp = (customText?: string) => {
    window.open(getRealWhatsAppUrl(customText), "_blank");
  };

  if (!isOpen) return null;

  // Real WhatsApp QR Code SVG Generator (encoded wa.me url)
  const realWaUrl = getRealWhatsAppUrl();
  const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(realWaUrl)}&color=075e54&bgcolor=ffffff&margin=10`;

  // Stepper Stage Calculation
  const stagesList = [
    { key: "AWAITING_INITIAL", stepNum: 1, label: "1. பிரச்சனை", icon: "photo_camera", desc: "குரல்/உரை/புகைப்பட புகார்" },
    { key: "AWAITING_LOCATION", stepNum: 2, label: "2. இடம் / முகவரி", icon: "location_on", desc: "தெரு & வார்டு பகுதி" },
    { key: "AWAITING_DETAILS", stepNum: 3, label: "3. சேத விவரம்", icon: "tune", desc: "பள்ள ஆழம் & தீவிரம்" },
    { key: "AWAITING_IMPACT", stepNum: 4, label: "4. மக்கள் பாதிப்பு", icon: "groups", desc: "பாதிக்கப்பட்ட பொதுமக்கள்" },
    { key: "COMPLETED", stepNum: 5, label: "5. பதிவு & ஸ்கோர்", icon: "verified", desc: "துறை தலைமைக்கு டிக்கெட் பதிவு" },
  ];

  const getStageIndex = (stage: IntakeStage) => {
    switch (stage) {
      case "AWAITING_INITIAL":
        return 0;
      case "AWAITING_LOCATION":
        return 1;
      case "AWAITING_DETAILS":
        return 2;
      case "AWAITING_IMPACT":
        return 3;
      case "COMPLETED":
        return 4;
      default:
        return 0;
    }
  };

  const currentStageIndex = getStageIndex(intakeStage);

  // Copy Complete Transcript with Timestamps
  const handleCopyTranscript = async () => {
    try {
      const header = `=== தமிழ்நாடு அரசு 24/7 AI குறைதீர்ப்பு வாட்ஸ்அப் உரையாடல் அறிக்கை ===\nபதிவு எண்: #${activeTicketId}\nதேதி: ${new Date().toLocaleDateString("ta-IN")} ${new Date().toLocaleTimeString()}\nநிலை: ${intakeStage}\n\n`;
      const body = messages
        .map((m) => {
          const time = new Date(m.timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          });
          const role =
            m.sender === "bot"
              ? "🏛️ தமிழ்நாடு அரசு 24/7 AI முகவர்"
              : "👤 பொதுமக்கள் (Citizen)";
          const voice = m.audioNote ? " [🎤 குரல் செய்தி / Voice Note]" : "";
          const img = m.imageUrl ? " [📸 புகைப்படம் / Photo Attached]" : "";
          return `[${time}] ${role}${voice}${img}:\n${m.text}\n`;
        })
        .join("\n----------------------------------------\n\n");
      await navigator.clipboard.writeText(header + body);
      setCopiedTranscript(true);
      setTimeout(() => setCopiedTranscript(false), 2500);
    } catch (e) {
      console.warn("Clipboard copy failed:", e);
    }
  };

  const handleResetForDemo = () => {
    setActiveTicketId("CIV-2026-NEW");
    setIntakeStage("AWAITING_INITIAL");
    setImpactVerifiedBadge(null);
    initiateSession();
  };

  const getFontSizeClasses = () => {
    switch (fontSize) {
      case "xlarge":
        return {
          message: "text-base sm:text-lg lg:text-[19px] leading-relaxed",
          bubblePadding: "px-5 py-3.5 sm:px-6 sm:py-4",
          meta: "text-xs",
          sender: "text-xs font-bold",
          badge: "text-[10px]",
        };
      case "large":
        return {
          message: "text-sm sm:text-base lg:text-[16px] leading-relaxed",
          bubblePadding: "px-4.5 py-3 sm:px-5 sm:py-3.5",
          meta: "text-[11px]",
          sender: "text-[11px] font-bold",
          badge: "text-[9px]",
        };
      case "normal":
      default:
        return {
          message: "text-[13px] sm:text-sm leading-relaxed",
          bubblePadding: "px-4 py-2.5",
          meta: "text-[10px]",
          sender: "text-[10px] font-bold",
          badge: "text-[9px]",
        };
    }
  };

  const fontClasses = getFontSizeClasses();

  return (
    <div
      className={
        viewMode === "fullscreen"
          ? "fixed inset-0 z-50 bg-[#0b141a] flex flex-col w-screen h-screen overflow-hidden animate-fadeIn"
          : "fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn"
      }
    >
      <div
        className={
          viewMode === "fullscreen"
            ? "w-full h-full flex flex-col bg-[#0b141a] overflow-hidden"
            : viewMode === "wide"
            ? "relative w-full max-w-6xl h-[94vh] max-h-[920px] flex flex-col rounded-3xl overflow-hidden shadow-2xl border border-emerald-500/30 bg-[#0b141a]"
            : "relative w-full max-w-xl h-[94vh] max-h-[840px] flex flex-col rounded-3xl overflow-hidden shadow-2xl border border-emerald-500/30 bg-[#0b141a]"
        }
      >
        
        {/* WhatsApp Authentic Header */}
        <header className="bg-[#075E54] text-white px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between shadow-md z-10 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              onClick={onClose}
              className="p-1 -ml-1 text-white/80 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              title="Close"
            >
              <span className="material-symbols-outlined text-2xl">arrow_back</span>
            </button>

            {/* Profile Picture / TN Emblem Avatar */}
            <div className="relative shrink-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-emerald-950 border-2 border-white/50 flex items-center justify-center overflow-hidden shadow-inner p-1">
                <img
                  src="/tn_seal.svg"
                  alt="Government of Tamil Nadu"
                  className="w-full h-full object-contain filter drop-shadow"
                />
              </div>
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 border-2 border-[#075E54] rounded-full"></span>
            </div>

            {/* Title & Online Status */}
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 truncate">
                <h2 className="font-bold text-sm sm:text-base tracking-wide text-white leading-tight truncate">
                  TN Civic 24/7 AI Bot
                </h2>
                <span
                  className="material-symbols-outlined text-emerald-300 text-sm shrink-0"
                  title="Official Verified Tamil Nadu Government Portal"
                >
                  verified
                </span>
              </div>
              <span className="text-[10px] sm:text-[11px] text-emerald-200/90 font-medium leading-tight flex items-center gap-1 truncate">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse shrink-0"></span>
                <span>Online | 24/7 குறைதீர்ப்பு AI (Voice & Text)</span>
              </span>
            </div>
          </div>

          {/* Header Actions & Presentation Controls */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Screen Size Switcher (Compact / Wide / Fullscreen) */}
            <div className="hidden sm:flex items-center bg-[#05463e] p-0.5 rounded-xl border border-white/10 text-xs">
              <button
                onClick={() => setViewMode("compact")}
                className={`px-2 py-1 rounded-lg flex items-center gap-1 font-semibold transition-all cursor-pointer ${
                  viewMode === "compact"
                    ? "bg-emerald-500 text-white shadow-sm"
                    : "text-white/70 hover:text-white"
                }`}
                title="கைபேசி அளவு (Compact Mobile Size)"
              >
                <span className="material-symbols-outlined text-sm">smartphone</span>
                <span className="hidden md:inline text-[11px]">ஃபோன்</span>
              </button>
              <button
                onClick={() => setViewMode("wide")}
                className={`px-2 py-1 rounded-lg flex items-center gap-1 font-semibold transition-all cursor-pointer ${
                  viewMode === "wide"
                    ? "bg-emerald-500 text-white shadow-sm"
                    : "text-white/70 hover:text-white"
                }`}
                title="பெரிய திரை விளக்கக் காட்சி (Wide Presentation Size)"
              >
                <span className="material-symbols-outlined text-sm">aspect_ratio</span>
                <span className="hidden md:inline text-[11px]">பெரிய திரை</span>
              </button>
              <button
                onClick={() => setViewMode(viewMode === "fullscreen" ? "wide" : "fullscreen")}
                className={`px-2 py-1 rounded-lg flex items-center gap-1 font-semibold transition-all cursor-pointer ${
                  viewMode === "fullscreen"
                    ? "bg-amber-400 text-black shadow-sm font-bold"
                    : "text-white/70 hover:text-white"
                }`}
                title={viewMode === "fullscreen" ? "முழுத்திரையிலிருந்து வெளியேறு (Exit Fullscreen)" : "முழுத்திரை விளக்கம் (Full Screen Presentation)"}
              >
                <span className="material-symbols-outlined text-sm">
                  {viewMode === "fullscreen" ? "fullscreen_exit" : "fullscreen"}
                </span>
                <span className="hidden md:inline text-[11px]">
                  {viewMode === "fullscreen" ? "விலகு" : "முழுத்திரை"}
                </span>
              </button>
            </div>

            {/* Font Size Zoom Controller */}
            <div className="hidden md:flex items-center bg-[#05463e] p-0.5 rounded-xl border border-white/10 text-xs" title="எழுத்து அளவு மாற்றி (Font Size Zoom)">
              <button
                onClick={() => setFontSize("normal")}
                className={`px-2 py-0.5 rounded-md font-bold text-[11px] transition-all cursor-pointer ${
                  fontSize === "normal"
                    ? "bg-white text-[#075E54] shadow"
                    : "text-white/70 hover:text-white"
                }`}
                title="இயல்பு எழுத்து (Normal font)"
              >
                A
              </button>
              <button
                onClick={() => setFontSize("large")}
                className={`px-2 py-0.5 rounded-md font-bold text-xs transition-all cursor-pointer ${
                  fontSize === "large"
                    ? "bg-white text-[#075E54] shadow"
                    : "text-white/70 hover:text-white"
                }`}
                title="பெரிய எழுத்து (Large font for presentation)"
              >
                A+
              </button>
              <button
                onClick={() => setFontSize("xlarge")}
                className={`px-2 py-0.5 rounded-md font-bold text-sm transition-all cursor-pointer ${
                  fontSize === "xlarge"
                    ? "bg-white text-[#075E54] shadow"
                    : "text-white/70 hover:text-white"
                }`}
                title="மாநாடு / விளக்கக் காட்சி எழுத்து (Extra Large font)"
              >
                A++
              </button>
            </div>

            {/* Side Presentation Inspector Toggle (in wide/fullscreen) */}
            {(viewMode === "wide" || viewMode === "fullscreen") && (
              <button
                onClick={() => setShowInspector(!showInspector)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  showInspector
                    ? "bg-emerald-400 text-black shadow"
                    : "bg-white/10 hover:bg-white/20 text-white"
                }`}
                title="விளக்கக் காட்சி பலகை (Presentation Deck Panel)"
              >
                <span className="material-symbols-outlined text-sm">analytics</span>
                <span className="hidden lg:inline">விளக்கப் பலகை</span>
              </button>
            )}

            {/* Copy Transcript Button */}
            <button
              onClick={handleCopyTranscript}
              className="hidden sm:flex bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-2 sm:px-2.5 py-1.5 rounded-xl items-center gap-1 transition-all cursor-pointer shrink-0"
              title="முழு உரையாடலையும் நகலெடு (Copy Full Conversation Transcript)"
            >
              <span className="material-symbols-outlined text-sm">
                {copiedTranscript ? "check" : "content_copy"}
              </span>
              <span className="hidden xl:inline">
                {copiedTranscript ? "நகலானது!" : "உரையாடல் நகல்"}
              </span>
            </button>

            {/* Jump to Department Dashboard */}
            {intakeStage === "COMPLETED" && (
              <button
                onClick={() => {
                  onClose();
                  if (onNavigateToDashboard) {
                    onNavigateToDashboard();
                  }
                }}
                className="bg-orange-500 hover:bg-orange-400 text-white font-extrabold text-[11px] px-2 sm:px-2.5 py-1.5 rounded-xl flex items-center gap-1 shadow transition-all active:scale-95 cursor-pointer shrink-0"
                title="துறை தலைமை டேஷ்போர்டில் புகாரைப் பார்க்கவும்"
              >
                <span className="material-symbols-outlined text-xs">dashboard</span>
                <span className="hidden sm:inline">டேஷ்போர்டு</span>
              </button>
            )}

            {/* Launch Real External WhatsApp */}
            <button
              onClick={() => handleOpenRealWhatsApp()}
              className="bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-xs p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl flex items-center gap-1 shadow-md transition-all active:scale-95 cursor-pointer shrink-0"
              title="Launch normal WhatsApp application on phone or desktop"
            >
              <span className="material-symbols-outlined text-sm sm:text-base">open_in_new</span>
              <span className="hidden sm:inline">WhatsApp</span>
            </button>

            {/* Mobile Fullscreen toggle icon */}
            <button
              onClick={() => setViewMode(viewMode === "fullscreen" ? "compact" : "fullscreen")}
              className="sm:hidden p-1.5 text-white/80 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              title="முழுத்திரை"
            >
              <span className="material-symbols-outlined text-lg">
                {viewMode === "fullscreen" ? "fullscreen_exit" : "fullscreen"}
              </span>
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="p-1.5 text-white/80 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              title="மூடு"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>
          </div>
        </header>

        {/* 5-Step Guided Intake Progress Stepper */}
        <div className="bg-[#121b22] border-b border-white/10 px-3 py-2 shrink-0">
          <div className="flex items-center justify-between gap-1 overflow-x-auto no-scrollbar">
            {stagesList.map((st, idx) => {
              const isActive = idx === currentStageIndex;
              const isPassed = idx < currentStageIndex;
              return (
                <div
                  key={st.key}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap transition-all ${
                    isActive
                      ? "bg-emerald-600/90 text-white shadow-sm ring-1 ring-emerald-400"
                      : isPassed
                      ? "bg-emerald-950/70 text-emerald-400 border border-emerald-500/20"
                      : "bg-white/5 text-white/40"
                  }`}
                >
                  <span className="material-symbols-outlined text-xs">
                    {isPassed ? "check_circle" : st.icon}
                  </span>
                  <span>{st.label}</span>
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping ml-0.5"></span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Tab Switcher: Chat Sandbox | Real WhatsApp Setup | Webhook Simulator */}
        <div className="bg-[#111b21] border-b border-white/10 px-3 py-1.5 flex items-center justify-between text-xs font-semibold shrink-0">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setActiveTab("chat")}
              className={`px-3 py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === "chat"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-white/60 hover:text-white hover:bg-white/5"
              }`}
            >
              <span className="material-symbols-outlined text-sm">forum</span>
              <span>24/7 AI Chat</span>
            </button>
            <button
              onClick={() => setActiveTab("real_whatsapp")}
              className={`px-3 py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === "real_whatsapp"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-white/60 hover:text-white hover:bg-white/5"
              }`}
            >
              <span className="material-symbols-outlined text-sm">qr_code_scanner</span>
              <span>Real WhatsApp (QR)</span>
            </button>
            <button
              onClick={() => setActiveTab("webhook")}
              className={`px-3 py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === "webhook"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-white/60 hover:text-white hover:bg-white/5"
              }`}
            >
              <span className="material-symbols-outlined text-sm">webhook</span>
              <span>API / Webhook</span>
            </button>
          </div>

          {/* Voice Language Toggle */}
          <div className="flex items-center gap-1 text-[11px]">
            <button
              onClick={() => setSpeechLanguage((prev) => (prev === "ta-IN" ? "en-IN" : "ta-IN"))}
              className="bg-emerald-950 text-emerald-300 hover:text-white px-2 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1 font-bold cursor-pointer"
              title="Click to toggle Tamil / English speech recognition"
            >
              <span className="material-symbols-outlined text-xs">translate</span>
              <span>{speechLanguage === "ta-IN" ? "தமிழ் (Tamil)" : "English (IN)"}</span>
            </button>
          </div>
        </div>

        {/* Dynamic Impact Elevation Notice Banner */}
        {impactVerifiedBadge && (
          <div className="bg-emerald-950/95 border-b border-emerald-500/40 px-4 py-2 flex items-center justify-between text-xs text-emerald-200 animate-fadeIn shrink-0">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-emerald-400 text-base">
                group_work
              </span>
              <span>
                <strong className="text-white">சமூக பாதிப்பு உறுதி செய்யப்பட்டது:</strong> (~{impactVerifiedBadge.people || 500} பொதுமக்கள்)
                {impactVerifiedBadge.elevated && (
                  <span className="ml-1.5 px-1.5 py-0.5 bg-red-600 text-white font-extrabold text-[10px] rounded tracking-wide">
                    CRITICAL PRIORITY
                  </span>
                )}
                {impactVerifiedBadge.ticketId && (
                  <span className="ml-1.5 text-orange-400 font-bold">
                    #{impactVerifiedBadge.ticketId}
                  </span>
                )}
              </span>
            </div>
            <span className="text-[10px] text-emerald-300 font-bold bg-emerald-900/60 px-2 py-0.5 rounded-full border border-emerald-500/30">
              SLA Auto-Updated
            </span>
          </div>
        )}

        {/* MAIN BODY: TAB 1 - 24/7 AI Chat Sandbox */}
        {activeTab === "chat" && (
          <div className="flex-1 flex overflow-hidden min-h-0">
            {/* LEFT / MAIN COLUMN: Spacious WhatsApp Conversation View */}
            <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-[#0b141a]">
              {/* Messages Feed */}
              <div
                className="flex-1 overflow-y-auto p-3.5 sm:p-5 lg:p-6 space-y-4"
                style={{
                  backgroundColor: "#0b141a",
                  backgroundImage: "radial-gradient(#1f2c34 1px, transparent 1px)",
                  backgroundSize: "22px 22px",
                }}
              >
                {/* Security & Official Encryption Notice */}
                <div className="flex justify-center mb-2">
                  <div className="bg-[#182229] border border-[#222e35] text-[#ffd279] text-xs text-center px-4 py-2 rounded-xl max-w-lg shadow-sm flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined text-sm shrink-0">lock</span>
                    <span className="leading-snug">
                      அரசு 24/7 நேரடி குறைதீர்ப்பு வாட்ஸ்அப் AI. நீங்கள் பேசும் குரல் / உரை நேரடியாக துறை தலைமைக்கு பதிவு செய்யப்படுகிறது.
                    </span>
                  </div>
                </div>

                {/* Status Indicator Chip */}
                <div className="flex justify-center mb-2">
                  <div className="bg-white/5 border border-white/10 text-white/80 text-xs px-4 py-1.5 rounded-full flex items-center gap-2 shadow-sm">
                    <span className="material-symbols-outlined text-orange-400 text-sm">support_agent</span>
                    <span className="font-bold text-white">
                      {activeTicketId && activeTicketId !== "CIV-2026-NEW"
                        ? `புகார் எண்: #${activeTicketId}`
                        : "படிமுறை வழிகாட்டி புகார் பதிவு (Guided Intake)"}
                    </span>
                    <span className="text-white/40">•</span>
                    <span className="text-emerald-400 font-semibold">Tamil & Tanglish Civic AI</span>
                  </div>
                </div>

                {/* Messages Feed */}
                {messages.map((msg) => {
                  const isBot = msg.sender === "bot";
                  const timeStr = new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isBot ? "items-start" : "items-end"} animate-fadeIn`}
                    >
                      <div
                        className={`max-w-[92%] sm:max-w-[85%] lg:max-w-[80%] rounded-2xl ${fontClasses.bubblePadding} shadow-md relative ${
                          isBot
                            ? "bg-[#202c33] text-gray-100 rounded-tl-none border border-white/5"
                            : "bg-[#005c4b] text-white rounded-tr-none border border-emerald-400/20"
                        }`}
                      >
                        {/* Sender label for bot */}
                        {isBot && (
                          <div className="flex items-center justify-between gap-1.5 mb-2 pb-1.5 border-b border-white/10">
                            <div className="flex items-center gap-1.5">
                              <span className={`${fontClasses.sender} text-emerald-400 tracking-wide flex items-center gap-1`}>
                                <span>🏛️</span>
                                <span>தமிழ்நாடு அரசு 24/7 AI முகவர்</span>
                              </span>
                              <span className={`${fontClasses.badge} bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded font-semibold border border-emerald-500/30`}>
                                Verified
                              </span>
                            </div>
                            <span className={`${fontClasses.meta} text-white/40 font-medium`}>Govt AI System</span>
                          </div>
                        )}

                        {/* Attached Image if user sent photo */}
                        {msg.imageUrl && (
                          <div className="mb-2.5 rounded-xl overflow-hidden border border-white/10 max-h-56">
                            <img
                              src={msg.imageUrl}
                              alt="Citizen Evidence"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}

                        {/* WhatsApp Voice Note UI if message is an audio note */}
                        {msg.audioNote && (
                          <div className="mb-3 p-2.5 rounded-xl bg-black/30 border border-emerald-400/30 flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow">
                              <span className="material-symbols-outlined text-2xl">play_arrow</span>
                            </div>
                            <div className="flex-1 flex flex-col justify-center">
                              {/* Audio Waveform Bars Graphic */}
                              <div className="flex items-center gap-0.5 h-4">
                                {[35, 75, 45, 95, 60, 30, 85, 55, 90, 70, 40, 80, 50, 100, 65, 45, 85, 30, 60, 40].map(
                                  (val, idx) => (
                                    <div
                                      key={idx}
                                      style={{ height: `${val}%` }}
                                      className="w-1 bg-emerald-300 rounded-full"
                                    />
                                  )
                                )}
                              </div>
                              <div className="flex items-center justify-between text-[11px] text-emerald-200 mt-1 font-semibold">
                                <span className="flex items-center gap-1">
                                  <span className="material-symbols-outlined text-xs">mic</span>
                                  குரல் செய்தி (Tamil Voice Note)
                                </span>
                                <span>{msg.audioDuration || "0:05"}</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Message Content with Selected Font Scaling */}
                        <div className={`${fontClasses.message} whitespace-pre-wrap leading-relaxed`}>
                          {msg.text}
                        </div>

                        {/* Official Generated Ticket Card Inside WhatsApp */}
                        {msg.createdTicket && (
                          <div className="mt-3.5 p-3.5 rounded-xl bg-black/50 border border-emerald-500/50 text-xs space-y-3 shadow-lg">
                            <div className="flex items-center justify-between pb-2 border-b border-white/10">
                              <div className="flex items-center gap-2">
                                <span className="material-symbols-outlined text-emerald-400 text-lg">
                                  check_circle
                                </span>
                                <span className="font-black text-orange-400 text-sm sm:text-base">
                                  #{msg.createdTicket.ticketId}
                                </span>
                              </div>
                              <span className="px-2.5 py-1 rounded-full bg-red-600 text-white font-extrabold text-[10px] tracking-wide shadow">
                                {msg.createdTicket.priority} PRIORITY ({msg.createdTicket.priorityScore || 94}/100)
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div>
                                <span className="text-white/50 block text-[11px]">ஒதுக்கப்பட்ட துறை:</span>
                                <div className="text-white font-bold truncate">
                                  {msg.createdTicket.department}
                                </div>
                              </div>
                              <div>
                                <span className="text-white/50 block text-[11px]">SLA காலக்கெடு:</span>
                                <div className="text-emerald-300 font-bold">
                                  {msg.createdTicket.initialSlaHours || 12} மணி நேரம்
                                </div>
                              </div>
                              <div>
                                <span className="text-white/50 block text-[11px]">பொறுப்பு அதிகாரி:</span>
                                <div className="text-white font-bold truncate">
                                  {msg.createdTicket.assignedOfficer || "Chief Engineer"}
                                </div>
                              </div>
                              <div>
                                <span className="text-white/50 block text-[11px]">பதிவான இடம்:</span>
                                <div className="text-amber-300 font-bold truncate">
                                  {msg.createdTicket.locationName || "சென்னை"}
                                </div>
                              </div>
                            </div>

                            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                              <span className="text-emerald-300 font-semibold flex items-center gap-1 text-[11px]">
                                <span className="material-symbols-outlined text-xs">verified</span>
                                அரசு போர்ட்டலில் பதிவு செய்யப்பட்டது
                              </span>
                              <button
                                onClick={() => {
                                  onClose();
                                  if (onNavigateToDashboard) {
                                    onNavigateToDashboard();
                                  }
                                }}
                                className="px-3 py-1.5 bg-orange-600 hover:bg-orange-500 text-white font-extrabold rounded-lg shadow transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                              >
                                <span>டேஷ்போர்டில் பார்</span>
                                <span className="material-symbols-outlined text-xs">arrow_forward</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Message Meta (Time & Double Tick) */}
                        <div className={`flex items-center justify-end gap-1 mt-1.5 ${fontClasses.meta} text-white/50`}>
                          <span>{timeStr}</span>
                          {!isBot && (
                            <span
                              className="material-symbols-outlined text-cyan-400 text-xs"
                              title="Read by 24/7 Government AI System"
                            >
                              done_all
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Typing Indicator */}
                {isLoading && (
                  <div className="flex items-start animate-fadeIn">
                    <div className="bg-[#202c33] border border-white/5 rounded-2xl rounded-tl-none px-4 py-3 shadow-md flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce"></span>
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:0.2s]"></span>
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:0.4s]"></span>
                      <span className="text-xs sm:text-sm text-white/70 ml-2 font-medium">
                        தமிழ்நாடு அரசு AI உங்கள் குரல்/தகவலை பகுப்பாய்வு செய்கிறது...
                      </span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Quick Tamil Voice Samples for Testing Voice Input */}
              <div className="bg-[#10191f] border-t border-white/5 px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
                <span className="text-[11px] text-emerald-400 font-bold whitespace-nowrap flex items-center gap-1 shrink-0">
                  <span className="material-symbols-outlined text-sm">record_voice_over</span>
                  குரல் மாதிரி (Voice Test):
                </span>
                <button
                  onClick={() =>
                    handleSendVoiceNote("எங்கள் தெருவில் சாலை மிகவும் பள்ளமாக சேதமடைந்துள்ளது, வாகனங்கள் செல்ல முடியவில்லை.")
                  }
                  className="whitespace-nowrap px-3 py-1 rounded-full text-xs font-medium bg-[#1a262d] hover:bg-[#22333d] text-emerald-300 border border-emerald-500/30 transition-colors cursor-pointer"
                >
                  🎤 1. சாலை பள்ளம்
                </button>
                <button
                  onClick={() =>
                    handleSendVoiceNote("அண்ணா நகர் 2வது அவென்யூ, 102வது வார்டு, சென்னை.")
                  }
                  className="whitespace-nowrap px-3 py-1 rounded-full text-xs font-medium bg-[#1a262d] hover:bg-[#22333d] text-emerald-300 border border-emerald-500/30 transition-colors cursor-pointer"
                >
                  🎤 2. லொகேஷன்
                </button>
                <button
                  onClick={() =>
                    handleSendVoiceNote("ஒன்றரை அடி ஆழம் பள்ளம், 2 வாரமா கிடக்குது, மழை நீர் தேங்கிடுச்சு.")
                  }
                  className="whitespace-nowrap px-3 py-1 rounded-full text-xs font-medium bg-[#1a262d] hover:bg-[#22333d] text-emerald-300 border border-emerald-500/30 transition-colors cursor-pointer"
                >
                  🎤 3. சேத விவரம்
                </button>
                <button
                  onClick={() =>
                    handleSendVoiceNote("முழு தெருவில் 500 குடும்பங்கள் பாதிக்கப்பட்டுள்ளோம், பள்ளி மாணவர்கள் விழுந்து விபத்து அபாயம் அதிகம்.")
                  }
                  className="whitespace-nowrap px-3 py-1 rounded-full text-xs font-medium bg-[#1a262d] hover:bg-[#22333d] text-emerald-300 border border-emerald-500/30 transition-colors cursor-pointer"
                >
                  🎤 4. மக்கள் பாதிப்பு
                </button>
              </div>

              {/* Quick Reply Chips */}
              {suggestedReplies.length > 0 && (
                <div className="bg-[#111b21] border-t border-white/5 px-3 py-2 overflow-x-auto flex items-center gap-2 no-scrollbar shrink-0">
                  <span className="text-[11px] text-white/40 whitespace-nowrap font-medium flex items-center gap-1 pl-1 shrink-0">
                    <span className="material-symbols-outlined text-sm text-emerald-400">touch_app</span>
                    விரைவு பதில்:
                  </span>
                  {suggestedReplies.map((replyText, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(replyText)}
                      disabled={isLoading}
                      className="whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium bg-[#202c33] hover:bg-[#2a3942] active:bg-emerald-800 text-emerald-300 border border-emerald-500/30 hover:border-emerald-400 transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
                    >
                      {replyText}
                    </button>
                  ))}
                </div>
              )}

              {/* Image Preview if selected */}
              {selectedImage && (
                <div className="bg-[#1f2c34] px-4 py-2 border-t border-white/10 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2">
                    <img
                      src={selectedImage}
                      alt="Selected Preview"
                      className="w-10 h-10 rounded-lg object-cover border border-emerald-400"
                    />
                    <span className="text-xs text-white/80 font-medium">புகைப்படம் இணைக்கப்பட்டுள்ளது (Photo Attached)</span>
                  </div>
                  <button
                    onClick={() => setSelectedImage(null)}
                    className="p-1 text-white/60 hover:text-white rounded-full cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">close</span>
                  </button>
                </div>
              )}

              {/* Live Speech Recognition Wave Banner if active */}
              {isListening && (
                <div className="bg-red-950/95 border-t border-red-500/50 px-4 py-2.5 flex items-center justify-between animate-fadeIn shrink-0">
                  <div className="flex items-center gap-2 text-red-200 text-xs font-bold">
                    <span className="w-3 h-3 rounded-full bg-red-500 animate-ping"></span>
                    <span>
                      🎙️ தமிழில் பேசவும்... ({speechDuration}s)
                    </span>
                    <div className="flex items-center gap-1 h-3 ml-2">
                      <span className="w-1 h-3 bg-red-400 rounded-full animate-bounce"></span>
                      <span className="w-1 h-4 bg-red-300 rounded-full animate-bounce [animation-delay:0.15s]"></span>
                      <span className="w-1 h-2 bg-red-400 rounded-full animate-bounce [animation-delay:0.3s]"></span>
                    </div>
                    {interimTranscript && (
                      <span className="text-white/90 font-medium italic ml-2 truncate max-w-xs">
                        "{interimTranscript}"
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleSendVoiceNote()}
                      className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold rounded-lg shadow cursor-pointer"
                    >
                      அனுப்பு (Send)
                    </button>
                    <button
                      onClick={handleToggleVoiceRecord}
                      className="px-2 py-1 bg-white/10 hover:bg-white/20 text-white text-xs rounded-lg cursor-pointer"
                    >
                      ரத்து
                    </button>
                  </div>
                </div>
              )}

              {/* WhatsApp Chat Input Footer */}
              <footer className="bg-[#202c33] p-2.5 sm:p-3 flex items-center gap-2 border-t border-white/10 shrink-0">
                {/* Photo Upload Attachment Button */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach photo of the grievance"
                  className="p-2 text-white/70 hover:text-emerald-400 hover:bg-white/5 rounded-full transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-xl">add_photo_alternate</span>
                </button>

                {/* Voice Record Toggle */}
                <button
                  type="button"
                  onClick={handleToggleVoiceRecord}
                  title={isListening ? "Stop listening" : "Speak in Tamil / English (Voice to text)"}
                  className={`p-2 rounded-full transition-all cursor-pointer ${
                    isListening
                      ? "text-white bg-red-600 shadow-[0_0_15px_rgba(239,68,68,0.8)] scale-110 animate-pulse"
                      : "text-white/70 hover:text-emerald-400 hover:bg-white/5"
                  }`}
                >
                  <span className="material-symbols-outlined text-xl">mic</span>
                </button>

                {/* Text Input */}
                <div className="flex-1 relative">
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    placeholder={
                      intakeStage === "AWAITING_INITIAL"
                        ? "உங்கள் பிரச்சனையை தமிழில் அல்லது Tanglish-ல் கூறவும்..."
                        : intakeStage === "AWAITING_LOCATION"
                        ? "உங்கள் பகுதி, தெரு முகவரி அல்லது லொகேஷன் தெரிவிக்கவும்..."
                        : intakeStage === "AWAITING_DETAILS"
                        ? "பள்ளத்தின் ஆழம், சேத விவரம் அல்லது நாட்களை கூறவும்..."
                        : intakeStage === "AWAITING_IMPACT"
                        ? "எத்தனை மக்கள் & குடும்பங்கள் பாதிக்கப்பட்டுள்ளனர்?..."
                        : "கேள்வி அல்லது தகவலை தட்டச்சு செய்யவும்..."
                    }
                    disabled={isLoading}
                    className="w-full bg-[#2a3942] text-white placeholder-white/40 text-xs sm:text-sm px-4 py-2.5 rounded-full border border-transparent focus:border-emerald-500 focus:outline-none transition-colors"
                  />
                </div>

                {/* Send Button */}
                <button
                  onClick={() => handleSendMessage()}
                  disabled={(!inputText.trim() && !selectedImage) || isLoading}
                  className="w-10 h-10 rounded-full bg-[#00a884] hover:bg-[#008f6f] active:scale-95 disabled:opacity-40 disabled:hover:bg-[#00a884] text-white flex items-center justify-center transition-all shadow-md cursor-pointer shrink-0"
                  title="Send Message"
                >
                  <span className="material-symbols-outlined text-xl -mr-0.5">send</span>
                </button>
              </footer>
            </div>

            {/* RIGHT COLUMN: Live Presentation & Grievance Flow Inspector Panel */}
            {(viewMode === "wide" || viewMode === "fullscreen") && showInspector && (
              <aside className="hidden lg:flex w-80 xl:w-96 border-l border-white/10 bg-[#0c161d] flex-col shrink-0 overflow-y-auto p-4 space-y-4 shadow-xl">
                {/* Header */}
                <div className="bg-[#142028] border border-white/10 p-3.5 rounded-2xl space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-black text-emerald-400 uppercase tracking-wider">
                      <span className="material-symbols-outlined text-base">developer_board</span>
                      விளக்கக் காட்சி பலகை
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                      LIVE DECK
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white">
                    24/7 AI குறைதீர்ப்பு பணிப்பாய்வு
                  </h3>
                  <p className="text-[11px] text-white/60 leading-relaxed">
                    வாட்ஸ்அப் மூலம் பொதுமக்கள் பதிவு செய்யும் புகார்கள் எவ்வாறு தானாகப் பகுப்பாய்வு செய்யப்பட்டு சம்பந்தப்பட்ட துறை தலைவருக்கு செல்கிறது என்ற விளக்கம்.
                  </p>
                </div>

                {/* 5-Stage Step Progress Visualizer */}
                <div className="bg-[#111c24] border border-white/10 p-3.5 rounded-2xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-sm text-cyan-400">conversion_path</span>
                      படிமுறை வழிகாட்டி நிலை (5-Stages)
                    </span>
                    <span className="text-[10px] text-white/50 font-mono">
                      நிலை {currentStageIndex + 1} / 5
                    </span>
                  </div>

                  <div className="space-y-2">
                    {stagesList.map((st, idx) => {
                      const isActive = idx === currentStageIndex;
                      const isPassed = idx < currentStageIndex;

                      return (
                        <div
                          key={st.key}
                          className={`p-2.5 rounded-xl border transition-all ${
                            isActive
                              ? "bg-emerald-950/80 border-emerald-400/60 shadow-md ring-1 ring-emerald-500/30"
                              : isPassed
                              ? "bg-[#18262f]/60 border-emerald-500/20 text-white/80"
                              : "bg-white/[0.02] border-white/5 text-white/40"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                                  isPassed
                                    ? "bg-emerald-500 text-black"
                                    : isActive
                                    ? "bg-emerald-400 text-black animate-pulse"
                                    : "bg-white/10 text-white/40"
                                }`}
                              >
                                {isPassed ? "✓" : st.stepNum}
                              </span>
                              <span
                                className={`text-xs font-bold ${
                                  isActive
                                    ? "text-white"
                                    : isPassed
                                    ? "text-emerald-300"
                                    : "text-white/40"
                                }`}
                              >
                                {st.label}
                              </span>
                            </div>
                            {isActive && (
                              <span className="text-[9px] bg-emerald-500 text-black px-1.5 py-0.5 rounded font-black tracking-wide animate-pulse">
                                நடப்பு நிலை
                              </span>
                            )}
                            {isPassed && (
                              <span className="text-[9px] text-emerald-400 font-bold">
                                முடிந்தது
                              </span>
                            )}
                          </div>
                          <p
                            className={`text-[11px] mt-1 pl-7 leading-normal ${
                              isActive
                                ? "text-emerald-200/90 font-medium"
                                : isPassed
                                ? "text-white/60"
                                : "text-white/30"
                            }`}
                          >
                            {st.desc}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Live Ticket & Official Assignment Snapshot */}
                <div className="bg-[#111c24] border border-white/10 p-3.5 rounded-2xl space-y-2.5">
                  <div className="flex items-center justify-between pb-1.5 border-b border-white/10">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-sm text-orange-400">assignment</span>
                      நடப்பு புகார் விவரக் குறிப்பு
                    </span>
                    <span className="text-xs font-black text-orange-400 font-mono">
                      #{activeTicketId}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-white/50 text-[11px]">ஒதுக்கப்பட்ட துறை:</span>
                      <span className="text-white font-bold text-right truncate max-w-[180px]">
                        {issue?.department || "நெடுஞ்சாலை & சாலைப் பராமரிப்பு"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-white/50 text-[11px]">பொறுப்பு அதிகாரி:</span>
                      <span className="text-emerald-300 font-bold text-right">
                        {issue?.assignedOfficer || "Chief Engineer (துறை தலைமைப் பொறியாளர்)"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-white/50 text-[11px]">AI முன்னுரிமை ஸ்கோர்:</span>
                      <span className="px-2 py-0.5 rounded-md bg-red-600/80 text-white font-extrabold text-[10px]">
                        {issue?.priorityScore || (impactVerifiedBadge?.elevated ? 96 : 88)} / 100
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-white/50 text-[11px]">SLA காலக்கெடு:</span>
                      <span className="text-amber-300 font-bold text-right">
                        {issue?.initialSlaHours || (impactVerifiedBadge?.elevated ? 12 : 24)} மணி நேரத்திற்குள்
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-white/50 text-[11px]">பாதிக்கப்பட்ட மக்கள்:</span>
                      <span className="text-cyan-300 font-bold">
                        ~{impactVerifiedBadge?.people || 500} பொதுமக்கள்
                      </span>
                    </div>
                  </div>
                </div>

                {/* Presentation Action Controls */}
                <div className="bg-[#142028] border border-white/10 p-3.5 rounded-2xl space-y-2">
                  <span className="text-[11px] font-bold text-white/70 uppercase tracking-wider block">
                    விளக்கக் காட்சி கருவிகள் (Presentation Tools):
                  </span>

                  {/* Copy Full Transcript */}
                  <button
                    onClick={handleCopyTranscript}
                    className="w-full bg-[#1e2f3a] hover:bg-[#283e4c] active:scale-98 text-white font-bold text-xs py-2.5 px-3 rounded-xl border border-white/10 flex items-center justify-between transition-all cursor-pointer shadow-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-emerald-400 text-sm">
                        {copiedTranscript ? "check_circle" : "content_copy"}
                      </span>
                      <span>{copiedTranscript ? "நகலெடுக்கப்பட்டது! ✓" : "முழு உரையாடலையும் நகலெடு"}</span>
                    </div>
                    <span className="text-[10px] text-white/40">Copy</span>
                  </button>

                  {/* Open Department Dashboard */}
                  <button
                    onClick={() => {
                      onClose();
                      if (onNavigateToDashboard) {
                        onNavigateToDashboard();
                      }
                    }}
                    className="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 active:scale-98 text-white font-extrabold text-xs py-2.5 px-3 rounded-xl flex items-center justify-between transition-all cursor-pointer shadow-md"
                  >
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-sm">dashboard</span>
                      <span>துறை தலைமை போர்ட்டலுக்கு செல்</span>
                    </div>
                    <span className="material-symbols-outlined text-xs">arrow_forward</span>
                  </button>

                  {/* Reset For Fresh Demo */}
                  <button
                    onClick={handleResetForDemo}
                    className="w-full bg-white/5 hover:bg-white/10 active:scale-98 text-white/70 hover:text-white font-semibold text-xs py-2 px-3 rounded-xl border border-white/5 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">restart_alt</span>
                    <span>புதிய மாதிரி புகார் தொடங்கு (Reset Demo)</span>
                  </button>
                </div>
              </aside>
            )}
          </div>
        )}

        {/* TAB 2 - Real WhatsApp (Mobile & Web Connection) */}
        {activeTab === "real_whatsapp" && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[#0b141a] text-white">
            <div className="text-center space-y-1.5 max-w-md mx-auto">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#25D366]/20 border border-[#25D366]/40 text-[#25D366] text-xs font-bold">
                <span className="material-symbols-outlined text-sm">chat</span>
                Direct Real WhatsApp Connectivity
              </div>
              <h3 className="text-lg sm:text-xl font-black text-white">
                உங்கள் சொந்த வாட்ஸ்அப் செயலியில் இணைக்கவும்
              </h3>
              <p className="text-xs text-white/70 leading-relaxed">
                உங்கள் மொபைல் கேமரா மூலம் கீழே உள்ள QR குறியீட்டை ஸ்கேன் செய்யுங்கள், அல்லது பட்டனை கிளிக் செய்து உங்கள் ஃபோனில் உள்ள WhatsApp App-ல் நேரடியாக AI குறைதீர்ப்பு அதிகாரியுடன் உரையாடலை துவங்குங்கள்!
              </p>
            </div>

            {/* QR Code Container */}
            <div className="flex flex-col items-center justify-center gap-3">
              <div className="p-4 bg-white rounded-3xl shadow-2xl border-4 border-[#25D366] flex flex-col items-center">
                <img
                  src={qrApiUrl}
                  alt="WhatsApp Chat QR Code"
                  className="w-56 h-56 object-contain"
                />
                <div className="mt-2 text-center">
                  <span className="text-[11px] font-extrabold text-[#075E54] tracking-wide block">
                    GOVT OF TAMIL NADU 24/7 AI BOT
                  </span>
                  <span className="text-[10px] text-gray-500 font-semibold">
                    Scan with Phone Camera or WhatsApp
                  </span>
                </div>
              </div>

              {/* Bot Number Card */}
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-2 rounded-2xl">
                <span className="material-symbols-outlined text-emerald-400">call</span>
                <span className="text-xs text-white/60">அரசு உதவி எண்:</span>
                <span className="text-sm font-black text-white tracking-wider">{botPhone}</span>
              </div>
            </div>

            {/* Direct Launch Buttons for Tamil & Tanglish */}
            <div className="space-y-2.5 max-w-md mx-auto">
              <div className="text-xs font-bold text-white/80 uppercase tracking-wider flex items-center gap-1.5">
                <span className="material-symbols-outlined text-emerald-400 text-sm">touch_app</span>
                நேரடி வாட்ஸ்அப் துவக்கிகள் (1-Click Launchers):
              </div>

              <button
                onClick={() => handleOpenRealWhatsApp("வணக்கம், என் பகுதியில் உள்ள குறைபாட்டை பதிவு செய்ய விரும்புகிறேன்.")}
                className="w-full bg-[#25D366] hover:bg-[#20ba59] active:scale-98 text-black font-extrabold text-xs sm:text-sm px-4 py-3 rounded-2xl flex items-center justify-between shadow-lg transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5 text-left">
                  <span className="material-symbols-outlined text-xl">send</span>
                  <div>
                    <div className="leading-tight">தமிழில் துவங்க (Start in Tamil)</div>
                    <div className="text-[11px] font-semibold text-black/70">"வணக்கம், என் பகுதியில் உள்ள குறைபாட்டை பதிவு செய்ய விரும்புகிறேன்..."</div>
                  </div>
                </div>
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </button>

              <button
                onClick={() => handleOpenRealWhatsApp("Vanakkam, en area la oru mukkiyamana civic complaint report pannanum.")}
                className="w-full bg-[#202c33] hover:bg-[#2a3942] active:scale-98 text-white font-bold text-xs sm:text-sm px-4 py-3 rounded-2xl border border-white/10 flex items-center justify-between shadow transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5 text-left">
                  <span className="material-symbols-outlined text-emerald-400 text-xl">chat</span>
                  <div>
                    <div className="leading-tight">Tanglish-ல் துவங்க (Start in Tanglish)</div>
                    <div className="text-[11px] font-normal text-white/60">"Vanakkam, en area la oru mukkiyamana civic complaint report pannanum..."</div>
                  </div>
                </div>
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </button>

              <button
                onClick={() => handleOpenRealWhatsApp("🚨 அவசர ஆபத்து: சாலையில் மின்கம்பி/பெரிய பள்ளம் விபத்து அபாயம் உள்ளது. உடனடி நடவடிக்கை தேவை!")}
                className="w-full bg-red-950/80 hover:bg-red-900 border border-red-500/40 text-red-200 font-bold text-xs sm:text-sm px-4 py-2.5 rounded-2xl flex items-center justify-between transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-red-400 text-lg">warning</span>
                  <span>அவசர விபத்து / மின்கம்பி அபாயம் (Emergency 12h SLA)</span>
                </div>
                <span className="material-symbols-outlined text-sm">open_in_new</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 3 - Meta WhatsApp Cloud API & Webhook Hub */}
        {activeTab === "webhook" && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#0b141a] text-white">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-emerald-400">api</span>
                Meta WhatsApp Business Cloud API & Webhook Integration
              </h3>
              <p className="text-xs text-white/60">
                This endpoint handles real-time bidirectional messaging with the Meta WhatsApp Cloud API so messages typed in normal WhatsApp are processed by Gemini AI.
              </p>
            </div>

            {/* Webhook Connection Parameters Card */}
            <div className="bg-[#182229] border border-white/10 rounded-2xl p-4 space-y-3">
              <h4 className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                Production Webhook Details:
              </h4>

              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-white/50 block text-[11px]">Callback URL (Meta Developer Portal):</span>
                  <code className="bg-black/50 px-2.5 py-1.5 rounded-lg font-mono text-emerald-400 text-xs block mt-1 break-all select-all">
                    {window.location.origin}/api/whatsapp/webhook
                  </code>
                </div>

                <div>
                  <span className="text-white/50 block text-[11px]">Verify Token (hub.verify_token):</span>
                  <code className="bg-black/50 px-2.5 py-1.5 rounded-lg font-mono text-cyan-300 text-xs block mt-1 select-all">
                    civic_tn_webhook_token_2026
                  </code>
                </div>

                <div>
                  <span className="text-white/50 block text-[11px]">Supported Webhook Events:</span>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    <span className="bg-emerald-900/60 text-emerald-300 px-2 py-0.5 rounded text-[10px] font-mono">messages</span>
                    <span className="bg-emerald-900/60 text-emerald-300 px-2 py-0.5 rounded text-[10px] font-mono">message_status</span>
                    <span className="bg-emerald-900/60 text-emerald-300 px-2 py-0.5 rounded text-[10px] font-mono">quick_reply</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Test Simulation Button */}
            <div className="bg-[#182229] border border-white/10 rounded-2xl p-4 space-y-3">
              <h4 className="text-xs font-bold text-orange-400 uppercase tracking-wider flex items-center gap-1.5">
                <span className="material-symbols-outlined text-sm">smart_toy</span>
                Simulate Real Incoming WhatsApp Message from Citizen Phone
              </h4>
              <p className="text-xs text-white/60">
                Click below to simulate an incoming message from a citizen's mobile phone (+91 94440 88990) reporting a live street light failure in Tanglish.
              </p>

              <button
                onClick={async () => {
                  setIsLoading(true);
                  try {
                    const res = await fetch("/api/whatsapp/simulate-incoming", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        fromPhone: "+91 94440 88990",
                        message: "Anna nagar 4th street la 3 naala street light eriyala romba dark ah irukku, accident aaga vaipu irukku",
                        senderName: "Karthik Raja",
                      }),
                    });
                    const data = await res.json();
                    if (data.success && data.aiRedressalResult?.createdIssue) {
                      if (onIssueCreated) {
                        onIssueCreated(data.aiRedressalResult.createdIssue);
                      }
                      setActiveTab("chat");
                      setMessages((prev) => [
                        ...prev,
                        data.aiRedressalResult.userMessage,
                        data.aiRedressalResult.botMessage,
                      ]);
                    }
                  } catch (e) {
                    console.error("Simulation error:", e);
                  } finally {
                    setIsLoading(false);
                  }
                }}
                disabled={isLoading}
                className="bg-orange-600 hover:bg-orange-500 active:scale-95 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 shadow cursor-pointer disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-sm">play_arrow</span>
                <span>Simulate Citizen Incoming WhatsApp Message</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
