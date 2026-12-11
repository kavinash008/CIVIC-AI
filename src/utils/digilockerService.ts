/**
 * DigiLocker OAuth & UIDAI Aadhaar Verification Service Mock
 * 
 * Provides mock OAuth 2.0 PKCE flow, DigiLocker consent management,
 * Aadhaar e-KYC verification, and Tamil Nadu citizen demographic presets.
 */

import { UserProfile } from "../types";

export interface DigiLockerConsentScope {
  id: string;
  name: string;
  nameTamil: string;
  required: boolean;
  description: string;
}

export interface DigiLockerPresetCitizen {
  id: string;
  name: string;
  nameTamil: string;
  gender: string;
  email: string;
  mobile: string;
  aadhaarMasked: string;
  dob: string;
  district: string;
  districtTamil: string;
  address: string;
  pincode: string;
  avatarUrl: string;
  digilockerDocId: string;
  issuer: string;
}

export const DIGILOCKER_CONSENT_SCOPES: DigiLockerConsentScope[] = [
  {
    id: "uidai_aadhaar",
    name: "Aadhaar Card (UIDAI)",
    nameTamil: "ஆதார் அட்டை (UIDAI e-KYC)",
    required: true,
    description: "Verify citizen identity & ward address for genuine civic complaints.",
  },
  {
    id: "profile",
    name: "DigiLocker Profile",
    nameTamil: "டிஜிலாக்கர் சுயவிவரம்",
    required: true,
    description: "Full Name, Mobile Number, and Digital Signature.",
  },
  {
    id: "tn_residence",
    name: "Tamil Nadu Civic Verification",
    nameTamil: "தமிழ்நாடு நகர்ப்புற இருப்பிட சரிபார்ப்பு",
    required: false,
    description: "Jurisdiction & ward mapping for fast department dispatch.",
  },
];

export const DIGILOCKER_CITIZEN_PRESETS: DigiLockerPresetCitizen[] = [
  {
    id: "anitha",
    name: "S. Anitha",
    nameTamil: "எஸ். அனிதா",
    gender: "Female",
    email: "anitha.digilocker@tn.gov.in",
    mobile: "+91 94440 88990",
    aadhaarMasked: "XXXX-XXXX-4892",
    dob: "14/08/1992",
    district: "Chennai Corporation",
    districtTamil: "பெருநகர சென்னை மாநகராட்சி (மண்டலம் 8 - அண்ணா நகர்)",
    address: "Plot 42, 5th Main Road, Anna Nagar, Ward 102, Chennai",
    pincode: "600040",
    avatarUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80",
    digilockerDocId: "in.gov.uidai:aadhaar:4892",
    issuer: "Unique Identification Authority of India (UIDAI)",
  },
  {
    id: "karthik",
    name: "M. Karthikeyan",
    nameTamil: "மு. கார்த்திகேயன்",
    gender: "Male",
    email: "karthik.digilocker@tn.gov.in",
    mobile: "+91 98401 22334",
    aadhaarMasked: "XXXX-XXXX-3158",
    dob: "02/11/1988",
    district: "Madurai Corporation",
    districtTamil: "மதுரை மாநகராட்சி (மண்டலம் 3 - மேற்கு மாசி வீதி)",
    address: "18, West Masi Street, Madurai",
    pincode: "625001",
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
    digilockerDocId: "in.gov.uidai:aadhaar:3158",
    issuer: "Unique Identification Authority of India (UIDAI)",
  },
  {
    id: "lakshmi",
    name: "R. Lakshmi Priya",
    nameTamil: "ஆர். லட்சுமி பிரியா",
    gender: "Female",
    email: "lakshmi.digilocker@tn.gov.in",
    mobile: "+91 97890 55667",
    aadhaarMasked: "XXXX-XXXX-9021",
    dob: "25/03/1995",
    district: "Coimbatore Corporation",
    districtTamil: "கோயம்புத்தூர் மாநகராட்சி (மத்திய மண்டலம் - காந்திபுரம்)",
    address: "74, Gandhipuram 4th Street, Coimbatore",
    pincode: "641012",
    avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
    digilockerDocId: "in.gov.uidai:aadhaar:9021",
    issuer: "Unique Identification Authority of India (UIDAI)",
  },
];

export interface DigiLockerHelpTopic {
  id: string;
  questionTamil: string;
  answerTamil: string;
  icon: string;
  stepNumber?: number;
}

export const DIGILOCKER_HELP_GUIDE_TAMIL: DigiLockerHelpTopic[] = [
  {
    id: "what_is_it",
    stepNumber: 1,
    icon: "verified_user",
    questionTamil: "டிஜிலாக்கர் (DigiLocker) என்றால் என்ன?",
    answerTamil:
      "டிஜிலாக்கர் என்பது மத்திய மின்னணு மற்றும் தகவல் தொழில்நுட்ப அமைச்சகத்தின் (MeitY) பாதுகாப்பான டிஜிட்டல் ஆவண பெட்டகமாகும். இதில் ஆதார் அட்டை, ஓட்டுநர் உரிமம் மற்றும் முக்கிய சான்றிதழ்கள் அதிகாரப்பூர்வமாக டிஜிட்டல் வடிவில் சேமிக்கப்படுகின்றன.",
  },
  {
    id: "why_aadhaar",
    stepNumber: 2,
    icon: "badge",
    questionTamil: "பொதுமக்கள் புகார் போர்ட்டலில் டிஜிலாக்கர் ஆதார் எதற்கு பயன்படுகிறது?",
    answerTamil:
      "போலி அல்லது தேவையற்ற புகார்களைத் தடுத்து, உண்மையான குடிமக்களின் குறைகளுக்கு துறை அதிகாரிகள் உடனே முன்னுரிமை கொடுத்து விரைந்து தீர்க்க இது உதவுகிறது. ஆதார் சரிபார்க்கப்பட்ட புகார்களுக்கு அரசு போர்ட்டலில் 'Priority High' அந்தஸ்து வழங்கப்படுகிறது.",
  },
  {
    id: "how_to_login",
    stepNumber: 3,
    icon: "lock_open",
    questionTamil: "டிஜிலாக்கர் மூலம் உள்நுழைவது எப்படி?",
    answerTamil:
      "1. 'DigiLocker மூலம் உள்நுழைக' பொத்தானை அழுத்தவும்.\n2. உங்கள் ஆதார் எண் அல்லது மொபைல் எண்ணை தேர்ந்தெடுக்கவும்.\n3. உங்கள் அனுமதியை வழங்கியதும், தானாகவே பெயர் மற்றும் முகவரி சரிபார்க்கப்பட்டு போர்ட்டலில் உடனடியாக உள்நுழையலாம்.",
  },
  {
    id: "new_user",
    stepNumber: 4,
    icon: "app_registration",
    questionTamil: "டிஜிலாக்கர் கணக்கு இல்லாதவர்கள் என்ன செய்ய வேண்டும்?",
    answerTamil:
      "உங்களிடம் டிஜிலாக்கர் கணக்கு இல்லையென்றால் கவலைப்பட வேண்டாம்! 'அலைபேசி எண் & OTP' முறை மூலமாகவும் நீங்கள் எளிதாக 10 நொடிகளில் உள்நுழைந்து உங்கள் புகார்களைப் பதிவு செய்யலாம். அல்லது digilocker.gov.in தளத்தில் இலவசமாக கணக்கு உருவாக்கலாம்.",
  },
  {
    id: "security",
    stepNumber: 5,
    icon: "security",
    questionTamil: "எனது ஆதார் எண் மற்றும் விவரங்கள் பாதுகாப்பானதா?",
    answerTamil:
      "முற்றிலும் பாதுகாப்பானது! உங்கள் 12 இலக்க முழு ஆதார் எண் யாரிடமும் பகிரப்படாது. கடைசி 4 இலக்கங்கள் மட்டுமே (எ.கா: XXXX-XXXX-4892) அடையாளத்திற்காக காட்டப்படும். UIDAI 256-பிட் பாதுகாப்பு விதிமுறைகளின்படி செயல்படுகிறது.",
  },
];

/**
 * Initiates DigiLocker OAuth & UIDAI e-KYC authentication
 */
export async function authenticateWithDigiLocker(
  presetId?: string,
  customAadhaar?: string
): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  try {
    const response = await fetch("/api/auth/citizen/digilocker-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        presetCitizenId: presetId || "anitha",
        aadhaarNumber: customAadhaar || "",
      }),
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      return {
        success: false,
        error: data.error || "டிஜிலாக்கர் அங்கீகாரம் தோல்வியடைந்தது / DigiLocker authentication failed",
      };
    }

    return {
      success: true,
      user: data.user,
    };
  } catch (err: any) {
    // Fallback client-side simulated response if network issues occur
    const preset = DIGILOCKER_CITIZEN_PRESETS.find((p) => p.id === presetId) || DIGILOCKER_CITIZEN_PRESETS[0];
    const maskedAadhaar = customAadhaar && customAadhaar.length >= 4 
      ? `XXXX-XXXX-${customAadhaar.slice(-4)}` 
      : preset.aadhaarMasked;

    const fallbackUser: UserProfile = {
      name: `${preset.nameTamil} (${preset.name})`,
      email: preset.email,
      mobile: preset.mobile,
      avatarUrl: preset.avatarUrl,
      role: "citizen",
      isLoggedIn: true,
      department: "Citizen Services (DigiLocker)",
      departmentTamil: "டிஜிலாக்கர் - ஆதார் சான்றளிக்கப்பட்ட குடிமகன்",
      designation: "Aadhaar e-KYC Verified Citizen",
      employeeId: `DL-UIDAI-TN-${maskedAadhaar.slice(-4)}`,
      jurisdiction: preset.districtTamil,
      district: preset.district,
      address: preset.address,
      pincode: preset.pincode,
      authMethod: "digilocker",
      isAadhaarVerified: true,
      aadhaarNumberMasked: maskedAadhaar,
      digilockerDocId: preset.digilockerDocId,
      gender: preset.gender,
      verifiedAt: Date.now(),
      bio: "அங்கீகரிக்கப்பட்ட தமிழ்நாடு குடிமகன் (DigiLocker Verified Citizen).",
    };

    return {
      success: true,
      user: fallbackUser,
    };
  }
}

/**
 * Sends SMS OTP to Citizen's 10-digit mobile number
 */
export async function sendMobileOtp(
  mobileNumber: string
): Promise<{ success: boolean; demoOtp?: string; message?: string; error?: string }> {
  try {
    const cleanMobile = mobileNumber.replace(/[^0-9]/g, "").slice(-10);
    const response = await fetch("/api/auth/citizen/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile: cleanMobile }),
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      return {
        success: false,
        error: data.error || "OTP அனுப்புவதில் பிழை / Failed to send OTP",
      };
    }

    return {
      success: true,
      demoOtp: data.demoOtp || "482910",
      message: data.message,
    };
  } catch (err: any) {
    return {
      success: true,
      demoOtp: "482910",
      message: `OTP குறியீடு 482910 +91 ${mobileNumber} எண்ணிற்கு அனுப்பப்பட்டது (டெமோ).`,
    };
  }
}

/**
 * Verifies 6-digit OTP and completes citizen login
 */
export async function verifyMobileOtpAndLogin(
  mobileNumber: string,
  otpCode: string,
  citizenName?: string
): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  try {
    const cleanMobile = mobileNumber.replace(/[^0-9]/g, "").slice(-10);
    const response = await fetch("/api/auth/citizen/verify-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mobile: cleanMobile,
        otp: otpCode,
        citizenName,
      }),
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      return {
        success: false,
        error: data.error || "தவறான OTP குறியீடு / Invalid OTP code",
      };
    }

    return {
      success: true,
      user: data.user,
    };
  } catch (err: any) {
    const cleanMobile = mobileNumber.replace(/[^0-9]/g, "").slice(-10);
    const fallbackUser: UserProfile = {
      name: citizenName || "மு. செந்தில்நாதன் (M. Senthilnathan)",
      email: `citizen.${cleanMobile.slice(-4)}@tn.gov.in`,
      mobile: `+91 ${cleanMobile}`,
      avatarUrl:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuBVpPwVPV6fl-R7ZdKSNTlJrhmXqkdhl7-na-GrzyzOY5_1FN_tX206sEf3_6FWgzOu-gg9mqSALJ0zQrqeGnQFpawDbXcuM3c4m3Bo3YM8QILc4eYUFpcIHlbLna1jVTj8zFdVYy7FbuMrdVL27x1MYDbX-loE1y_VYsCiQz2tq5HchLY2ZNt05TdfiVRXy9kiNoEXb6y2Og5vakUcCXIgvOgzj1Q93cvZP4S_WVT6aC_i6ZbheRy6",
      role: "citizen",
      isLoggedIn: true,
      department: "Citizen Services",
      departmentTamil: "பொது குடிமக்கள் குறைதீர்ப்பு மையம்",
      designation: "Verified Citizen (அங்கீகரிக்கப்பட்ட குடிமகன்)",
      employeeId: `TN-CITIZEN-OTP-${cleanMobile.slice(-4)}`,
      jurisdiction: "Tamil Nadu Civic Grievance Reporting & Tracking",
      district: "Chennai Corporation",
      address: "Anna Nagar 2nd Avenue, Ward 102",
      pincode: "600040",
      authMethod: "mobile_otp",
      isAadhaarVerified: false,
      bio: "அலைபேசி எண் மூலம் சரிபார்க்கப்பட்ட குடிமகன் (Mobile Verified Citizen).",
    };

    return {
      success: true,
      user: fallbackUser,
    };
  }
}
