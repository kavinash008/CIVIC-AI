import React, { useState, useEffect, useRef } from "react";
import { AIAnalysisResult, CivicIssue } from "../types";
import { TamilNaduMapPicker } from "./TamilNaduMapPicker";
import { ExistingIssuesPreview } from "./ExistingIssuesPreview";
import { OfflineQueueManager } from "./OfflineQueueManager";
import {
  MAJOR_DEPARTMENTS_CONFIG,
  getDepartmentConfig,
  getComplaintTypesForDepartment,
  getSamplePhotosForSelection,
  SampleProofPhoto,
} from "../data/defaultProofPhotos";
import {
  saveReportToQueue,
  generateOfflineAnalysis,
} from "../utils/offlineQueue";
import { reverseGeocodeCoords } from "../utils/reverseGeocode";

interface ReportScreenProps {
  onAnalysisComplete: (
    analysis: AIAnalysisResult,
    formData: {
      title: string;
      category: string;
      description: string;
      imageBase64?: string;
      locationName: string;
      lat: number;
      lng: number;
      citizenPhone?: string;
      enableWhatsAppFollowUp?: boolean;
    },
    isOffline?: boolean
  ) => void;
  existingIssues?: CivicIssue[];
  onSelectExistingIssue?: (issue: CivicIssue) => void;
  onRefreshIssues?: () => void;
  onIssueSynced?: (issue: CivicIssue) => void;
  initialLocation?: { lat: number; lng: number; locationName: string } | null;
}

// Quick Tamil phrases commonly used for civic complaints
const TAMIL_QUICK_PHRASES = [
  { label: "சாலையில் பெரிய பள்ளம்", text: "சாலையில் ஆபத்தான பெரிய பள்ளங்கள் ஏற்பட்டுள்ளன, வாகன ஓட்டிகளுக்கு விபத்து அபாயம் உள்ளது.", icon: "traffic" },
  { label: "குடிநீர் குழாய் கசிவு", text: "குடிநீர் பிரதான குழாய் உடைந்து சாலையில் பெருமளவு குடிநீர் வீணாகிறது.", icon: "water_drop" },
  { label: "தெருவிளக்கு பழுது", text: "தெருவிளக்கு பல நாட்களாக எரியாமல் இரவில் பகுதி இருட்டாக உள்ளது.", icon: "lightbulb" },
  { label: "குப்பை தேக்கம்", text: "குப்பைகள் அள்ளப்படாமல் துர்நாற்றம் வீசுகிறது, சுகாதார சீர்கேடு ஏற்படும் அபாயம் உள்ளது.", icon: "delete" },
  { label: "கழிவுநீர் அடைப்பு", text: "சாக்கடை கால்வாயில் அடைப்பு ஏற்பட்டு கழிவுநீர் சாலையில் வழிந்தோடுகிறது.", icon: "waves" },
];

export const ReportScreen: React.FC<ReportScreenProps> = ({
  onAnalysisComplete,
  existingIssues = [],
  onSelectExistingIssue,
  onRefreshIssues,
  onIssueSynced,
  initialLocation,
}) => {
  const [department, setDepartment] = useState("roads");
  const [complaintType, setComplaintType] = useState("potholes");
  const [title, setTitle] = useState("Hazardous Deep Pothole on Arterial Road");
  const [category, setCategory] = useState("road");
  const [description, setDescription] = useState(
    "Large crater-like pothole causing vehicle damage and traffic bottleneck near junction."
  );
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isReferenceSample, setIsReferenceSample] = useState(false);
  const [selectedSamplePhotoTitle, setSelectedSamplePhotoTitle] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [locationName, setLocationName] = useState("Anna Nagar, Chennai District, Tamil Nadu");
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: 13.0827,
    lng: 80.2707,
  });
  const [isLocating, setIsLocating] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [citizenPhone, setCitizenPhone] = useState("+91 98765 43210");
  const [enableWhatsAppFollowUp, setEnableWhatsAppFollowUp] = useState(true);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [internalIssues, setInternalIssues] = useState<CivicIssue[]>(existingIssues);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);

  // Sync preselected location when navigated from Live Google Map
  useEffect(() => {
    if (initialLocation) {
      setCoords({ lat: initialLocation.lat, lng: initialLocation.lng });
      setLocationName(initialLocation.locationName);
    }
  }, [initialLocation]);

  // Monitor network connection changes
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Sync internal issues with prop or fetch if empty
  useEffect(() => {
    if (existingIssues && existingIssues.length > 0) {
      setInternalIssues(existingIssues);
    } else {
      fetch("/api/issues")
        .then((res) => res.json())
        .then((data) => {
          if (data.success && Array.isArray(data.issues)) {
            setInternalIssues(data.issues);
          }
        })
        .catch((err) => console.warn("Failed to fetch issues for proximity radar:", err));
    }
  }, [existingIssues]);

  // Web Speech API States
  const [isListening, setIsListening] = useState(false);
  const [speechLanguage, setSpeechLanguage] = useState<string>("ta-IN"); // Default Tamil (India)
  const [interimTranscript, setInterimTranscript] = useState<string>("");
  const [isSpeechSupported, setIsSpeechSupported] = useState<boolean>(true);
  const [speechFeedback, setSpeechFeedback] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSpeechSupported(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = speechLanguage;

      recognition.onstart = () => {
        setIsListening(true);
        setSpeechFeedback("🎙️ தமிழில் பேசவும்... உங்கள் குரலை பதிவு செய்கிறோம் (Listening in Tamil...)");
      };

      recognition.onresult = (event: any) => {
        let currentInterim = "";
        let finalChunk = "";

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcriptPiece = event.results[i][0]?.transcript || "";
          if (event.results[i].isFinal) {
            finalChunk += transcriptPiece + " ";
          } else {
            currentInterim += transcriptPiece;
          }
        }

        if (finalChunk.trim()) {
          setDescription((prev) => {
            const trimmed = prev.trim();
            return trimmed ? `${trimmed} ${finalChunk.trim()}` : finalChunk.trim();
          });
        }

        setInterimTranscript(currentInterim);
      };

      recognition.onerror = (event: any) => {
        console.warn("Speech recognition error:", event.error);
        if (event.error === "not-allowed" || event.error === "permission-denied") {
          setSpeechFeedback("⚠️ மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. தயவுசெய்து உலாவியில் மைக்கை அனுமதிக்கவும் (Microphone permission denied).");
        } else if (event.error === "no-speech") {
          setSpeechFeedback("குரல் கேட்கவில்லை. மீண்டும் பேசவும் (No voice detected. Please speak again).");
        } else {
          setSpeechFeedback(`குரல் அறிதல் நிலை: ${event.error}`);
        }
        setIsListening(false);
        setInterimTranscript("");
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript("");
      };

      recognitionRef.current = recognition;
    } catch (e) {
      console.warn("SpeechRecognition init exception:", e);
      setIsSpeechSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, [speechLanguage]);

  // Toggle voice recognition
  const toggleListening = () => {
    if (!isSpeechSupported) {
      alert("Web Speech API is not supported in this browser. Please use Google Chrome or Microsoft Edge.");
      return;
    }

    if (isListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (err) {
          console.error("Error stopping recognition:", err);
        }
      }
      setIsListening(false);
      setSpeechFeedback("குரல் பதிவு முடிந்தது (Voice input stopped).");
    } else {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.lang = speechLanguage;
          recognitionRef.current.start();
          setIsListening(true);
          setSpeechFeedback("🎙️ தமிழில் பேசவும்... (Listening in Tamil...)");
        } catch (err) {
          console.error("Error starting recognition:", err);
          setSpeechFeedback("மைக்ரோஃபோனைத் தொடங்குவதில் பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.");
          setIsListening(false);
        }
      }
    }
  };

  // Change Speech Language
  const handleLanguageChange = (lang: string) => {
    setSpeechLanguage(lang);
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  // Insert Tamil phrase into description
  const handleInsertPhrase = (phraseText: string) => {
    setDescription((prev) => {
      const trimmed = prev.trim();
      return trimmed ? `${trimmed} ${phraseText}` : phraseText;
    });
  };

  // Clear description
  const handleClearDescription = () => {
    setDescription("");
    setInterimTranscript("");
  };

  // Handle Department Change
  const handleDepartmentChange = (newDeptId: string) => {
    setDepartment(newDeptId);
    const deptConfig = getDepartmentConfig(newDeptId);
    const firstType = deptConfig?.complaintTypes[0]?.id || "other";
    setComplaintType(firstType);
    if (deptConfig?.categoryKey) {
      setCategory(deptConfig.categoryKey);
    }

    // If citizen has an active reference placeholder, update to the matching reference photo for the new category
    if (isReferenceSample && imagePreview) {
      const samples = getSamplePhotosForSelection(newDeptId, firstType);
      if (samples.length > 0) {
        setImagePreview(samples[0].imageUrl);
        setIsReferenceSample(true);
        setSelectedSamplePhotoTitle(samples[0].title);
      }
    }
  };

  // Handle Complaint Category Change
  const handleComplaintTypeChange = (newTypeId: string) => {
    setComplaintType(newTypeId);

    // If citizen has an active reference placeholder, update to the matching reference photo for the new category
    if (isReferenceSample && imagePreview) {
      const samples = getSamplePhotosForSelection(department, newTypeId);
      if (samples.length > 0) {
        setImagePreview(samples[0].imageUrl);
        setIsReferenceSample(true);
        setSelectedSamplePhotoTitle(samples[0].title);
      }
    }
  };

  // Handle Select Sample Proof Photo
  const handleSelectSamplePhoto = (sample: SampleProofPhoto) => {
    setImagePreview(sample.imageUrl);
    setIsReferenceSample(true);
    setSelectedSamplePhotoTitle(sample.title);
  };

  // Handle Upload Real Citizen Photo
  const handleUploadCustomPhoto = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
      setIsReferenceSample(false);
      setSelectedSamplePhotoTitle(`Uploaded: ${file.name}`);
    };
    reader.readAsDataURL(file);
  };

  // Handle Clear Attached Photo
  const handleClearPhoto = () => {
    setImagePreview(null);
    setIsReferenceSample(false);
    setSelectedSamplePhotoTitle(null);
  };

  // Handle Standard File Input
  const handleStandardFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert("File size exceeds 10MB limit.");
        return;
      }
      handleUploadCustomPhoto(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      if (file.size > 10 * 1024 * 1024) {
        alert("File size exceeds 10MB limit.");
        return;
      }
      handleUploadCustomPhoto(file);
    }
  };

  // Handle High-Accuracy Geolocation + Google Maps Reverse Geocoding
  const handleGetLocation = () => {
    setIsLocating(true);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          setCoords({
            lat: latitude,
            lng: longitude,
          });
          const fallbackLabel = `GPS: ${latitude.toFixed(5)}°N, ${longitude.toFixed(5)}°E (±${Math.round(accuracy || 15)}m)`;
          setLocationName(fallbackLabel);
          try {
            const geocoded = await reverseGeocodeCoords(latitude, longitude);
            if (geocoded?.formattedAddress) {
              setLocationName(geocoded.formattedAddress);
            }
          } catch {
            // Keep accurate GPS coordinates fallback
          } finally {
            setIsLocating(false);
          }
        },
        () => {
          // Fallback to Chennai center if GPS denied
          setCoords({ lat: 13.0827, lng: 80.2707 });
          setLocationName("Anna Nagar, Chennai District, Tamil Nadu");
          setIsLocating(false);
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
      );
    } else {
      setIsLocating(false);
    }
  };

  // Direct save to offline queue
  const handleDirectOfflineQueue = () => {
    if (!title.trim()) {
      setErrorMsg("Please enter a title for the civic issue.");
      return;
    }
    setErrorMsg(null);

    const formData = {
      title,
      category,
      description,
      imageBase64: imagePreview || undefined,
      locationName,
      lat: coords.lat,
      lng: coords.lng,
      citizenPhone,
      enableWhatsAppFollowUp,
    };

    const syntheticAnalysis = generateOfflineAnalysis(title, category, description);
    const queuedReport = saveReportToQueue(formData, syntheticAnalysis, "Citizen Reporter (Offline)");

    setOfflineNotice(
      `📦 புகார் இணைப்பிலா வரிசையில் சேமிக்கப்பட்டது (Saved to Offline Storage Queue)! தற்காலிக எண்: #${queuedReport.offlineTicketId}. இணைய இணைப்பு வந்ததும் தானாக அரசு சேவையகத்தில் பதிவேற்றப்படும்.`
    );

    onAnalysisComplete(syntheticAnalysis, formData, true);
  };

  // Handle Form Submit & AI Analysis
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg("Please enter a title for the civic issue.");
      return;
    }
    setErrorMsg(null);
    setIsAnalyzing(true);

    const formData = {
      title,
      category,
      description,
      imageBase64: imagePreview || undefined,
      locationName,
      lat: coords.lat,
      lng: coords.lng,
      citizenPhone,
      enableWhatsAppFollowUp,
    };

    // If browser is offline, directly synthesize and queue in localStorage
    if (!navigator.onLine) {
      setIsAnalyzing(false);
      const offlineAnalysis = generateOfflineAnalysis(title, category, description);
      const queuedItem = saveReportToQueue(formData, offlineAnalysis, "Citizen Reporter (Offline Mode)");
      setOfflineNotice(
        `📦 சாதனம் ஆஃப்லைனில் உள்ளது. புகார் எண் #${queuedItem.offlineTicketId} சேமிக்கப்பட்டது. இணையம் வந்ததும் தானாக ஒத்திசைக்கப்படும்.`
      );
      onAnalysisComplete(offlineAnalysis, formData, true);
      return;
    }

    try {
      const response = await fetch("/api/analyze-issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          description,
          imageBase64: imagePreview,
          location: locationName,
        }),
      });

      const data = await response.json();

      if (data.success && data.analysis) {
        onAnalysisComplete(data.analysis, formData, false);
      } else {
        throw new Error("Failed to parse analysis");
      }
    } catch (err) {
      console.warn("AI Analysis error - falling back to offline queue:", err);
      // Fallback analysis if offline
      const fallbackAnalysis = generateOfflineAnalysis(title, category, description);
      const queuedReport = saveReportToQueue(formData, fallbackAnalysis, "Citizen Reporter (Network Outage Queue)");

      setOfflineNotice(
        `⚠️ சேவையக இணைப்பு கிடைக்கவில்லை. புகார் இணைப்பிலா வரிசையில் சேமிக்கப்பட்டது (Saved to Offline Queue #${queuedReport.offlineTicketId}).`
      );

      onAnalysisComplete(fallbackAnalysis, formData, true);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const currentDeptConfig = getDepartmentConfig(department);
  const currentComplaintConfig = currentDeptConfig?.complaintTypes.find(
    (c) => c.id === complaintType
  );
  const filteredSamplePhotos = getSamplePhotosForSelection(department, complaintType);

  return (
    <main className="flex-grow p-4 md:max-w-2xl mx-auto w-full pb-28 md:pb-12 relative z-10">
      {/* Offline Queue & Auto Sync Bar Widget */}
      <OfflineQueueManager
        onIssueSynced={onIssueSynced}
        onRefreshAllIssues={onRefreshIssues}
      />

      <div className="mb-6 text-left">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/30 backdrop-blur-md">
            <span className="material-symbols-outlined text-[16px]">mic</span>
            <span className="font-bold text-[11px] uppercase tracking-wider">
              தமிழ் குரல் வழி புகார் பதிவு (Tamil Voice Dictation Enabled)
            </span>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
              isOnline
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                : "bg-red-500/15 text-red-400 border-red-500/40 animate-pulse"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-current"></span>
            <span>{isOnline ? "Online Sync Active" : "Offline Storage Queue Mode"}</span>
          </div>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-white uppercase tracking-wider mb-1">
          Report Civic Issue / புகார் பதிவு
        </h1>
        <p className="text-xs sm:text-sm text-white/60">
          Describe the civic issue using typing or voice dictation in Tamil for AI analysis. Offline reports are safely stored and synced automatically when connected.
        </p>
      </div>

      {offlineNotice && (
        <div className="mb-4 p-3.5 rounded-xl bg-orange-500/15 text-orange-300 text-xs font-bold border border-orange-500/30 flex items-start gap-2.5 text-left">
          <span className="material-symbols-outlined text-lg text-orange-400 mt-0.5">offline_bolt</span>
          <div className="flex-1">
            <p>{offlineNotice}</p>
          </div>
          <button
            type="button"
            onClick={() => setOfflineNotice(null)}
            className="text-white/40 hover:text-white text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 p-3.5 rounded-xl bg-red-500/10 text-red-400 text-xs font-bold uppercase tracking-wider border border-red-500/30 flex items-center gap-2">
          <span className="material-symbols-outlined text-lg">error</span>
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Basic Info Glass Panel */}
        <div className="glass-card rounded-2xl p-5 space-y-4 border border-white/10">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-orange-400 mb-2" htmlFor="title">
              Title / புகாரின் தலைப்பு
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Brief description of the issue (e.g. Broken Street Light)"
              className="w-full glass-input rounded-xl px-4 py-3 text-sm focus:outline-none transition-all placeholder:text-white/30"
              required
            />
          </div>

          {/* Department & Complaint Type Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-orange-400 mb-2" htmlFor="department">
                Department / அரசுத் துறை
              </label>
              <select
                id="department"
                value={department}
                onChange={(e) => handleDepartmentChange(e.target.value)}
                className="w-full glass-input rounded-xl px-4 py-3 text-sm focus:outline-none transition-all appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23f97316%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-no-repeat bg-[position:right_1rem_center] bg-[length:0.75rem_auto]"
              >
                {MAJOR_DEPARTMENTS_CONFIG.map((dept) => (
                  <option key={dept.id} value={dept.id} className="bg-[#050505] text-white">
                    {dept.name} ({dept.nameTa})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-orange-400 mb-2" htmlFor="complaintType">
                Complaint Category / புகாரின் வகை
              </label>
              <select
                id="complaintType"
                value={complaintType}
                onChange={(e) => handleComplaintTypeChange(e.target.value)}
                className="w-full glass-input rounded-xl px-4 py-3 text-sm focus:outline-none transition-all appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23f97316%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-no-repeat bg-[position:right_1rem_center] bg-[length:0.75rem_auto]"
              >
                {getComplaintTypesForDepartment(department).map((type) => (
                  <option key={type.id} value={type.id} className="bg-[#050505] text-white">
                    {type.name} ({type.nameTa})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Description Section with Tamil Web Speech API Integration */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-orange-400" htmlFor="description">
                Description / விபரம் (Voice Dictation Supported)
              </label>

              {/* Language Switcher & Controls */}
              <div className="flex items-center gap-1.5">
                <div className="inline-flex rounded-lg bg-black/40 p-0.5 border border-white/10 text-[10px]">
                  <button
                    type="button"
                    onClick={() => handleLanguageChange("ta-IN")}
                    className={`px-2 py-1 rounded-md font-bold transition-all cursor-pointer ${
                      speechLanguage === "ta-IN"
                        ? "bg-orange-500 text-black shadow-sm"
                        : "text-white/60 hover:text-white"
                    }`}
                    title="Tamil (India)"
                  >
                    🇮🇳 தமிழ் (Tamil)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLanguageChange("en-IN")}
                    className={`px-2 py-1 rounded-md font-bold transition-all cursor-pointer ${
                      speechLanguage === "en-IN"
                        ? "bg-orange-500 text-black shadow-sm"
                        : "text-white/60 hover:text-white"
                    }`}
                    title="English (India)"
                  >
                    English
                  </button>
                </div>
              </div>
            </div>

            {/* Voice Dictation Primary Banner & Web Speech Action */}
            <div className="rounded-xl bg-gradient-to-r from-orange-500/15 via-amber-500/10 to-transparent p-3 border border-orange-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    isListening
                      ? "bg-red-500 text-white animate-pulse ring-4 ring-red-500/30"
                      : "bg-orange-500/20 text-orange-400 border border-orange-500/40"
                  }`}
                >
                  <span className="material-symbols-outlined text-xl">
                    {isListening ? "mic" : "mic_none"}
                  </span>
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-white flex items-center gap-1.5">
                    {isListening ? (
                      <span className="flex items-center gap-1 text-red-400">
                        <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
                        தமிழில் பேசவும்... (Listening in Tamil)
                      </span>
                    ) : (
                      <span>குரல் மூலம் தமிழில் கூறவும் (Speak in Tamil)</span>
                    )}
                  </h4>
                  <p className="text-[11px] text-white/60">
                    {isListening
                      ? "தங்கள் குரல் தமிழில் நேரடியாக உரையாக மாற்றப்படுகிறது."
                      : "தட்டச்சு செய்யாமல் தமிழில் பேசி புகாரை பதிவு செய்யலாம்."}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleListening}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    isListening
                      ? "bg-red-500 hover:bg-red-600 text-white shadow-[0_0_16px_rgba(239,68,68,0.5)] animate-pulse"
                      : "bg-orange-500 hover:bg-orange-400 text-black shadow-[0_0_12px_rgba(249,115,22,0.3)] hover:scale-105"
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {isListening ? "stop_circle" : "mic"}
                  </span>
                  {isListening ? "நிறுத்து (Stop)" : "பேசத் தொடங்கு (Start Voice)"}
                </button>
              </div>
            </div>

            {/* Listening Waveform Animation */}
            {isListening && (
              <div className="p-3 rounded-xl bg-black/60 border border-red-500/40 flex flex-col gap-2 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-red-400 text-xs font-bold">
                    <span className="material-symbols-outlined text-sm animate-spin">graphic_eq</span>
                    <span>குரல் பதிவு செயலில் உள்ளது... (Tamil Speech Recognition Active)</span>
                  </div>
                  {/* Waveform visualizer simulation */}
                  <div className="flex items-center gap-1 h-4">
                    <span className="w-1 bg-red-400 rounded-full animate-[bounce_0.6s_infinite_100ms] h-3"></span>
                    <span className="w-1 bg-orange-400 rounded-full animate-[bounce_0.6s_infinite_200ms] h-4"></span>
                    <span className="w-1 bg-amber-400 rounded-full animate-[bounce_0.6s_infinite_300ms] h-2"></span>
                    <span className="w-1 bg-red-400 rounded-full animate-[bounce_0.6s_infinite_150ms] h-4"></span>
                    <span className="w-1 bg-orange-400 rounded-full animate-[bounce_0.6s_infinite_250ms] h-3"></span>
                  </div>
                </div>

                {interimTranscript && (
                  <div className="p-2 rounded-lg bg-white/5 border border-white/10 text-xs text-orange-300 italic">
                    <span className="text-white/50 text-[10px] font-mono not-italic block mb-0.5">
                      நேரலை குரல் பதிவு (Interim Transcript):
                    </span>
                    "{interimTranscript}"
                  </div>
                )}
              </div>
            )}

            {speechFeedback && !isListening && (
              <div className="text-[11px] text-orange-300/80 bg-orange-500/5 px-3 py-1.5 rounded-lg border border-orange-500/20 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm text-orange-400">info</span>
                  {speechFeedback}
                </span>
                <button
                  type="button"
                  onClick={() => setSpeechFeedback(null)}
                  className="text-white/40 hover:text-white text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Quick Tamil phrases suggestion chips */}
            <div className="pt-1">
              <span className="text-[10px] uppercase font-bold text-white/50 block mb-1.5">
                விரைவு தமிழ் சொற்றொடர்கள் (Quick Tamil Suggestions - Click to Add):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {TAMIL_QUICK_PHRASES.map((phrase, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleInsertPhrase(phrase.text)}
                    className="text-[11px] bg-white/5 hover:bg-orange-500/20 text-white/80 hover:text-orange-300 border border-white/10 hover:border-orange-500/40 px-2.5 py-1 rounded-full transition-all flex items-center gap-1 cursor-pointer"
                    title={`Insert: ${phrase.text}`}
                  >
                    <span className="material-symbols-outlined text-[13px] text-orange-400">
                      {phrase.icon}
                    </span>
                    {phrase.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Textarea */}
            <div className="relative">
              <textarea
                id="description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="தமிழில் பேசவும் அல்லது எழுதவும்... (Speak in Tamil or type details here for AI vision and severity analysis...)"
                className="w-full glass-input rounded-xl px-4 py-3 text-sm focus:outline-none transition-all resize-none placeholder:text-white/30"
              ></textarea>

              {description && (
                <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleClearDescription}
                    className="text-[10px] font-bold uppercase tracking-wider bg-black/60 hover:bg-red-500/20 text-white/60 hover:text-red-300 px-2 py-1 rounded-md border border-white/10 transition-colors cursor-pointer"
                    title="Clear text"
                  >
                    அழி (Clear)
                  </button>
                </div>
              )}
            </div>

            {!isSpeechSupported && (
              <p className="text-[11px] text-amber-400/80 bg-amber-500/10 p-2 rounded-lg border border-amber-500/20">
                Note: Web Speech API is best supported in Google Chrome, Microsoft Edge, or Android browsers.
              </p>
            )}
          </div>
        </div>

        {/* Upload Proof Section */}
        <section
          id="upload-proof-section"
          className="glass-card rounded-2xl p-5 border border-white/10 space-y-5"
          aria-labelledby="upload-proof-heading"
        >
          {/* Header & Status */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <h2
                id="upload-proof-heading"
                className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-lg">photo_camera</span>
                Upload Proof / சான்று புகைப்படம்
              </h2>
              <p className="text-[11px] text-white/60 mt-0.5">
                Select a sample reference photo filtered by your category as a placeholder, or upload your own real photo using the standard file input.
              </p>
            </div>

            {/* Proof Status Badge */}
            {imagePreview ? (
              isReferenceSample ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/40 text-[10px] font-black uppercase tracking-wider">
                  <span className="material-symbols-outlined text-[13px] text-amber-400">bookmark</span>
                  Reference Placeholder Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 text-[10px] font-black uppercase tracking-wider">
                  <span className="material-symbols-outlined text-[13px] text-emerald-400">verified</span>
                  Citizen Real Photo Active
                </span>
              )
            ) : (
              <span className="text-[10px] font-bold text-white/40 uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/5 border border-white/10">
                No Photo Attached
              </span>
            )}
          </div>

          {/* When No Photo is Attached Yet */}
          {!imagePreview && (
            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between gap-3 text-left">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400 shrink-0">
                  <span className="material-symbols-outlined text-base">photo_library</span>
                </div>
                <div>
                  <p className="text-xs font-bold text-white">
                    No Photo Attached (புகைப்படம் இணைக்கப்படவில்லை)
                  </p>
                  <p className="text-[11px] text-white/50">
                    Select any sample image below as a <strong>Reference Placeholder</strong>, or upload your own real photo using the standard file input.
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-extrabold uppercase px-2 py-1 rounded bg-white/5 text-white/40 border border-white/10 shrink-0">
                Optional Proof
              </span>
            </div>
          )}

          {/* Active Attached Proof Preview Card */}
          {imagePreview && (
            <div
              id="active-proof-preview"
              className="relative rounded-2xl overflow-hidden border border-white/20 bg-black/60 p-3 space-y-2.5 animate-fadeIn"
            >
              <div className="relative rounded-xl overflow-hidden h-52 sm:h-64 bg-black/80 flex items-center justify-center">
                <img
                  src={imagePreview}
                  alt={selectedSamplePhotoTitle || "Attached Proof"}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />

                {/* Prominent Reference / User Photo Badge */}
                <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                  {isReferenceSample ? (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/90 text-amber-300 border border-amber-500/50 text-[11px] font-black tracking-wide backdrop-blur-md shadow-lg">
                      <span className="material-symbols-outlined text-sm text-amber-400">bookmark</span>
                      <span>📌 Reference (மாதிரி குறிப்பு)</span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/95 text-emerald-300 border border-emerald-500/60 text-[11px] font-black tracking-wide backdrop-blur-md shadow-lg">
                      <span className="material-symbols-outlined text-sm text-emerald-400">verified</span>
                      <span>✅ User Uploaded Photo (நேரடி ஆதாரம்)</span>
                    </div>
                  )}
                </div>

                {/* Remove / Clear Button */}
                <button
                  type="button"
                  id="btn-clear-proof"
                  onClick={handleClearPhoto}
                  className="absolute top-3 right-3 bg-black/80 hover:bg-red-500 text-white p-2 rounded-full backdrop-blur-md border border-white/20 transition-all cursor-pointer shadow-lg hover:scale-110 flex items-center justify-center"
                  title="Remove attached photo"
                  aria-label="Remove attached photo"
                >
                  <span className="material-symbols-outlined text-base">close</span>
                </button>

                {/* Bottom Caption Overlay */}
                <div className="absolute bottom-3 left-3 right-3 bg-black/85 backdrop-blur-md rounded-xl p-2.5 border border-white/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="material-symbols-outlined text-orange-400 text-base shrink-0">
                      {isReferenceSample ? "collections_bookmark" : "image"}
                    </span>
                    <p className="text-[11px] text-white/90 truncate font-semibold">
                      {selectedSamplePhotoTitle || "Photo attached for Gemini Vision & Priority Analysis"}
                    </p>
                  </div>
                  <span className="text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded bg-orange-500/20 text-orange-400 border border-orange-500/30 shrink-0">
                    Ready for AI
                  </span>
                </div>
              </div>

              {/* Informative Reference Disclaimer */}
              {isReferenceSample && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200/90 flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-base text-amber-400 shrink-0 mt-0.5">
                    info
                  </span>
                  <div className="space-y-0.5 text-left">
                    <p className="font-bold text-amber-300">
                      Reference Placeholder Notice (மாதிரி குறிப்பு அறிவிப்பு):
                    </p>
                    <p className="text-white/70 text-[10px] leading-relaxed">
                      This sample image is labeled as <strong>Reference</strong> and serves as a placeholder to guide AI severity scoring and civic department dispatch. You can keep this reference placeholder or upload your own real photo using the standard file input below.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Grid of Sample Reference Images Filtered by Department & Category */}
          <div className="space-y-3" id="sample-reference-grid-container">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-400 text-base">
                  auto_awesome
                </span>
                <span className="text-xs font-black uppercase tracking-wider text-white">
                  Sample Reference Images ({filteredSamplePhotos.length})
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-white/50 uppercase font-semibold">
                  Filtered by:
                </span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-orange-500/20 text-orange-300 border border-orange-500/30">
                  {currentDeptConfig?.name || "Department"} → {currentComplaintConfig?.name || "Category"}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-white/60">
              Filtered based on your selected department (<strong>{currentDeptConfig?.name}</strong>) and complaint category (<strong>{currentComplaintConfig?.name}</strong>). Click any reference card to select it as your placeholder:
            </p>

            {/* The Reference Images Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" id="reference-images-grid">
              {filteredSamplePhotos.map((sample) => {
                const isSelected = isReferenceSample && imagePreview === sample.imageUrl;
                return (
                  <div
                    key={sample.id}
                    id={`ref-card-${sample.id}`}
                    onClick={() => handleSelectSamplePhoto(sample)}
                    className={`group relative rounded-2xl overflow-hidden border p-3 flex flex-col justify-between transition-all cursor-pointer ${
                      isSelected
                        ? "bg-amber-500/10 border-amber-500 ring-2 ring-amber-500/40 shadow-[0_0_24px_rgba(245,158,11,0.25)]"
                        : "bg-black/40 border-white/10 hover:border-amber-500/50 hover:bg-white/5"
                    }`}
                  >
                    {/* Thumbnail Container */}
                    <div className="relative rounded-xl overflow-hidden h-36 bg-black/70 mb-2.5">
                      <img
                        src={sample.imageUrl}
                        alt={sample.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                      />

                      {/* Prominent 'Reference' Label Badge */}
                      <div className="absolute top-2 left-2">
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider bg-amber-500 text-black px-2 py-0.5 rounded-md shadow-md border border-amber-400">
                          <span className="material-symbols-outlined text-[11px] font-black">bookmark</span>
                          Reference
                        </span>
                      </div>

                      {/* Department / Category Mini Tag */}
                      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
                        <span className="text-[9px] font-bold uppercase tracking-wider bg-black/85 text-white/90 px-2 py-0.5 rounded backdrop-blur-md border border-white/15">
                          {sample.badgeLabel}
                        </span>
                        {isSelected && (
                          <span className="bg-amber-500 text-black text-[9px] font-black uppercase px-1.5 py-0.5 rounded flex items-center gap-0.5 shadow-md">
                            <span className="material-symbols-outlined text-[11px]">check</span>
                            Active
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-white group-hover:text-amber-300 transition-colors line-clamp-1">
                        {sample.title}
                      </h4>
                      <p className="text-[10px] text-amber-400/90 font-medium line-clamp-1">
                        {sample.titleTa}
                      </p>
                      <p className="text-[11px] text-white/50 line-clamp-2 leading-relaxed">
                        {sample.description}
                      </p>
                    </div>

                    {/* Action Button */}
                    <div className="mt-3 pt-2.5 border-t border-white/10">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectSamplePhoto(sample);
                        }}
                        className={`w-full text-[10px] font-black uppercase tracking-wider py-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          isSelected
                            ? "bg-amber-500 text-black shadow-md shadow-amber-500/20"
                            : "bg-white/10 hover:bg-amber-500 hover:text-black text-white"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[14px]">
                          {isSelected ? "check_circle" : "add_photo_alternate"}
                        </span>
                        <span>{isSelected ? "Selected as Placeholder" : "Select as Placeholder"}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Standard File Input Section for Citizen Uploads */}
          <div className="pt-2 border-t border-white/10 space-y-3" id="standard-file-upload-section">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-orange-400 text-base">cloud_upload</span>
                Or Upload Your Own Photo (Standard File Input)
              </span>
              <span className="text-[10px] text-white/40">நேரடி புகைப்படம் பதிவேற்றம்</span>
            </div>

            {/* Standard HTML File Input */}
            <div className="space-y-2">
              <label htmlFor="standard-file-input" className="block text-[11px] font-semibold text-white/70">
                Choose image file from your device:
              </label>
              <input
                id="standard-file-input"
                name="proofImageFile"
                type="file"
                accept="image/*"
                onChange={handleStandardFileInputChange}
                className="block w-full text-xs text-white/70 file:mr-3 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-extrabold file:uppercase file:tracking-wider file:bg-orange-500 file:text-black hover:file:bg-orange-400 file:cursor-pointer file:transition-all cursor-pointer bg-black/40 p-2.5 rounded-xl border border-white/15 focus:outline-none focus:border-orange-500"
              />
            </div>

            {/* Drag & Drop Visual Box */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => {
                const el = document.getElementById("standard-file-input") as HTMLInputElement | null;
                if (el) el.click();
              }}
              className={`border-2 border-dashed rounded-2xl p-4 sm:p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                isDragging
                  ? "border-orange-500 bg-orange-500/10 scale-[0.99]"
                  : "border-white/20 bg-black/20 hover:border-orange-500/40 hover:bg-white/5"
              } group`}
            >
              <div className="w-10 h-10 rounded-full bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400 mb-2 group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-xl">upload_file</span>
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-white">
                Drag & Drop or Click to Browse Files
              </span>
              <span className="text-[10px] text-white/50 mt-0.5">
                Supports JPG, PNG, WEBP (Up to 10MB). Uploading marks your proof as citizen ground truth.
              </span>
            </div>
          </div>
        </section>


        {/* Location Glass Panel with Interactive Google Maps Exact Pin Picker */}
        <div className="glass-card rounded-2xl p-4 sm:p-5 border border-white/10 space-y-3">
          <div className="flex flex-wrap justify-between items-center gap-2 mb-1">
            <label className="block text-xs font-bold uppercase tracking-wider text-orange-400">
              Complaint Location (Google Maps Exact Pin)
            </label>
            <button
              type="button"
              onClick={handleGetLocation}
              disabled={isLocating}
              className="flex items-center gap-1.5 text-orange-400 text-[10px] font-bold uppercase tracking-wider bg-orange-500/10 px-3 py-1.5 rounded-full border border-orange-500/30 hover:bg-orange-500/20 transition-all cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]">
                {isLocating ? "sync" : "my_location"}
              </span>
              {isLocating ? "Locating..." : "Use GPS Location"}
            </button>
          </div>

          <p className="text-xs text-white/90 font-semibold flex items-start gap-1.5 bg-black/40 p-2.5 rounded-xl border border-white/10 break-words">
            <span className="material-symbols-outlined text-sm text-orange-400 shrink-0 mt-0.5">location_on</span>
            <span>
              Marked Location: <span className="text-orange-300 font-extrabold">{locationName}</span>
            </span>
          </p>

          <TamilNaduMapPicker
            selectedLat={coords.lat}
            selectedLng={coords.lng}
            onLocationSelect={(lat, lng, loc) => {
              setCoords({ lat, lng });
              setLocationName(loc);
            }}
          />
        </div>

        {/* Existing Issues Proximity Radar & Duplicate Prevention Preview */}
        <ExistingIssuesPreview
          issues={internalIssues}
          selectedLat={coords.lat}
          selectedLng={coords.lng}
          selectedCategory={category}
          currentTitle={title}
          onSelectIssue={(issue) => {
            if (onSelectExistingIssue) {
              onSelectExistingIssue(issue);
            }
          }}
          onIssueSupported={(updatedIssue) => {
            setInternalIssues((prev) =>
              prev.map((i) => (i.id === updatedIssue.id ? updatedIssue : i))
            );
            if (onRefreshIssues) {
              onRefreshIssues();
            }
          }}
        />

        {/* 24/7 WhatsApp AI Grievance Assistant Integration Card */}
        <div className="glass-card rounded-2xl p-5 border border-emerald-500/30 bg-emerald-950/20 space-y-3.5 relative overflow-hidden" id="whatsapp-ai-assistant-card">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none"></div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#075E54] flex items-center justify-center text-white shadow-md">
                <span className="material-symbols-outlined text-lg">chat</span>
              </div>
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-emerald-400">
                  24/7 WhatsApp AI Grievance Assistant (வாட்ஸ்அப் AI உதவி)
                </h4>
                <p className="text-[11px] text-white/60">
                  புகார் அனுப்பியவுடன் வாட்ஸ்அப் மூலம் உடனடியாக தொடர்பு கொள்ளும்
                </p>
              </div>
            </div>
            <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              24/7 Active
            </span>
          </div>

          <div className="space-y-2">
            <label htmlFor="citizen-whatsapp-number" className="block text-[11px] font-semibold text-white/80">
              Citizen WhatsApp Mobile Number (வாட்ஸ்அப் எண்):
            </label>
            <div className="flex items-center gap-2">
              <div className="bg-black/50 border border-white/20 rounded-xl px-3 py-2 text-xs font-bold text-emerald-400 flex items-center gap-1">
                <span>🇮🇳 +91</span>
              </div>
              <input
                id="citizen-whatsapp-number"
                type="tel"
                value={citizenPhone}
                onChange={(e) => setCitizenPhone(e.target.value)}
                placeholder="98765 43210"
                className="flex-1 bg-black/40 border border-white/20 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-white/40 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="flex items-start gap-2.5 bg-black/40 p-2.5 rounded-xl border border-white/10">
            <input
              type="checkbox"
              id="enable-whatsapp-ai"
              checked={enableWhatsAppFollowUp}
              onChange={(e) => setEnableWhatsAppFollowUp(e.target.checked)}
              className="mt-0.5 accent-emerald-500 rounded cursor-pointer"
            />
            <label htmlFor="enable-whatsapp-ai" className="text-[11px] text-white/80 cursor-pointer leading-tight">
              <strong className="text-emerald-300 font-bold">24/7 வாட்ஸ்அப் AI உடனடி தொடர்பு:</strong> புகார் புகைப்படம் அனுப்பியவுடன், namma AI Agent வாட்ஸ்அப் மூலம் உங்களை தொடர்பு கொண்டு பாதிப்பின் அளவு, தனிநபர் பாதிப்பா அல்லது சுற்றியுள்ள அனைவரும் பாதிக்கப்பட்டுள்ளனரா என்பதை உடனுக்குடன் பதிவு செய்து முன்னுரிமையை நிர்ணயிக்கும்.
            </label>
          </div>
        </div>

        {/* Submit Buttons: Primary Action + Direct Offline Storage Action */}
        <div className="space-y-2.5 mt-6">
          <button
            type="submit"
            disabled={isAnalyzing}
            className="w-full bg-orange-500 text-black font-extrabold text-xs sm:text-sm uppercase tracking-[0.15em] rounded-xl py-4 flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(249,115,22,0.4)] hover:bg-orange-400 transition-all cursor-pointer disabled:opacity-50"
          >
            <span className={`material-symbols-outlined ${isAnalyzing ? "animate-spin" : ""}`}>
              {isAnalyzing ? "sync" : isOnline ? "smart_toy" : "offline_bolt"}
            </span>
            {isAnalyzing
              ? "Analyzing with Civic Action AI..."
              : isOnline
              ? "Analyze with Civic Action AI"
              : "Save to Offline Queue (இணைப்பிலா முறையில் சேமி)"}
          </button>

          <button
            type="button"
            onClick={handleDirectOfflineQueue}
            className="w-full bg-white/5 hover:bg-white/10 text-white font-bold text-xs uppercase tracking-[0.15em] rounded-xl py-3 border border-white/15 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px] text-amber-400">save</span>
            Save to Local Storage Queue (நேரடி ஆஃப்லைன் சேமிப்பு)
          </button>
        </div>
      </form>
    </main>
  );
};

