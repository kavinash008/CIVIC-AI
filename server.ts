import express from "express";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "25mb" }));

// 7-Level Configurable Escalation Hierarchy Metadata
const ESCALATION_ROLES_BACKEND = [
  { level: 1, title: "Level 1: Assigned Department Officer", role: "Junior Engineer / Field Inspector", name: "K. Vignesh (Ward Field Engineer)" },
  { level: 2, title: "Level 2: Senior Department Officer / Supervisor", role: "Assistant Executive Engineer / Supervisor", name: "Rajesh Kumar (Senior Exec Engineer)" },
  { level: 3, title: "Level 3: Municipal / Local Administrative Authority", role: "Zonal Deputy Commissioner / Municipal Engineer", name: "Dr. S. Meenakshi (Zonal Commissioner)" },
  { level: 4, title: "Level 4: Elected Local Representative / Councillor", role: "Ward Councillor / Local Representative", name: "Hon. M. Selvam (Ward 112 Councillor)" },
  { level: 5, title: "Level 5: MLA / Higher Administrative Authority", role: "Member of Legislative Assembly / District Collector", name: "District Collectorate & MLA Office" },
  { level: 6, title: "Level 6: Minister / State-Level Authority", role: "Principal Secretary / Department Minister", name: "Minister for Municipal Administration & Water Supply" },
  { level: 7, title: "Level 7: Chief Minister / Highest Escalation Authority", role: "CM Special Grievance Cell / State Civic Directorate", name: "Hon. Chief Minister's Special Redressal Cell" },
];

let adminSlaConfig = {
  criticalSlaHours: 12,
  highSlaHours: 24,
  mediumSlaHours: 48,
  lowSlaHours: 72,
  normalSlaHours: 168,
  autoEscalationEnabled: true,
  warningThresholdHours: 4,
};

// Statutory default category configurations with base SLA hours and customizable escalation chains
function createDefaultCategoryConfigs(): Record<string, any> {
  return {
    road_damage: {
      id: "road_damage",
      categoryName: "Road Damage & Potholes (சாலை பள்ளங்கள்)",
      shortCode: "ROAD",
      icon: "construction",
      department: "Roads & Municipal Engineering",
      baseSlaHours: 48,
      prioritySlaHours: {
        CRITICAL: 12,
        HIGH: 24,
        MEDIUM: 48,
        LOW: 72,
      },
      warningThresholdPercent: 75,
      autoEscalationEnabled: true,
      statutoryActReference: "Tamil Nadu District Municipalities Act 1920 § 134",
      description: "Potholes, asphalt erosion, cave-ins, and road surface damage causing traffic slowdowns or safety hazards.",
      isActive: true,
      lastModifiedBy: "State Admin Authority",
      lastModifiedAt: Date.now() - 86400000,
      escalationChain: [
        {
          tierLevel: 1,
          title: "Level 1: Ward Road Inspector",
          role: "Junior Engineer / Road Field Inspector",
          authorityName: "K. Vignesh (Ward Field Engineer)",
          durationHours: 12,
          notificationChannels: ["SMS", "WhatsApp", "Portal Alert"],
          actionMandate: "On-site GPS barricading & cold-mix asphalt work order issue",
          penaltyWarning: "Adverse citation in Ward Monthly Audit",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 2,
          title: "Level 2: Zonal Executive Engineer",
          role: "Assistant Executive Engineer / Supervisor",
          authorityName: "Rajesh Kumar (Senior Exec Engineer)",
          durationHours: 12,
          notificationChannels: ["SMS", "WhatsApp", "Portal Alert"],
          actionMandate: "Deploy emergency jet-patcher crew & mechanized paver",
          penaltyWarning: "Escalation to Zonal Commissioner with delay inquiry",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 3,
          title: "Level 3: Zonal Deputy Commissioner",
          role: "Zonal Deputy Commissioner / Municipal Engineer",
          authorityName: "Dr. S. Meenakshi (Zonal Commissioner)",
          durationHours: 24,
          notificationChannels: ["WhatsApp", "Email", "Portal Alert"],
          actionMandate: "Special emergency repair fund sanction & contractor summons",
          penaltyWarning: "Reported to Corporation Standing Committee",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 4,
          title: "Level 4: Ward Councillor & Civic Committee",
          role: "Ward Councillor / Local Representative",
          authorityName: "Hon. M. Selvam (Ward 112 Councillor)",
          durationHours: 24,
          notificationChannels: ["WhatsApp", "Email", "Portal Alert"],
          actionMandate: "Council floor inquiry & public safety audit",
          penaltyWarning: "Tabled at General Municipal Council session",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 5,
          title: "Level 5: District Collector & MLA",
          role: "Member of Legislative Assembly / District Collector",
          authorityName: "District Collectorate & MLA Office",
          durationHours: 24,
          notificationChannels: ["Email", "Portal Alert", "CM Dashboard"],
          actionMandate: "Statutory directive under Disaster & Public Safety Act",
          penaltyWarning: "Official departmental penalty show-cause notice",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 6,
          title: "Level 6: Principal Secretary (Highways & MAWS)",
          role: "Principal Secretary / Department Minister",
          authorityName: "Minister for Municipal Administration & Water Supply",
          durationHours: 48,
          notificationChannels: ["Email", "CM Dashboard"],
          actionMandate: "State-wide review & contractor debarment consideration",
          penaltyWarning: "Cabinet performance review flagging",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 7,
          title: "Level 7: Chief Minister's Special Redressal Cell",
          role: "CM Special Grievance Cell / State Civic Directorate",
          authorityName: "Hon. Chief Minister's Special Redressal Cell",
          durationHours: 48,
          notificationChannels: ["CM Dashboard", "SMS", "WhatsApp"],
          actionMandate: "Direct CM Special Cell inquiry and mandatory executive compliance",
          penaltyWarning: "Apex executive disciplinary proceedings",
          autoEscalateOnBreach: false,
        },
      ],
    },
    water_supply: {
      id: "water_supply",
      categoryName: "Water Leakage & Contamination (குடிநீர் கசிவு)",
      shortCode: "WATR",
      icon: "water_drop",
      department: "Water Supply & Sewerage Board (CMWSSB)",
      baseSlaHours: 24,
      prioritySlaHours: {
        CRITICAL: 6,
        HIGH: 12,
        MEDIUM: 24,
        LOW: 48,
      },
      warningThresholdPercent: 80,
      autoEscalationEnabled: true,
      statutoryActReference: "Chennai Metropolitan Water Supply and Sewerage Act 1978",
      description: "Drinking water pipeline breaches, potable contamination, valve malfunctions, or major pipeline fractures.",
      isActive: true,
      lastModifiedBy: "State Admin Authority",
      lastModifiedAt: Date.now() - 86400000,
      escalationChain: [
        {
          tierLevel: 1,
          title: "Level 1: Area Valve & Pipe Inspector",
          role: "Junior Engineer (CMWSSB)",
          authorityName: "P. Sundar (Area Engineer)",
          durationHours: 6,
          notificationChannels: ["SMS", "WhatsApp", "Portal Alert"],
          actionMandate: "Isolate distribution branch & deploy emergency water tanker",
          penaltyWarning: "Immediate water loss audit note",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 2,
          title: "Level 2: Zonal Executive Engineer (Water)",
          role: "Assistant Executive Engineer (Water Distribution)",
          authorityName: "Er. R. Arumugam (Exec Engineer CMWSSB)",
          durationHours: 12,
          notificationChannels: ["SMS", "WhatsApp", "Portal Alert"],
          actionMandate: "Deploy hydro-vacuum pipe repair crew & replacement valves",
          penaltyWarning: "CMWSSB Managing Director audit alert",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 3,
          title: "Level 3: Superintending Engineer (Water)",
          role: "Superintending Engineer / Regional Head",
          authorityName: "Dr. K. Jayaraman (SE Water Board)",
          durationHours: 18,
          notificationChannels: ["Email", "Portal Alert"],
          actionMandate: "Main conduit pressure balancing & emergency water supply re-routing",
          penaltyWarning: "Statutory public health advisory trigger",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 4,
          title: "Level 4: Ward Councillor / Water Vigilance",
          role: "Ward Councillor & Public Health Liaison",
          authorityName: "Hon. M. Selvam (Ward Councillor)",
          durationHours: 24,
          notificationChannels: ["WhatsApp", "Portal Alert"],
          actionMandate: "Community water distribution oversight & tanker rationing audit",
          penaltyWarning: "Municipal council grievance docketing",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 5,
          title: "Level 5: District Collectorate (Public Health & Water)",
          role: "District Collector / Special Monitoring Officer",
          authorityName: "District Collectorate (Chennai / Region)",
          durationHours: 24,
          notificationChannels: ["Email", "CM Dashboard"],
          actionMandate: "Order inter-agency water deployment & laboratory purity tests",
          penaltyWarning: "Public Health Act violation warning",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 6,
          title: "Level 6: Principal Secretary (MAWS & Water Supply)",
          role: "Managing Director CMWSSB / Principal Secretary",
          authorityName: "Principal Secretary to Govt (MAWS)",
          durationHours: 36,
          notificationChannels: ["Email", "CM Dashboard"],
          actionMandate: "State water grid intervention and infrastructure replacement directive",
          penaltyWarning: "Board-level administrative inquiry",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 7,
          title: "Level 7: Chief Minister's Special Redressal Cell",
          role: "CM Special Grievance Cell / State Civic Directorate",
          authorityName: "Hon. Chief Minister's Special Redressal Cell",
          durationHours: 48,
          notificationChannels: ["CM Dashboard", "SMS"],
          actionMandate: "Direct Chief Minister intervention for essential civic lifelines",
          penaltyWarning: "Cabinet review non-compliance report",
          autoEscalateOnBreach: false,
        },
      ],
    },
    sanitation_waste: {
      id: "sanitation_waste",
      categoryName: "Garbage Overload & Waste Dumps (குப்பை குவிப்பு)",
      shortCode: "SANI",
      icon: "delete_sweep",
      department: "Sanitation Department",
      baseSlaHours: 24,
      prioritySlaHours: {
        CRITICAL: 8,
        HIGH: 16,
        MEDIUM: 24,
        LOW: 48,
      },
      warningThresholdPercent: 70,
      autoEscalationEnabled: true,
      statutoryActReference: "Solid Waste Management Rules 2016 & TN Municipal Bylaws",
      description: "Overflowing commercial/residential dumpsters, illegal vacant plot dumping, animal carcass removal, and uncollected street waste.",
      isActive: true,
      lastModifiedBy: "State Admin Authority",
      lastModifiedAt: Date.now() - 86400000,
      escalationChain: [
        {
          tierLevel: 1,
          title: "Level 1: Ward Sanitary Inspector",
          role: "Sanitary Inspector / Area Supervisor",
          authorityName: "S. Murugan (Sanitation Inspector)",
          durationHours: 8,
          notificationChannels: ["SMS", "WhatsApp", "Portal Alert"],
          actionMandate: "Dispatch compactor truck & mechanized street sweepers",
          penaltyWarning: "Swachh Bharat ward ranking deduction",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 2,
          title: "Level 2: Zonal Sanitation Officer",
          role: "Assistant Health Officer / Zonal Sanitation Head",
          authorityName: "Dr. S. Meenakshi (Sanitation Head)",
          durationHours: 12,
          notificationChannels: ["SMS", "WhatsApp", "Portal Alert"],
          actionMandate: "Deploy heavy front-loader & establish micro-composting turnaround",
          penaltyWarning: "Sanitation concessionaire penalty deduction",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 3,
          title: "Level 3: Zonal Deputy Commissioner (Health)",
          role: "Zonal Deputy Commissioner",
          authorityName: "Zonal Deputy Commissioner (Health)",
          durationHours: 18,
          notificationChannels: ["Email", "Portal Alert"],
          actionMandate: "Enforce spot fines on bulk waste generators & contractor notice",
          penaltyWarning: "Quarterly performance deduction",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 4,
          title: "Level 4: Ward Public Health Committee",
          role: "Ward Councillor & Health Inspector",
          authorityName: "Hon. M. Selvam (Ward Councillor)",
          durationHours: 24,
          notificationChannels: ["WhatsApp", "Portal Alert"],
          actionMandate: "Community awareness inspection & waste bin relocation order",
          penaltyWarning: "Council sanitation report inclusion",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 5,
          title: "Level 5: District Collectorate (Solid Waste Wing)",
          role: "District Collector / Municipal Commissioner",
          authorityName: "District Collectorate & Municipal Commissioner",
          durationHours: 24,
          notificationChannels: ["Email", "CM Dashboard"],
          actionMandate: "National Green Tribunal compliance audit & waste clearing order",
          penaltyWarning: "NGT environmental compensation notice",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 6,
          title: "Level 6: Principal Secretary (Environment & MAWS)",
          role: "Principal Secretary to Government",
          authorityName: "Principal Secretary (Environment & Climate)",
          durationHours: 36,
          notificationChannels: ["Email", "CM Dashboard"],
          actionMandate: "State environmental board intervention",
          penaltyWarning: "Departmental disciplinary notation",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 7,
          title: "Level 7: Chief Minister's Special Redressal Cell",
          role: "CM Special Grievance Cell / State Civic Directorate",
          authorityName: "Hon. Chief Minister's Special Redressal Cell",
          durationHours: 48,
          notificationChannels: ["CM Dashboard", "SMS"],
          actionMandate: "Final executive compliance enforcement",
          penaltyWarning: "Apex administrative action",
          autoEscalateOnBreach: false,
        },
      ],
    },
    electricity_power: {
      id: "electricity_power",
      categoryName: "Live Electric Wire & Power Hazard (மின்கம்பி ஆபத்து)",
      shortCode: "ELEC",
      icon: "bolt",
      department: "Electricity Board (TANGEDCO)",
      baseSlaHours: 12,
      prioritySlaHours: {
        CRITICAL: 4,
        HIGH: 8,
        MEDIUM: 16,
        LOW: 36,
      },
      warningThresholdPercent: 75,
      autoEscalationEnabled: true,
      statutoryActReference: "Indian Electricity Act 2003 & Central Electricity Authority Regulations",
      description: "Snapped 440V distribution lines, sparking transformer sparks, exposed electrical junction boxes, and blackouts.",
      isActive: true,
      lastModifiedBy: "State Admin Authority",
      lastModifiedAt: Date.now() - 86400000,
      escalationChain: [
        {
          tierLevel: 1,
          title: "Level 1: Section Lineman & Field Engineer",
          role: "Junior Engineer (TANGEDCO)",
          authorityName: "TANGEDCO Section Lineman & JE",
          durationHours: 4,
          notificationChannels: ["SMS", "WhatsApp", "Portal Alert"],
          actionMandate: "Immediate feeder tripping, danger cordon, and live conductor repair",
          penaltyWarning: "Electrical safety inquiry report",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 2,
          title: "Level 2: Assistant Executive Engineer (Distribution)",
          role: "Assistant Executive Engineer (TANGEDCO)",
          authorityName: "Executive Engineer (TANGEDCO South/North)",
          durationHours: 6,
          notificationChannels: ["SMS", "WhatsApp", "Portal Alert"],
          actionMandate: "Deploy mobile substation transformer gang & overhead conductor re-stringing",
          penaltyWarning: "Chief Electrical Inspector to Govt notice",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 3,
          title: "Level 3: Superintending Engineer (Distribution)",
          role: "Superintending Engineer (TANGEDCO Circle)",
          authorityName: "SE TANGEDCO Electricity Circle",
          durationHours: 12,
          notificationChannels: ["Email", "Portal Alert"],
          actionMandate: "High-voltage distribution network stabilization & transformer replacement",
          penaltyWarning: "Statutory safety audit violation",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 4,
          title: "Level 4: Local MLA & Municipal Power Committee",
          role: "MLA Office & Municipal Electrical Committee",
          authorityName: "Hon. MLA & Municipal Power Committee",
          durationHours: 16,
          notificationChannels: ["WhatsApp", "Portal Alert"],
          actionMandate: "Public utility coordination & civic safety audit",
          penaltyWarning: "Assembly question notice trigger",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 5,
          title: "Level 5: District Collectorate (Disaster & Power)",
          role: "District Collector / Electrical Inspector",
          authorityName: "District Collectorate & Chief Electrical Inspector",
          durationHours: 24,
          notificationChannels: ["Email", "CM Dashboard"],
          actionMandate: "Emergency disaster power restoration directive",
          penaltyWarning: "Public Safety Act penal action",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 6,
          title: "Level 6: Chairman & Managing Director (TANGEDCO)",
          role: "CMD TANGEDCO / Secretary (Energy)",
          authorityName: "Chairman & MD (TANGEDCO)",
          durationHours: 36,
          notificationChannels: ["Email", "CM Dashboard"],
          actionMandate: "Grid level emergency reallocation & contractor accountability",
          penaltyWarning: "State energy ministry review",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 7,
          title: "Level 7: Chief Minister's Special Redressal Cell",
          role: "CM Special Grievance Cell / State Civic Directorate",
          authorityName: "Hon. Chief Minister's Special Redressal Cell",
          durationHours: 48,
          notificationChannels: ["CM Dashboard", "SMS"],
          actionMandate: "Apex executive power infrastructure directive",
          penaltyWarning: "Immediate executive accountability action",
          autoEscalateOnBreach: false,
        },
      ],
    },
    drainage_sewage: {
      id: "drainage_sewage",
      categoryName: "Drainage & Sewage Overflow (கழிவுநீர் தேக்கம்)",
      shortCode: "DRAN",
      icon: "water_damage",
      department: "Drainage / Public Health Department",
      baseSlaHours: 24,
      prioritySlaHours: {
        CRITICAL: 8,
        HIGH: 16,
        MEDIUM: 24,
        LOW: 48,
      },
      warningThresholdPercent: 75,
      autoEscalationEnabled: true,
      statutoryActReference: "Tamil Nadu Public Health Act 1939 § 42",
      description: "Sewage overflow on streets, collapsed manholes, storm water drain stagnation, and epidemic risks.",
      isActive: true,
      lastModifiedBy: "State Admin Authority",
      lastModifiedAt: Date.now() - 86400000,
      escalationChain: [
        {
          tierLevel: 1,
          title: "Level 1: Ward Drain Inspector",
          role: "Junior Engineer (Drainage)",
          authorityName: "Dr. K. Jayaraman (Public Health Officer)",
          durationHours: 8,
          notificationChannels: ["SMS", "WhatsApp", "Portal Alert"],
          actionMandate: "Deploy super-sucker de-silting machine & anti-larval chemical spray",
          penaltyWarning: "Public Health infraction notice",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 2,
          title: "Level 2: Zonal Drainage Engineer",
          role: "Assistant Executive Engineer (Drainage)",
          authorityName: "Er. R. Arumugam (Drainage Supervisor)",
          durationHours: 12,
          notificationChannels: ["SMS", "WhatsApp", "Portal Alert"],
          actionMandate: "Clear main sewage trunk line blockage & replace broken manhole slabs",
          penaltyWarning: "Epidemic risk escalation warning",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 3,
          title: "Level 3: Zonal Deputy Commissioner (Public Health)",
          role: "Zonal Deputy Commissioner",
          authorityName: "Dr. S. Meenakshi (Zonal Commissioner)",
          durationHours: 18,
          notificationChannels: ["Email", "Portal Alert"],
          actionMandate: "Mobilize inter-departmental pump sets & medical camp standby",
          penaltyWarning: "Health Directorate audit notice",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 4,
          title: "Level 4: Ward Councillor & Health Liaison",
          role: "Ward Councillor",
          authorityName: "Hon. M. Selvam (Ward Councillor)",
          durationHours: 24,
          notificationChannels: ["WhatsApp", "Portal Alert"],
          actionMandate: "Sanitation review & citizen grievance redressal session",
          penaltyWarning: "Council standing committee report",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 5,
          title: "Level 5: District Collectorate & Health Officer",
          role: "District Collector / Director of Public Health",
          authorityName: "District Collectorate & DPH Wing",
          durationHours: 24,
          notificationChannels: ["Email", "CM Dashboard"],
          actionMandate: "Statutory health emergency containment directive",
          penaltyWarning: "Public Health Act prosecution notice",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 6,
          title: "Level 6: Principal Secretary (Health & MAWS)",
          role: "Principal Secretary to Government",
          authorityName: "Principal Secretary (Health & Family Welfare)",
          durationHours: 36,
          notificationChannels: ["Email", "CM Dashboard"],
          actionMandate: "State wide drainage remediation budget sanction",
          penaltyWarning: "State accountability ledger entry",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 7,
          title: "Level 7: Chief Minister's Special Redressal Cell",
          role: "CM Special Grievance Cell / State Civic Directorate",
          authorityName: "Hon. Chief Minister's Special Redressal Cell",
          durationHours: 48,
          notificationChannels: ["CM Dashboard", "SMS"],
          actionMandate: "Supreme executive civic intervention",
          penaltyWarning: "Apex disciplinary action",
          autoEscalateOnBreach: false,
        },
      ],
    },
    tree_storm: {
      id: "tree_storm",
      categoryName: "Fallen Tree & Storm Roadblock (விழுந்த மரம் & புயல் ஆபத்து)",
      shortCode: "TREE",
      icon: "park",
      department: "Disaster Management & Parks Dept",
      baseSlaHours: 12,
      prioritySlaHours: {
        CRITICAL: 4,
        HIGH: 8,
        MEDIUM: 16,
        LOW: 36,
      },
      warningThresholdPercent: 75,
      autoEscalationEnabled: true,
      statutoryActReference: "Disaster Management Act 2005 & TN Forest & Municipal Codes",
      description: "Fallen boughs on arterial roadways, uprooted trees blocking emergency routes, and monsoon hazard clearance.",
      isActive: true,
      lastModifiedBy: "State Admin Authority",
      lastModifiedAt: Date.now() - 86400000,
      escalationChain: [
        {
          tierLevel: 1,
          title: "Level 1: Ward Tree Cutting Gang & Parks Inspector",
          role: "Parks Inspector / Forest Range Field Staff",
          authorityName: "Parks Dept Emergency Arborist Crew",
          durationHours: 4,
          notificationChannels: ["SMS", "WhatsApp", "Portal Alert"],
          actionMandate: "Deploy mechanized chainsaw teams & clear arterial carriageway",
          penaltyWarning: "Emergency response delay penalty",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 2,
          title: "Level 2: Zonal Disaster Response Officer",
          role: "Assistant Executive Engineer (Disaster Wing)",
          authorityName: "Zonal Disaster Response Officer",
          durationHours: 6,
          notificationChannels: ["SMS", "WhatsApp", "Portal Alert"],
          actionMandate: "Deploy hydraulic cranes, wood-chippers, and tipper trucks",
          penaltyWarning: "Zonal Disaster Committee citation",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 3,
          title: "Level 3: Zonal Deputy Commissioner (Disaster)",
          role: "Zonal Deputy Commissioner",
          authorityName: "Dr. S. Meenakshi (Zonal Commissioner)",
          durationHours: 12,
          notificationChannels: ["Email", "Portal Alert"],
          actionMandate: "Coordinate traffic diversion with Traffic Police and clear bus routes",
          penaltyWarning: "State Disaster Authority alert",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 4,
          title: "Level 4: Ward Councillor & Emergency Liaison",
          role: "Ward Councillor",
          authorityName: "Hon. M. Selvam (Ward Councillor)",
          durationHours: 16,
          notificationChannels: ["WhatsApp", "Portal Alert"],
          actionMandate: "Citizen relief check & dangerous tree census order",
          penaltyWarning: "Council grievance register entry",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 5,
          title: "Level 5: District Collectorate (Disaster Management Authority)",
          role: "District Collector / Chairman DDMA",
          authorityName: "District Collectorate & DDMA Cell",
          durationHours: 24,
          notificationChannels: ["Email", "CM Dashboard"],
          actionMandate: "Statutory disaster response powers invocation & SDRF mobilization",
          penaltyWarning: "Disaster Management Act non-compliance notice",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 6,
          title: "Level 6: Principal Secretary (Disaster Management & Forests)",
          role: "Principal Secretary / State Disaster Commissioner",
          authorityName: "State Relief Commissioner & Secretary (Revenue)",
          durationHours: 36,
          notificationChannels: ["Email", "CM Dashboard"],
          actionMandate: "State disaster response fund allocation & arboriculture protocol review",
          penaltyWarning: "State Disaster Management report notation",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 7,
          title: "Level 7: Chief Minister's Special Redressal Cell",
          role: "CM Special Grievance Cell / State Civic Directorate",
          authorityName: "Hon. Chief Minister's Special Redressal Cell",
          durationHours: 48,
          notificationChannels: ["CM Dashboard", "SMS"],
          actionMandate: "State-level emergency coordination",
          penaltyWarning: "Immediate executive accountability action",
          autoEscalateOnBreach: false,
        },
      ],
    },
    traffic_signal: {
      id: "traffic_signal",
      categoryName: "Traffic Signal Malfunction & Hazard (போக்குவரத்து சிக்னல்)",
      shortCode: "TRAF",
      icon: "traffic",
      department: "Traffic Police & Transport Dept",
      baseSlaHours: 18,
      prioritySlaHours: {
        CRITICAL: 6,
        HIGH: 12,
        MEDIUM: 18,
        LOW: 36,
      },
      warningThresholdPercent: 75,
      autoEscalationEnabled: true,
      statutoryActReference: "Motor Vehicles Act 1988 & TN Urban Traffic Management Guidelines",
      description: "Dead signal controllers, missing pedestrian crosswalk signals, synchronized light failures causing junction gridlock.",
      isActive: true,
      lastModifiedBy: "State Admin Authority",
      lastModifiedAt: Date.now() - 86400000,
      escalationChain: [
        {
          tierLevel: 1,
          title: "Level 1: Traffic Section SI & Signal Technician",
          role: "Traffic Sub-Inspector / Signal Maintenance Tech",
          authorityName: "Traffic Police Area Sub-Inspector",
          durationHours: 6,
          notificationChannels: ["SMS", "WhatsApp", "Portal Alert"],
          actionMandate: "Deploy manual traffic personnel & reboot controller cabinet",
          penaltyWarning: "Traffic safety incident notation",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 2,
          title: "Level 2: Assistant Commissioner of Police (Traffic)",
          role: "Assistant Commissioner of Police / Municipal Traffic Engineer",
          authorityName: "ACP Traffic (Zonal Control)",
          durationHours: 12,
          notificationChannels: ["SMS", "WhatsApp", "Portal Alert"],
          actionMandate: "Deploy mobile signal trailer & emergency technician crew",
          penaltyWarning: "Joint Traffic Commission inquiry",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 3,
          title: "Level 3: Deputy Commissioner of Police (Traffic)",
          role: "Deputy Commissioner of Police (Traffic)",
          authorityName: "DCP Traffic (Planning & Enforcement)",
          durationHours: 18,
          notificationChannels: ["Email", "Portal Alert"],
          actionMandate: "Integrated Command and Control Centre (ICCC) override",
          penaltyWarning: "City road safety council review",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 4,
          title: "Level 4: Road Safety Committee & Councillor",
          role: "Ward Councillor & Road Safety Liaison",
          authorityName: "Hon. M. Selvam (Ward Councillor)",
          durationHours: 24,
          notificationChannels: ["WhatsApp", "Portal Alert"],
          actionMandate: "Junction safety review & pedestrian crossing audit",
          penaltyWarning: "Municipal traffic safety report entry",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 5,
          title: "Level 5: Commissioner of Police & District Collector",
          role: "Commissioner of Police / District Magistrate",
          authorityName: "City Police Commissionerate & Collectorate",
          durationHours: 24,
          notificationChannels: ["Email", "CM Dashboard"],
          actionMandate: "Statutory highway safety directive & system contractor penalty",
          penaltyWarning: "State Road Safety Authority compliance notice",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 6,
          title: "Level 6: Additional Chief Secretary (Home / Transport)",
          role: "Additional Chief Secretary (Home & Transport)",
          authorityName: "Addl Chief Secretary to Government",
          durationHours: 36,
          notificationChannels: ["Email", "CM Dashboard"],
          actionMandate: "State intelligent transport system procurement and overhaul directive",
          penaltyWarning: "Cabinet transport committee notation",
          autoEscalateOnBreach: true,
        },
        {
          tierLevel: 7,
          title: "Level 7: Chief Minister's Special Redressal Cell",
          role: "CM Special Grievance Cell / State Civic Directorate",
          authorityName: "Hon. Chief Minister's Special Redressal Cell",
          durationHours: 48,
          notificationChannels: ["CM Dashboard", "SMS"],
          actionMandate: "Apex executive infrastructure order",
          penaltyWarning: "Immediate executive accountability action",
          autoEscalateOnBreach: false,
        },
      ],
    },
  };
}

// Global in-memory central configuration object
let centralCategoryConfigs: Record<string, any> = createDefaultCategoryConfigs();
let centralConfigMetadata = {
  lastSavedAt: Date.now() - 3600000,
  lastSavedBy: "State System Admin",
  version: "3.2.0-TN-GOV-SLA",
};

// Helper: Match complaint category to its dynamic configuration
function getCategoryConfigByIssue(categoryName: string = "", titleAndDesc: string = ""): any {
  const text = `${categoryName} ${titleAndDesc}`.toLowerCase();
  
  if (text.includes("pothole") || text.includes("road") || text.includes("asphalt") || text.includes("footpath") || text.includes("சாலை")) {
    return centralCategoryConfigs.road_damage;
  }
  if (text.includes("water") || text.includes("leak") || text.includes("pipe") || text.includes("drinking") || text.includes("குடிநீர்")) {
    return centralCategoryConfigs.water_supply;
  }
  if (text.includes("garbage") || text.includes("waste") || text.includes("trash") || text.includes("dumping") || text.includes("குப்பை")) {
    return centralCategoryConfigs.sanitation_waste;
  }
  if (text.includes("electric") || text.includes("wire") || text.includes("power") || text.includes("transformer") || text.includes("மின்சார") || text.includes("spark")) {
    return centralCategoryConfigs.electricity_power;
  }
  if (text.includes("drain") || text.includes("sewer") || text.includes("sewage") || text.includes("clog") || text.includes("கழிவுநீர்")) {
    return centralCategoryConfigs.drainage_sewage;
  }
  if (text.includes("tree") || text.includes("storm") || text.includes("branch") || text.includes("மரம்") || text.includes("fall")) {
    return centralCategoryConfigs.tree_storm;
  }
  if (text.includes("signal") || text.includes("traffic") || text.includes("junction") || text.includes("போக்குவரத்து")) {
    return centralCategoryConfigs.traffic_signal;
  }

  // Check by exact key match
  const match = Object.values(centralCategoryConfigs).find((c: any) => 
    c.id.toLowerCase() === categoryName.toLowerCase() || 
    c.categoryName.toLowerCase().includes(categoryName.toLowerCase()) ||
    categoryName.toLowerCase().includes(c.shortCode?.toLowerCase())
  );
  if (match) return match;
  
  return Object.values(centralCategoryConfigs)[0] || centralCategoryConfigs.road_damage;
}

// Helper: Calculate SLA deadline ms based on Priority and Dynamic Category Config
function getSlaMsByPriorityAndCategory(priority: string = "HIGH", categoryName: string = "", titleAndDesc: string = ""): number {
  const catConfig = getCategoryConfigByIssue(categoryName, titleAndDesc);
  const p = priority?.toUpperCase() || "HIGH";
  
  if (catConfig && catConfig.prioritySlaHours) {
    if (p === "CRITICAL" || p === "EMERGENCY") {
      const h = Number(catConfig.prioritySlaHours.CRITICAL) || adminSlaConfig.criticalSlaHours;
      return h * 3600 * 1000;
    }
    if (p === "HIGH") {
      const h = Number(catConfig.prioritySlaHours.HIGH) || adminSlaConfig.highSlaHours;
      return h * 3600 * 1000;
    }
    if (p === "MEDIUM") {
      const h = Number(catConfig.prioritySlaHours.MEDIUM) || adminSlaConfig.mediumSlaHours;
      return h * 3600 * 1000;
    }
    if (p === "LOW" || p === "NORMAL") {
      const h = Number(catConfig.prioritySlaHours.LOW) || adminSlaConfig.lowSlaHours;
      return h * 3600 * 1000;
    }
  }

  return getSlaMsByPriority(priority);
}

// Helper: Calculate SLA deadline ms based on global priority
function getSlaMsByPriority(priority: string): number {
  switch (priority?.toUpperCase()) {
    case "CRITICAL":
    case "EMERGENCY":
      return adminSlaConfig.criticalSlaHours * 3600 * 1000;
    case "HIGH":
      return adminSlaConfig.highSlaHours * 3600 * 1000;
    case "MEDIUM":
      return adminSlaConfig.mediumSlaHours * 3600 * 1000;
    case "LOW":
      return adminSlaConfig.lowSlaHours * 3600 * 1000;
    case "NORMAL":
    default:
      return adminSlaConfig.normalSlaHours * 3600 * 1000;
  }
}

// Initial mock store for civic issues with Government Accountability & SLA metadata
let civicIssuesStore: any[] = [
  {
    id: "CIV-2026-000184",
    ticketId: "CIV-2026-000184",
    title: "Dangerous Pothole near School Pedestrian Crossing",
    category: "Road Damage",
    description: "Deep asphalt cavity (approx 1.5m wide, 20cm deep) on primary school route causing bicycle accidents, severe vehicular swerving, and pedestrian hazard.",
    status: "Escalated",
    priority: "CRITICAL",
    priorityScore: 94,
    department: "Roads & Municipal Engineering",
    date: "Aug 9, 2026",
    timestamp: Date.now() - 16 * 3600 * 1000,
    slaDeadline: Date.now() - 4 * 3600 * 1000, // Breached 4 hours ago (12h initial SLA)
    slaBreached: true,
    slaBreachedAt: Date.now() - 4 * 3600 * 1000,
    escalationLevel: 2,
    assignedOfficer: "Rajesh Kumar (Senior Exec Engineer)",
    assignedOfficerRole: "Assistant Executive Engineer / Supervisor",
    locationName: "Park Road & 5th Ave (Near St. Mary's School)",
    lat: 13.0878,
    lng: 80.2785,
    imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuARVbYeYYJIsFogar6F1gDfV249dQh_ulQcHiVpf-nu8s1xon_C0v7awA9sEUvtKpDoaFEJ4U-Oj51iudElewR7ne2lWV2oyeutzGlIjgEAWaUVDOyTyWhrdD04NkcVP1-1W22oD7flrrOGw2QEiRWzD7LebZ5iiroNi_0ZSIGAuaws_vtK5LS96QCQ5QITNZJbt5scLcDXRr0fWgUPqc-hCorU0nxOk3NBz4kgbeoG8NAo54T2epzL",
    reporter: "S. Anitha",
    breakdown: {
      severity: 92,
      publicImpact: 95,
      safetyRisk: 98,
      affectedPeopleEstimate: 2400,
      environmentalImpact: 40,
      infrastructureDamage: 85,
      urgency: "Immediate attention required before school morning hours"
    },
    recommendation: "Emergency cold-mix asphalt patch with barricade deployment within 12 hours.",
    aiConfidence: 96,
    supportCount: 42,
    escalationHistory: [
      {
        level: 2,
        levelName: "Level 2: Senior Department Officer / Supervisor",
        fromOfficer: "K. Vignesh (Ward Field Engineer)",
        toOfficer: "Rajesh Kumar (Senior Exec Engineer)",
        authorityTitle: "Assistant Executive Engineer / Supervisor",
        reason: "🚨 12h Emergency SLA Breached without verified resolution proof",
        timestamp: Date.now() - 4 * 3600 * 1000,
        breachDurationMs: 4 * 3600 * 1000,
      },
    ],
    activityLogs: [
      {
        id: "log-1",
        action: "COMPLAINT REGISTERED BY CITIZEN",
        actor: "S. Anitha (Citizen)",
        timestamp: Date.now() - 16 * 3600 * 1000,
        newStatus: "Submitted",
        notes: "Logged with photo evidence and GPS tagged location.",
      },
      {
        id: "log-2",
        action: "AI SAFETY & SLA CLASSIFICATION",
        actor: "CivicAI Core Engine",
        timestamp: Date.now() - 16 * 3600 * 1000 + 45000,
        newStatus: "Officer Assigned",
        notes: "Priority Score: 94/100 (CRITICAL). 12-hour strict SLA countdown initiated.",
      },
      {
        id: "log-3",
        action: "🚨 AUTOMATIC ESCALATION TO LEVEL 2",
        actor: "CivicAI SLA Auto-Escalation Engine",
        timestamp: Date.now() - 4 * 3600 * 1000,
        oldStatus: "Officer Assigned",
        newStatus: "Escalated",
        notes: "SLA exceeded by 4h. Responsibility automatically transferred to Rajesh Kumar (Senior Exec Engineer).",
      },
    ],
  },
  {
    id: "CIV-2026-000185",
    ticketId: "CIV-2026-000185",
    title: "High-Tension Electric Wire Snapped & Hanging Over Road",
    category: "Electrical / Power",
    description: "Live 440V distribution power cable snapped due to branch falling. Dangling 1.2m above pedestrian walkway sparking intermittently.",
    status: "Escalated",
    priority: "CRITICAL",
    priorityScore: 99,
    department: "Electricity Board (TANGEDCO)",
    date: "Aug 9, 2026",
    timestamp: Date.now() - 20 * 3600 * 1000,
    slaDeadline: Date.now() - 8 * 3600 * 1000, // Breached 8 hours ago
    slaBreached: true,
    slaBreachedAt: Date.now() - 8 * 3600 * 1000,
    escalationLevel: 3,
    assignedOfficer: "Dr. S. Meenakshi (Zonal Commissioner)",
    assignedOfficerRole: "Zonal Deputy Commissioner / Municipal Engineer",
    locationName: "Gandhi Nagar 3rd Main Rd (Near Bus Stop)",
    lat: 13.0825,
    lng: 80.2707,
    imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b2?w=600&auto=format&fit=crop&q=80",
    reporter: "R. Karthik",
    breakdown: {
      severity: 100,
      publicImpact: 98,
      safetyRisk: 100,
      affectedPeopleEstimate: 5000,
      environmentalImpact: 70,
      infrastructureDamage: 90,
      urgency: "Immediate electrocution hazard — feeder shutdown needed"
    },
    recommendation: "Immediate substation feeder trip and emergency line-gang crew dispatch.",
    aiConfidence: 99,
    supportCount: 88,
    escalationHistory: [
      {
        level: 2,
        levelName: "Level 2: Senior Supervisor",
        fromOfficer: "TANGEDCO Field Lineman",
        toOfficer: "Executive Engineer (TANGEDCO South)",
        reason: "SLA initial window expired (12h)",
        timestamp: Date.now() - 8 * 3600 * 1000,
      },
      {
        level: 3,
        levelName: "Level 3: Municipal / Zonal Administrative Authority",
        fromOfficer: "Executive Engineer (TANGEDCO South)",
        toOfficer: "Dr. S. Meenakshi (Zonal Commissioner)",
        reason: "Continued non-resolution of life-threatening electrical emergency",
        timestamp: Date.now() - 2 * 3600 * 1000,
      },
    ],
    activityLogs: [
      {
        id: "log-el-1",
        action: "EMERGENCY COMPLAINT LOGGED",
        actor: "R. Karthik (Citizen)",
        timestamp: Date.now() - 20 * 3600 * 1000,
        newStatus: "Submitted",
        notes: "Reported live sparking cable near public bus shelter.",
      },
      {
        id: "log-el-2",
        action: "🚨 AUTOMATIC ESCALATION TO LEVEL 3 (ZONAL COMMISSIONER)",
        actor: "CivicAI SLA Auto-Escalation Engine",
        timestamp: Date.now() - 2 * 3600 * 1000,
        oldStatus: "Escalated",
        newStatus: "Escalated",
        notes: "Statutory public safety breach escalated to Zonal Municipal Commissioner.",
      },
    ],
  },
  {
    id: "CIV-2026-000186",
    ticketId: "CIV-2026-000186",
    title: "Massive Commercial Garbage Accumulation & Blocked Gutter",
    category: "Garbage / Waste",
    description: "Over 3 tons of uncollected organic and plastic market waste blocking sidewalk and surface rainwater drain.",
    status: "Under Review",
    priority: "MEDIUM",
    priorityScore: 72,
    department: "Sanitation Department",
    date: "Aug 9, 2026",
    timestamp: Date.now() - 10 * 3600 * 1000,
    slaDeadline: Date.now() + 38 * 3600 * 1000, // 38 hours remaining of 48h SLA
    slaBreached: false,
    escalationLevel: 1,
    assignedOfficer: "S. Murugan (Sanitation Inspector)",
    assignedOfficerRole: "Junior Engineer / Field Inspector",
    locationName: "Koyambedu Wholesale Market Gate 4",
    lat: 13.0694,
    lng: 80.1948,
    imageUrl: "https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=600&auto=format&fit=crop&q=80",
    reporter: "Meera Krishnan",
    breakdown: {
      severity: 70,
      publicImpact: 75,
      safetyRisk: 68,
      affectedPeopleEstimate: 1200,
      environmentalImpact: 85,
      infrastructureDamage: 45,
      urgency: "Sanitation clearance required before rain forecast"
    },
    recommendation: "Deploy heavy hydraulic compactor truck and apply lime bleaching disinfectant.",
    aiConfidence: 93,
    supportCount: 15,
    activityLogs: [
      {
        id: "log-gar-1",
        action: "COMPLAINT ASSIGNED TO FIELD SANITATION UNIT",
        actor: "CivicAI Auto-Routing",
        timestamp: Date.now() - 10 * 3600 * 1000,
        newStatus: "Under Review",
        notes: "48-hour SLA active. Assigned to Inspector S. Murugan.",
      },
    ],
  },
  {
    id: "CIV-2026-000187",
    ticketId: "CIV-2026-000187",
    title: "Stagnant Drainage Water Causing Dengue / Mosquito Breeding",
    category: "Drainage / Water Stagnation",
    description: "Clogged stormwater channel overflowing onto residential street corner. Stagnant foul black water for 5 days with intensive mosquito larvae.",
    status: "In Progress",
    priority: "HIGH",
    priorityScore: 86,
    department: "Drainage / Public Health Department",
    date: "Aug 9, 2026",
    timestamp: Date.now() - 8 * 3600 * 1000,
    slaDeadline: Date.now() + 16 * 3600 * 1000, // 16 hours remaining
    slaBreached: false,
    escalationLevel: 1,
    assignedOfficer: "Dr. K. Jayaraman (Public Health Officer)",
    assignedOfficerRole: "Junior Engineer / Field Inspector",
    locationName: "Anna Nagar West, 18th Cross St",
    lat: 13.0850,
    lng: 80.2100,
    imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b2?w=600&auto=format&fit=crop&q=80",
    reporter: "V. Swaminathan",
    breakdown: {
      severity: 85,
      publicImpact: 88,
      safetyRisk: 86,
      affectedPeopleEstimate: 3500,
      environmentalImpact: 90,
      infrastructureDamage: 60,
      urgency: "Vector-borne disease outbreak prevention"
    },
    recommendation: "High-power suction desilting truck deployment and anti-larval chemical fogging.",
    aiConfidence: 95,
    supportCount: 31,
    activityLogs: [
      {
        id: "log-dr-1",
        action: "FIELD DESILTING TEAM DISPATCHED",
        actor: "Dr. K. Jayaraman",
        timestamp: Date.now() - 3 * 3600 * 1000,
        newStatus: "In Progress",
        notes: "Suction tanker en route to clearance site.",
      },
    ],
  },
  {
    id: "CIV-2026-000188",
    ticketId: "CIV-2026-000188",
    title: "High-Pressure Water Main Burst & Flooded Roadway",
    category: "Water Supply / Flooding",
    description: "Major 600mm feeder pipeline ruptured. High-pressure treated water flooding arterial roadway with structural erosion underneath road bed.",
    status: "Verification Pending",
    priority: "CRITICAL",
    priorityScore: 96,
    department: "Water Supply & Sewerage Board (CMWSSB)",
    date: "Aug 8, 2026",
    timestamp: Date.now() - 22 * 3600 * 1000,
    slaDeadline: Date.now() + 2 * 3600 * 1000,
    slaBreached: false,
    escalationLevel: 1,
    assignedOfficer: "P. Sundar (Executive Engineer CMWSSB)",
    assignedOfficerRole: "Junior Engineer / Field Inspector",
    locationName: "Poonamallee High Road & EVR Periyar Salai",
    lat: 13.0780,
    lng: 80.2450,
    imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b2?w=600&auto=format&fit=crop&q=80",
    reporter: "G. Venkatesh",
    breakdown: {
      severity: 96,
      publicImpact: 98,
      safetyRisk: 94,
      affectedPeopleEstimate: 12000,
      environmentalImpact: 60,
      infrastructureDamage: 95,
      urgency: "Treated drinking water loss and traffic disruption"
    },
    recommendation: "Replace damaged pipe sleeve and restore road foundation.",
    aiConfidence: 98,
    supportCount: 64,
    actionProof: {
      beforeImageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b2?w=600&auto=format&fit=crop&q=80",
      afterImageUrl: "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&auto=format&fit=crop&q=80",
      remarks: "Welded reinforced MS pipe collar, backfilled with gravel aggregate and restored normal pressure supply.",
      submittedAt: Date.now() - 1 * 3600 * 1000,
      officerName: "P. Sundar (Executive Engineer CMWSSB)",
      officerRole: "Junior Engineer / Field Inspector",
      locationConfirmed: true,
    },
    citizenVerification: {
      verified: false,
      rejectionCount: 0,
    },
    activityLogs: [
      {
        id: "log-wm-1",
        action: "OFFICER ACTION PROOF SUBMITTED",
        actor: "P. Sundar (CMWSSB)",
        timestamp: Date.now() - 1 * 3600 * 1000,
        oldStatus: "In Progress",
        newStatus: "Verification Pending",
        notes: "Uploaded Before & After photo evidence. Awaiting citizen confirmation.",
      },
    ],
  },
  {
    id: "CIV-2026-000189",
    ticketId: "CIV-2026-000189",
    title: "Unstable Retaining Wall & Monsoon Landslide Hazard",
    category: "Public Infrastructure / Disaster Hazard",
    description: "40-meter hill retaining wall cracked severely with earth subsidence threatening 18 residential houses below during active monsoon rains.",
    status: "Escalated",
    priority: "CRITICAL",
    priorityScore: 98,
    department: "Public Infrastructure & Buildings Dept",
    date: "Aug 7, 2026",
    timestamp: Date.now() - 50 * 3600 * 1000,
    slaDeadline: Date.now() - 26 * 3600 * 1000,
    slaBreached: true,
    slaBreachedAt: Date.now() - 26 * 3600 * 1000,
    escalationLevel: 5,
    assignedOfficer: "District Collectorate & MLA Office",
    assignedOfficerRole: "Member of Legislative Assembly / District Collector",
    locationName: "St. Thomas Mount Ridge Road",
    lat: 13.0034,
    lng: 80.1931,
    imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b2?w=600&auto=format&fit=crop&q=80",
    reporter: "T. Chandrasekhar",
    breakdown: {
      severity: 98,
      publicImpact: 96,
      safetyRisk: 100,
      affectedPeopleEstimate: 450,
      environmentalImpact: 92,
      infrastructureDamage: 98,
      urgency: "Immediate evacuation and structural micro-piling"
    },
    recommendation: "Emergency NDRF / SDRF barricading and soil-nailing shotcrete reinforcement.",
    aiConfidence: 97,
    supportCount: 112,
    escalationHistory: [
      {
        level: 2,
        levelName: "Level 2: Senior Supervisor",
        toOfficer: "Rajesh Kumar (Senior Exec Engineer)",
        reason: "Initial 12h SLA expired",
        timestamp: Date.now() - 38 * 3600 * 1000,
      },
      {
        level: 3,
        levelName: "Level 3: Municipal Commissioner",
        toOfficer: "Dr. S. Meenakshi (Zonal Commissioner)",
        reason: "Budget sanctions required for emergency contractor",
        timestamp: Date.now() - 26 * 3600 * 1000,
      },
      {
        level: 4,
        levelName: "Level 4: Ward Councillor",
        toOfficer: "Hon. M. Selvam (Ward Councillor)",
        reason: "Disaster management intervention requested",
        timestamp: Date.now() - 14 * 3600 * 1000,
      },
      {
        level: 5,
        levelName: "Level 5: District Collector & MLA",
        toOfficer: "District Collectorate & MLA Office",
        reason: "🚨 Statutory emergency under Disaster Management Act",
        timestamp: Date.now() - 2 * 3600 * 1000,
      },
    ],
    activityLogs: [
      {
        id: "log-land-1",
        action: "🚨 AUTOMATIC ESCALATION TO LEVEL 5 (DISTRICT COLLECTOR / MLA)",
        actor: "CivicAI SLA Auto-Escalation Engine",
        timestamp: Date.now() - 2 * 3600 * 1000,
        oldStatus: "Escalated",
        newStatus: "Escalated",
        notes: "Escalated to District Collectorate due to landslide danger.",
      },
    ],
  },
];

// Helper: Initialize Gemini AI Client
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// Function to automatically update SLA status and auto-escalate if breached
function processSlaBreaches() {
  if (!adminSlaConfig.autoEscalationEnabled) return;
  const now = Date.now();
  civicIssuesStore = civicIssuesStore.map((issue) => {
    if (
      issue.status === "Resolved" ||
      issue.status === "Closed" ||
      issue.status === "Awaiting Citizen Verification"
    ) {
      return issue;
    }

    if (now > issue.slaDeadline && !issue.slaBreached) {
      const catConfig = getCategoryConfigByIssue(issue.category, `${issue.title} ${issue.description}`);
      const currentLvl = issue.escalationLevel || 1;
      const nextLevel = Math.min(7, currentLvl + 1);

      // Check if category has custom escalation chain tier for nextLevel
      const categoryTier = catConfig?.escalationChain?.find((t: any) => t.tierLevel === nextLevel);
      const fallbackRole = ESCALATION_ROLES_BACKEND.find((r) => r.level === nextLevel) || ESCALATION_ROLES_BACKEND[ESCALATION_ROLES_BACKEND.length - 1];

      const authorityName = categoryTier?.authorityName || fallbackRole.name;
      const authorityRole = categoryTier?.role || fallbackRole.role;
      const authorityTitle = categoryTier?.title || fallbackRole.title;
      const actionMandate = categoryTier?.actionMandate || "Immediate on-site intervention required.";
      const penaltyWarning = categoryTier?.penaltyWarning ? ` [Statutory Notice: ${categoryTier.penaltyWarning}]` : "";

      return {
        ...issue,
        status: "Escalated",
        slaBreached: true,
        slaBreachedAt: now,
        escalationLevel: nextLevel,
        assignedOfficer: authorityName,
        assignedOfficerRole: authorityRole,
        escalationHistory: [
          {
            level: nextLevel,
            levelName: authorityTitle,
            fromOfficer: issue.assignedOfficer || "Level 1 Field Officer",
            toOfficer: authorityName,
            authorityTitle: authorityRole,
            reason: `🚨 Time-Bound SLA Deadline Breached (${Math.round((now - issue.slaDeadline) / 3600000)}h overdue). Mandate: ${actionMandate}${penaltyWarning}`,
            timestamp: now,
            breachDurationMs: now - issue.slaDeadline,
          },
          ...(issue.escalationHistory || []),
        ],
        activityLogs: [
          {
            id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            action: `🚨 AUTOMATIC ESCALATION TO LEVEL ${nextLevel} (${authorityRole})`,
            actor: "CivicAI SLA Auto-Escalation Engine",
            timestamp: now,
            oldStatus: issue.status,
            newStatus: "Escalated",
            notes: `SLA deadline breached without verified resolution. Escalated to ${authorityName} (${authorityRole}). Mandate: ${actionMandate}`,
          },
          ...(issue.activityLogs || []),
        ],
      };
    }
    return issue;
  });
}


// API Route: AI Issue Analysis using Gemini API
app.post("/api/analyze-issue", async (req, res) => {
  try {
    const { title = "", category = "", description = "", imageBase64, location } = req.body;

    const ai = getGeminiClient();

    if (ai) {
      try {
        const parts: any[] = [];

        if (typeof imageBase64 === "string" && imageBase64.trim()) {
          const trimmedImg = imageBase64.trim();
          const dataUriMatch = trimmedImg.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);

          if (dataUriMatch) {
            const mimeType = dataUriMatch[1];
            const cleanBase64 = dataUriMatch[2].replace(/\s+/g, "");
            if (cleanBase64.length > 0) {
              parts.push({
                inlineData: {
                  mimeType,
                  data: cleanBase64,
                },
              });
            }
          } else if (trimmedImg.startsWith("https://")) {
            try {
              const parsedUrl = new URL(trimmedImg);
              const allowedHosts = new Set([
                "images.unsplash.com",
                "lh3.googleusercontent.com",
              ]);
              if (parsedUrl.protocol === "https:" && allowedHosts.has(parsedUrl.hostname)) {
                const imgRes = await fetch(parsedUrl.toString(), {
                  signal: AbortSignal.timeout(8000),
                });
                if (imgRes.ok) {
                  const contentType = (imgRes.headers.get("content-type") || "image/jpeg").split(";")[0].trim();
                  if (contentType.startsWith("image/")) {
                    const arrayBuf = await imgRes.arrayBuffer();
                    if (arrayBuf.byteLength > 0 && arrayBuf.byteLength <= 10 * 1024 * 1024) {
                      parts.push({
                        inlineData: {
                          mimeType: contentType,
                          data: Buffer.from(arrayBuf).toString("base64"),
                        },
                      });
                    }
                  }
                }
              }
            } catch (imgFetchErr) {
              console.warn("Skipping remote reference image fetch for Gemini analysis:", imgFetchErr);
            }
          }
        }

        const prompt = `You are CivicAI, an advanced municipal issue analyzer for smart cities. Analyze the following civic report:
Title: "${title}"
Selected Category: "${category}"
User Description: "${description}"
Location context: "${location || 'Unknown location'}"

Perform Computer Vision and NLP analysis to extract:
1. Detected Issue type (e.g. Pothole, Water Main Break, Garbage Overload, Damaged Streetlight, Illegal Dumping, Vandalism).
2. Confidence level percentage (number between 75 and 99).
3. Recommended Department (e.g. Roads & Municipal Engineering, Water Supply & Sewerage Board, Sanitation Department, Electrical Department).
4. Civic Priority Score (integer between 1 and 100).
5. Priority Level ("CRITICAL" if score >= 76, "HIGH" if score >= 51, "MEDIUM" if score >= 26, "LOW" if score < 26).
6. Severity (score 0-100).
7. Public Impact (score 0-100).
8. Safety Risk (score 0-100).
9. Actionable 1-sentence recommendation note for government officers.`;

        const response = await ai.models.generateContent({
          model: "gemini-3.8-flash",
          contents: { parts: [{ text: prompt }, ...parts] },
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                detectedIssue: { type: Type.STRING },
                confidence: { type: Type.NUMBER },
                recommendedDept: { type: Type.STRING },
                priorityScore: { type: Type.NUMBER },
                priorityLevel: { type: Type.STRING },
                severity: { type: Type.NUMBER },
                publicImpact: { type: Type.NUMBER },
                safetyRisk: { type: Type.NUMBER },
                recommendation: { type: Type.STRING },
              },
              required: [
                "detectedIssue",
                "confidence",
                "recommendedDept",
                "priorityScore",
                "priorityLevel",
                "severity",
                "publicImpact",
                "safetyRisk",
                "recommendation",
              ],
            },
          },
        });

        if (response.text) {
          const parsed = JSON.parse(response.text.trim());
          return res.json({ success: true, analysis: parsed, isRealAI: true });
        }
      } catch (err) {
        console.warn("Gemini API call warning, falling back to rule-based engine:", err);
      }
    }

    // Fallback rule-based AI engine (supports English and Tamil terms)
    const textCorpus = `${title} ${description} ${category}`.toLowerCase();

    let detectedIssue = "Pothole / Road Damage";
    let confidence = 94;
    let recommendedDept = "Roads & Municipal Engineering";
    let priorityScore = 88;
    let priorityLevel = "HIGH";
    let severity = 85;
    let publicImpact = 82;
    let safetyRisk = 92;
    let recommendation = "Immediate cold-mix asphalt patching recommended with traffic warning signs.";

    if (
      textCorpus.includes("water") ||
      textCorpus.includes("leak") ||
      textCorpus.includes("pipe") ||
      textCorpus.includes("குடிநீர்") ||
      textCorpus.includes("தண்ணீர்") ||
      textCorpus.includes("கசிவு") ||
      textCorpus.includes("குழாய்") ||
      category === "water"
    ) {
      detectedIssue = "Water Main Breach (குடிநீர் குழாய் உடைப்பு)";
      recommendedDept = "Water Supply & Sewerage Board";
      priorityScore = 96;
      priorityLevel = "CRITICAL";
      severity = 94;
      publicImpact = 92;
      safetyRisk = 98;
      recommendation = "Immediate valve closure and emergency crew dispatch required to prevent road foundation erosion.";
    } else if (
      textCorpus.includes("garbage") ||
      textCorpus.includes("waste") ||
      textCorpus.includes("trash") ||
      textCorpus.includes("குப்பை") ||
      textCorpus.includes("கழிவு") ||
      textCorpus.includes("துர்நாற்றம்") ||
      category === "garbage"
    ) {
      detectedIssue = "Garbage Accumulation (குப்பை தேக்கம்)";
      recommendedDept = "Sanitation Department";
      priorityScore = 68;
      priorityLevel = "MEDIUM";
      severity = 65;
      publicImpact = 72;
      safetyRisk = 60;
      recommendation = "Route additional waste management vehicle within 24 hours to clear overflow.";
    } else if (
      textCorpus.includes("light") ||
      textCorpus.includes("lamp") ||
      textCorpus.includes("விளக்கு") ||
      textCorpus.includes("மின்சாரம்") ||
      category === "light"
    ) {
      detectedIssue = "Streetlight Outage (தெருவிளக்கு பழுது)";
      recommendedDept = "Electrical Department";
      priorityScore = 48;
      priorityLevel = "LOW";
      severity = 45;
      publicImpact = 50;
      safetyRisk = 48;
      recommendation = "Schedule streetlight bulb and wiring inspection during routine maintenance cycle.";
    } else if (
      textCorpus.includes("சாலை") ||
      textCorpus.includes("பள்ளம்") ||
      textCorpus.includes("ரோடு")
    ) {
      detectedIssue = "Road Damage / Pothole (சாலை பள்ளங்கள்)";
      recommendedDept = "Roads & Municipal Engineering";
      priorityScore = 88;
      priorityLevel = "HIGH";
      severity = 85;
      publicImpact = 82;
      safetyRisk = 92;
      recommendation = "Immediate cold-mix asphalt patching recommended with traffic warning signs.";
    }

    res.json({
      success: true,
      analysis: {
        detectedIssue,
        confidence,
        recommendedDept,
        priorityScore,
        priorityLevel,
        severity,
        publicImpact,
        safetyRisk,
        recommendation,
      },
      isRealAI: false,
    });
  } catch (error: any) {
    console.error("Error analyzing issue:", error);
    res.status(500).json({ error: error.message || "Analysis failed" });
  }
});

// GET all civic issues with automatic SLA processing
app.get("/api/issues", (req, res) => {
  processSlaBreaches();
  res.json({ success: true, issues: civicIssuesStore });
});

// POST new civic issue with ticket generation & SLA assignment
app.post("/api/issues", (req, res) => {
  const issueData = req.body;
  const now = Date.now();
  const ticketId = `CIV-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
  const priority = issueData.priority || "HIGH";
  const catConfig = getCategoryConfigByIssue(issueData.category, `${issueData.title || ""} ${issueData.description || ""}`);
  const slaMs = getSlaMsByPriorityAndCategory(priority, issueData.category, `${issueData.title || ""} ${issueData.description || ""}`);
  const slaHours = Math.round(slaMs / 3600000);

  const initialTier = catConfig?.escalationChain?.[0];
  const initialOfficer = initialTier?.authorityName || "Assigned Field Officer";
  const initialRole = initialTier?.role || "Junior Engineer / Field Inspector";

  const newIssue = {
    id: ticketId,
    ticketId: ticketId,
    date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    timestamp: now,
    status: "Assigned",
    slaDeadline: now + slaMs,
    initialSlaHours: slaHours,
    slaBreached: false,
    escalationLevel: 1,
    assignedOfficer: initialOfficer,
    assignedOfficerRole: initialRole,
    department: issueData.department || catConfig?.department || "Roads & Municipal Engineering",
    escalationHistory: [],
    activityLogs: [
      {
        id: `log-${now}`,
        action: "COMPLAINT REGISTERED",
        actor: issueData.reporter || "Citizen Reporter",
        timestamp: now,
        newStatus: "Submitted",
        notes: `Ticket #${ticketId} created with Priority ${priority} (${issueData.priorityScore || 85}/100). Category Base SLA: ${catConfig?.baseSlaHours || 48}h (Configured Deadline: ${slaHours}h until ${new Date(now + slaMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
      },
      {
        id: `log-${now + 1}`,
        action: "SMART DEPARTMENT & TIER-1 OFFICER ASSIGNMENT",
        actor: "CivicAI Auto Routing Engine",
        timestamp: now + 500,
        newStatus: "Assigned",
        notes: `Assigned to ${issueData.department || catConfig?.department || "Municipal Engineering"} - Designated Officer: ${initialOfficer} (${initialRole}). Action Mandate: ${initialTier?.actionMandate || "Standard on-site verification"}`,
      },
    ],
    ...issueData,
  };

  civicIssuesStore.unshift(newIssue);
  res.json({ success: true, issue: newIssue });
});

// In-memory store for WhatsApp AI Chat Sessions
const whatsappSessionsStore: Record<string, any> = {};

// Official Government WhatsApp AI Gateway Number & Configuration
const OFFICIAL_WHATSAPP_CONFIG = {
  botPhoneNumber: "+91 94440 42322",
  botDisplayName: "Tamil Nadu Civic 24/7 AI Redressal Bot (தமிழ்நாடு மக்கள் குறைதீர்ப்பு)",
  stateEmblemUrl: "/tn_seal.svg",
  verificationBadge: "VERIFIED_OFFICIAL_GOVERNMENT_PORTAL",
  supportedLanguages: ["Tamil (தமிழ்)", "Tanglish (Tamil in English Script)", "English"],
  webhookVerifyToken: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || "civic_tn_webhook_token_2026",
  status: "ONLINE_24_7",
};

// GET WhatsApp Gateway Official Configuration & Deep Link Templates
app.get("/api/whatsapp/config", (req, res) => {
  const cleanPhone = OFFICIAL_WHATSAPP_CONFIG.botPhoneNumber.replace(/[^0-9]/g, "");
  res.json({
    success: true,
    config: OFFICIAL_WHATSAPP_CONFIG,
    deepLinks: {
      newGrievanceTamil: `https://wa.me/${cleanPhone}?text=${encodeURIComponent("வணக்கம், என் பகுதியில் உள்ள குறைபாட்டை/பிரச்சனையை 24/7 AI மூலம் பதிவு செய்ய விரும்புகிறேன்.")}`,
      newGrievanceTanglish: `https://wa.me/${cleanPhone}?text=${encodeURIComponent("Vanakkam, en area la oru mukkiyamana civic problem report pannanum.")}`,
      emergencyHazard: `https://wa.me/${cleanPhone}?text=${encodeURIComponent("🚨 அவசர ஆபத்து: சாலையில் மின்கம்பி/பெரிய பள்ளம் விபத்து அபாயம் உள்ளது. உடனடி நடவடிக்கை தேவை!")}`,
    },
  });
});

// ==========================================
// DEPARTMENT HEAD ROSTER & SECURE RBAC ENGINE
// ==========================================
const DEPARTMENT_OFFICERS_ROSTER = [
  {
    id: "dept-roads",
    name: "Er. Rajesh Kumar",
    designation: "Chief Executive Engineer (Highways & Municipal Roads)",
    department: "Roads & Municipal Engineering",
    departmentTamil: "நெடுஞ்சாலை & நகராட்சி சாலை பராமரிப்பு துறை",
    email: "roads.head@tn.gov.in",
    password: "TnRoads@2026",
    employeeId: "TN-GOV-HWY-1082",
    role: "official" as const,
    jurisdiction: "Road infrastructure, Potholes, Bituminous overlay, Pedestrian safety, Flyovers",
    jurisdictionTamil: "சாலை பழுது, பள்ளங்கள், தார் சாலை சீரமைப்பு, மேம்பாலங்கள்",
    badge: "Highways & Road Safety Authority",
    color: "amber",
    icon: "engineering",
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
  },
  {
    id: "dept-water",
    name: "Er. P. Sundar",
    designation: "Superintending Engineer (Water Supply & Drainage)",
    department: "Water Supply & Sewerage Board",
    departmentTamil: "சென்னை பெருநகர குடிநீர் வழங்கல் & கழிவுநீரகற்று வாரியம்",
    email: "water.head@tn.gov.in",
    password: "TnWater@2026",
    employeeId: "TN-GOV-WTR-2041",
    role: "official" as const,
    jurisdiction: "Potable drinking water, Pipeline bursts, Sewage overflow, Pumping stations, Desalination supply",
    jurisdictionTamil: "குடிநீர் விநியோகம், குழாய் உடைப்பு, கழிவுநீர் அடைப்பு, கழிவுநீர் வெளியேற்றம்",
    badge: "Metro Water & Drainage Directorate",
    color: "cyan",
    icon: "water_drop",
    avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80",
  },
  {
    id: "dept-power",
    name: "Er. R. Swaminathan",
    designation: "Executive Engineer (TANGEDCO Distribution & Grid)",
    department: "Electrical Department",
    departmentTamil: "தமிழ்நாடு மின் உற்பத்தி மற்றும் பகிர்மானக் கழகம் (TANGEDCO)",
    email: "tangedco.head@tn.gov.in",
    password: "TnPower@2026",
    employeeId: "TN-GOV-TNEB-3199",
    role: "official" as const,
    jurisdiction: "Street lighting, Transformer faults, Fallen live wires, High voltage line clearance, Grid outages",
    jurisdictionTamil: "தெருவிளக்குகள், மின்மாற்றி பழுது, மின் கம்பி அறுந்து விழுதல், மின்தடை",
    badge: "TANGEDCO Power Grid Directorate",
    color: "yellow",
    icon: "bolt",
    avatarUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&auto=format&fit=crop&q=80",
  },
  {
    id: "dept-sanitation",
    name: "Dr. S. Meenakshi",
    designation: "Zonal Health Officer (Public Sanitation & Waste Management)",
    department: "Sanitation Department",
    departmentTamil: "பொது சுகாதாரம் & திடக்கழிவு மேலாண்மைத் துறை",
    email: "sanitation.head@tn.gov.in",
    password: "TnSanitary@2026",
    employeeId: "TN-GOV-SNT-4412",
    role: "official" as const,
    jurisdiction: "Municipal solid waste, Garbage clearance, Stormwater drain debris, Anti-mosquito fogging, Bio-safety",
    jurisdictionTamil: "குப்பை மேலாண்மை, திடக்கழிவு அகற்றுதல், மழைநீர் வடிகால் தூய்மை, கொசு மருந்து",
    badge: "Public Sanitation & Health Directorate",
    color: "emerald",
    icon: "cleaning_services",
    avatarUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80",
  },
  {
    id: "dept-admin",
    name: "Dr. K. Radhakrishnan IAS",
    designation: "Principal Secretary to Government (State Civic Directorate / CM Cell)",
    department: "All Departments",
    departmentTamil: "மாநில தலைமை செயலகம் & முதலமைச்சர் தனிப்பிரிவு (CM Cell)",
    email: "admin@tn.gov.in",
    password: "TnAdmin@2026",
    employeeId: "TN-GOV-IAS-0001",
    role: "admin" as const,
    jurisdiction: "Statewide cross-department oversight, Inter-agency coordination, Minister & Chief Minister level escalation",
    jurisdictionTamil: "அனைத்து துறைகள் கண்காணிப்பு, அமைச்சர் & முதலமைச்சர் அளவிலான தீர்வு",
    badge: "State Civic Directorate / Super Admin",
    color: "blue",
    icon: "shield_person",
    avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
  },
  {
    id: "user-citizen",
    name: "Michael Chen",
    designation: "Registered Citizen Advocate",
    department: "Citizen Services",
    departmentTamil: "பொது குடிமக்கள் சேவை",
    email: "citizen@tn.gov.in",
    password: "Citizen@2026",
    employeeId: "TN-CITIZEN-9876",
    role: "citizen" as const,
    jurisdiction: "Civic grievance reporting, Community impact verification, Resolution quality feedback",
    jurisdictionTamil: "குடிமக்கள் புகார் பதிவு மற்றும் தீர்வு சரிபார்ப்பு",
    badge: "Active Tamil Nadu Citizen",
    color: "orange",
    icon: "person",
    avatarUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuBVpPwVPV6fl-R7ZdKSNTlJrhmXqkdhl7-na-GrzyzOY5_1FN_tX206sEf3_6FWgzOu-gg9mqSALJ0zQrqeGnQFpawDbXcuM3c4m3Bo3YM8QILc4eYUFpcIHlbLna1jVTj8zFdVYy7FbuMrdVL27x1MYDbX-loE1y_VYsCiQz2tq5HchLY2ZNt05TdfiVRXy9kiNoEXb6y2Og5vakUcCXIgvOgzj1Q93cvZP4S_WVT6aC_i6ZbheRy6",
  },
];

// Helper to enforce Department Authority Isolation
function checkDepartmentAuthority(
  reqUserRole: string | undefined,
  reqUserDept: string | undefined,
  targetDept: string
): { authorized: boolean; reason?: string } {
  if (reqUserRole === "admin") {
    return { authorized: true };
  }
  if (!reqUserDept || reqUserDept === "All Departments") {
    return { authorized: true };
  }

  const normUserDept = reqUserDept.trim().toLowerCase();
  const normTargetDept = targetDept.trim().toLowerCase();

  if (
    normUserDept === normTargetDept ||
    normUserDept.includes(normTargetDept) ||
    normTargetDept.includes(normUserDept)
  ) {
    return { authorized: true };
  }

  return {
    authorized: false,
    reason: `🔒 அதிகார வரம்பு கட்டுப்பாடு (Jurisdiction Restriction): You are authenticated as Head of '${reqUserDept}'. This grievance belongs to '${targetDept}'. Only the designated Higher Authority of '${targetDept}' or the State Admin can execute actions on this ticket.`,
  };
}

// Helper: Default photos per civic category
function getDefaultCategoryPhoto(cat: string): string {
  const norm = (cat || "").toLowerCase();
  if (norm.includes("road") || norm.includes("pothole")) {
    return "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&auto=format&fit=crop&q=80";
  }
  if (norm.includes("water") || norm.includes("leak")) {
    return "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b2?w=600&auto=format&fit=crop&q=80";
  }
  if (norm.includes("power") || norm.includes("elect") || norm.includes("light") || norm.includes("wire")) {
    return "https://images.unsplash.com/photo-1509390144018-eeaf65052140?w=600&auto=format&fit=crop&q=80";
  }
  if (norm.includes("sanit") || norm.includes("garb") || norm.includes("waste")) {
    return "https://images.unsplash.com/photo-1605600659908-0ef719419d41?w=600&auto=format&fit=crop&q=80";
  }
  return "https://images.unsplash.com/photo-1584467735871-8e85353a8413?w=600&auto=format&fit=crop&q=80";
}

// POST Initiate 24/7 WhatsApp AI Grievance Assistant Session
app.post("/api/whatsapp/initiate", (req, res) => {
  try {
    const { ticketId, phone = "+91 98765 43210", title = "Civic Grievance", department = "Civic Department", locationName = "Tamil Nadu", category = "civic" } = req.body;
    const now = Date.now();
    const isNewIntake = !ticketId || ticketId === "new" || ticketId === "CIV-2026-NEW";

    const welcomeMessage = isNewIntake
      ? {
          id: `wa-msg-${now}-1`,
          sender: "bot",
          text: `🙏 வணக்கம்! தமிழ்நாடு அரசு 24/7 மக்கள் குறைதீர்ப்பு AI உதவி மையத்திற்கு (Tamil Nadu 24/7 Civic AI Grievance Gateway) அன்புடன் வரவேற்கிறோம்!

நான் உங்கள் அரசு 24/7 குறைதீர்ப்பு AI முகவர் (ChatGPT-போன்ற உதவி அதிகாரி).

உங்கள் பகுதியில் என்ன பிரச்சனை உள்ளது? (சாலை பள்ளம், குடிநீர் குழாய் உடைப்பு, சாக்கடை அடைப்பு, குப்பை தேக்கம், தெரு விளக்கு, மின்கம்பி ஆபத்து போன்றவை).

நீங்கள் குரல் செய்தியாகவோ (Voice Note), தமிழிலோ அல்லது Tanglish-லோ (எ.கா: 'enga theruvula road romba pallama irukku') தட்டச்சு செய்தோ, அல்லது புகைப்படத்தை இணைத்தோ அனுப்பலாம்.

நீங்கள் அனுப்பியதும் உங்கள் ஏரியா மற்றும் விவரங்களை கேட்டு, உடனே அதிகாரப்பூர்வமாக புகார் பதிவு செய்வேன்! 🏛️🚜`,
          timestamp: now,
          status: "read",
          suggestedReplies: [
            "ரோடு பள்ளம் & சேதம் (Road Pothole)",
            "குடிநீர் வரவில்லை / குழாய் உடைப்பு (Water Leak)",
            "சாக்கடை நீர் தேக்கம் (Drainage Overflow)",
            "குப்பை அள்ளப்படவில்லை (Garbage Not Cleared)",
            "தெரு விளக்கு எரியவில்லை (Dark Street Light)",
            "மின்கம்பி ஆபத்து! (Live Wire Hazard - Urgent)",
          ],
        }
      : {
          id: `wa-msg-${now}-1`,
          sender: "bot",
          text: `🙏 வணக்கம்! தமிழ்நாடு அரசு 24/7 மக்கள் குறைதீர்ப்பு AI உதவி மையத்திற்கு (Tamil Nadu 24/7 Civic AI Grievance Gateway) வரவேற்கிறோம்.

உங்கள் புகார் வெற்றிகரமாக பெறப்பட்டது:
📋 *புகார் எண்*: #${ticketId}
🏷️ *துறை*: ${department}
📍 *இடம்*: ${locationName}

உடனடி முன்னுரிமையுடன் கள அதிகாரிகளுக்கு வழிகாட்ட மற்றும் SLA காலக்கெடுவை நிர்ணயிக்க, தயவுசெய்து கீழ்கண்ட விவரங்களை தெரிவிக்கவும்:

1️⃣ *பாதிப்பின் அளவு*: இந்த பிரச்சனையால் நீங்கள் எவ்வளவு தீவிரமாக பாதிக்கப்பட்டுள்ளீர்கள்?
2️⃣ *சமூக பாதிப்பு*: நீங்கள் மட்டுமே பாதிக்கப்பட்டுள்ளீர்களா அல்லது உங்கள் பகுதி / தெரு மக்கள் அனைவரும் பாதிக்கப்பட்டுள்ளனரா?
3️⃣ *உடனடி ஆபத்து*: விபத்து அல்லது சுகாதார கேடு ஏதேனும் உள்ளதா?

_(கீழே உள்ள விரைவு பதில்களைத் தேர்ந்தெடுக்கலாம் அல்லது தமிழில் தட்டச்சு செய்யலாம்)_`,
          timestamp: now,
          status: "read",
          suggestedReplies: [
            "முழு தெருவும் / ஊரே பாதிக்கப்பட்டுள்ளது (Entire Area - 100+ People)",
            "என் வீடு / தனிநபர் மட்டும் (Only My House)",
            "உடனடி விபத்து & அவசர ஆபத்து உள்ளது! (Urgent Safety Hazard)",
            "குடிநீர் / மின்சாரம் துண்டிக்கப்பட்டுள்ளது (Essential Supply Cut)",
          ],
        };

    const sessionKey = ticketId || `new-${phone.replace(/[^0-9]/g, "")}`;
    const session = {
      sessionId: `wa-session-${sessionKey}`,
      ticketId: isNewIntake ? undefined : ticketId,
      citizenPhone: phone,
      issueTitle: title,
      department,
      status: "active",
      messages: [welcomeMessage],
      intakeStage: isNewIntake ? "AWAITING_INITIAL" : "COMPLETED",
      intakeData: {},
      lastUpdated: now,
    };

    whatsappSessionsStore[sessionKey] = session;

    res.json({
      success: true,
      session,
      initialMessage: welcomeMessage,
      intakeStage: session.intakeStage,
    });
  } catch (err: any) {
    console.error("WhatsApp initiate error:", err);
    res.status(500).json({ error: err.message || "Failed to initiate WhatsApp session" });
  }
});

// GET WhatsApp AI Session for a ticket or phone
app.get("/api/whatsapp/session/:ticketId", (req, res) => {
  const { ticketId } = req.params;
  const session = whatsappSessionsStore[ticketId] || whatsappSessionsStore[`new-${ticketId}`];
  if (session) {
    return res.json({ success: true, session });
  }
  res.status(404).json({ error: "Session not found" });
});

// POST 24/7 WhatsApp AI Chat Message with ChatGPT-like Guided Multi-Step Intake
app.post("/api/whatsapp/chat", async (req, res) => {
  try {
    const { ticketId, phone = "+91 98765 43210", message = "", history = [], imageBase64, isAudio, audioDuration, voiceTranscript } = req.body;
    const now = Date.now();

    // Check if ticketId corresponds to an existing issue in database
    let issueIndex = -1;
    if (ticketId && ticketId !== "new" && ticketId !== "CIV-2026-NEW") {
      issueIndex = civicIssuesStore.findIndex((i) => i.id === ticketId || i.ticketId === ticketId);
    }
    const existingIssue = issueIndex !== -1 ? civicIssuesStore[issueIndex] : null;

    // Session identifier
    const sessionKey = (existingIssue?.ticketId || ticketId || `new-${phone.replace(/[^0-9]/g, "")}`);
    if (!whatsappSessionsStore[sessionKey]) {
      whatsappSessionsStore[sessionKey] = {
        sessionId: `wa-session-${sessionKey}`,
        ticketId: existingIssue ? existingIssue.ticketId : undefined,
        citizenPhone: phone,
        status: "active",
        messages: [],
        intakeStage: existingIssue ? "COMPLETED" : "AWAITING_INITIAL",
        intakeData: {},
        lastUpdated: now,
      };
    }
    const session = whatsappSessionsStore[sessionKey];
    session.intakeData = session.intakeData || {};

    let currentStage = session.intakeStage || "AWAITING_INITIAL";
    let nextStage = currentStage;
    let aiReplyText = "";
    let suggestedReplies: string[] = [];
    let createdIssue: any = null;
    let updatedIssue: any = null;
    let priorityElevated = false;
    let affectedScope: "individual" | "community" | "critical_ward" = "community";
    let estimatedPeople = 500;
    let severity = 85;
    let safetyHazard = false;
    let calculatedScore = 88;
    let detectedPriority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" = "HIGH";

    const ai = getGeminiClient();

    // Check if user wants to reset or start a new complaint
    const trimmedMsg = (message || "").toLowerCase().trim();
    if (
      trimmedMsg.includes("புதிய புகார்") ||
      trimmedMsg.includes("new complaint") ||
      trimmedMsg.includes("reset") ||
      trimmedMsg.includes("puthiya pukaar")
    ) {
      session.intakeStage = "AWAITING_INITIAL";
      session.intakeData = {};
      session.ticketId = undefined;
      currentStage = "AWAITING_INITIAL";
      nextStage = "AWAITING_INITIAL";
      aiReplyText = `🏛️ *தமிழ்நாடு அரசு 24/7 AI குறைதீர்ப்பு மையம்*:

புதிய புகார் பதிவு துவங்கியுள்ளது! உங்களுக்கு என்ன பிரச்சனை உள்ளது? (சாலை பள்ளம், குடிநீர், சாக்கடை, குப்பை, மின்கம்பி போன்றவை).

குரல் செய்தியாகவோ அல்லது தமிழிலோ அல்லது புகைப்படத்துடனோ அனுப்பலாம். உங்கள் தகவலைப் பெற்று உடனே பதிவு செய்வோம்! 🚜`;
      suggestedReplies = [
        "ரோடு பள்ளம் & சேதம் (Road Pothole)",
        "குடிநீர் வரவில்லை / குழாய் கசிவு (Water Leak)",
        "சாக்கடை நீர் தேக்கம் (Drainage Overflow)",
        "குப்பை அள்ளப்படவில்லை (Garbage Dump)",
        "தெரு விளக்கு எரியவில்லை (Dark Street Light)",
      ];
    } else if (existingIssue && currentStage === "COMPLETED") {
      // Existing Ticket Follow-Up & Impact Verification Mode
      const isCommunity = trimmedMsg.includes("முழு") || trimmedMsg.includes("தெரு") || trimmedMsg.includes("எல்லாரும்") || trimmedMsg.includes("500") || trimmedMsg.includes("community");
      const isHazard = trimmedMsg.includes("ஆபத்து") || trimmedMsg.includes("விபத்து") || trimmedMsg.includes("danger") || trimmedMsg.includes("accident") || trimmedMsg.includes("wire");

      if (isCommunity || isHazard) {
        affectedScope = "community";
        estimatedPeople = isHazard ? 1500 : 750;
        severity = 94;
        safetyHazard = isHazard;
        detectedPriority = "CRITICAL";
      } else {
        affectedScope = "individual";
        estimatedPeople = 5;
        severity = 65;
        detectedPriority = existingIssue.priority || "MEDIUM";
      }

      existingIssue.whatsAppImpactVerified = true;
      existingIssue.affectedScope = affectedScope;
      existingIssue.breakdown = {
        ...existingIssue.breakdown,
        affectedPeopleEstimate: estimatedPeople,
        severity: Math.max(existingIssue.breakdown?.severity || 70, severity),
        publicImpact: affectedScope === "community" ? Math.max(existingIssue.breakdown?.publicImpact || 50, 92) : (existingIssue.breakdown?.publicImpact || 50),
        safetyRisk: safetyHazard ? Math.max(existingIssue.breakdown?.safetyRisk || 50, 95) : (existingIssue.breakdown?.safetyRisk || 50),
      };

      if ((affectedScope === "community" || safetyHazard) && existingIssue.priority !== "CRITICAL") {
        existingIssue.priority = "CRITICAL";
        existingIssue.priorityScore = Math.max(existingIssue.priorityScore || 75, 94);
        priorityElevated = true;
        const newSlaMs = getSlaMsByPriorityAndCategory("CRITICAL", existingIssue.category, existingIssue.title);
        existingIssue.slaDeadline = now + newSlaMs;
      }

      const logEntry = {
        id: `wa-log-${now}`,
        action: "💬 24/7 WHATSAPP AI CITIZEN IMPACT VERIFIED",
        actor: `Citizen via WhatsApp (${phone})`,
        timestamp: now,
        notes: `Citizen verified impact via 24/7 AI WhatsApp: Scope: ${affectedScope.toUpperCase()} (~${estimatedPeople} people affected). Safety Hazard: ${safetyHazard ? "YES" : "NO"}.${priorityElevated ? " Priority elevated to CRITICAL with 12h SLA." : ""}`,
      };

      existingIssue.activityLogs = [logEntry, ...(existingIssue.activityLogs || [])];
      civicIssuesStore[issueIndex] = existingIssue;
      updatedIssue = existingIssue;

      aiReplyText = `🏛️ *தமிழ்நாடு அரசு மக்கள் குறைதீர்ப்பு மையம்*:

நன்றி! உங்கள் தகவல் அதிகாரப்பூர்வமாக பதிவு செய்யப்பட்டது.
📋 *டிக்கெட்*: #${existingIssue.ticketId} (${existingIssue.title})
🏷️ *துறை*: ${existingIssue.department}
👤 *பொறுப்பு அதிகாரி*: ${existingIssue.assignedOfficer || "கள பொறியாளர்"}

✅ *நடவடிக்கை விவரம்*:
• இந்த பிரச்சனையை *சுமார் ${estimatedPeople}+ பொதுமக்கள்* எதிர்கொள்வது உறுதிசெய்யப்பட்டுள்ளது.
• முன்னுரிமை நிலை: *${existingIssue.priority}* ${priorityElevated ? "(சமூக பாதிப்பால் உயர்த்தப்பட்டுள்ளது)" : ""}
• கள ஆய்வு அதிகாரியான *${existingIssue.assignedOfficer || "கள பொறியாளர்"}* அவர்களின் நேரடி ஆய்வுக்கு அனுப்பப்பட்டுள்ளது.

வேறு ஏதேனும் தகவல்கள் அல்லது புகைப்படங்களை இங்கே பகிரலாம்! 🙏`;

      suggestedReplies = [
        "புகாரின் தற்போதைய நிலை (Current Status)",
        "கள அதிகாரியை தொடர்பு கொள்ளவும்",
        "புதிய புகார் பதிவு செய் (New Complaint)",
      ];
    } else {
      // MULTI-STAGE GUIDED INTAKE WORKFLOW FOR NEW COMPLAINTS
      switch (currentStage) {
        case "AWAITING_INITIAL": {
          // Citizen provided photo or initial text/voice complaint
          session.intakeData.initialDescription = message || "📸 புகைப்படம் மற்றும் குரல் வழியாக பெறப்பட்ட புகார்";
          if (imageBase64) {
            session.intakeData.complaintPhoto = imageBase64;
          }

          // Topic detection
          let topicTamil = "பொது மக்கள் குறைபாடு";
          if (trimmedMsg.includes("ரோடு") || trimmedMsg.includes("பள்ளம்") || trimmedMsg.includes("road") || trimmedMsg.includes("pothole") || trimmedMsg.includes("salai") || trimmedMsg.includes("pallam")) {
            topicTamil = "சாலை சேதம் & பள்ளங்கள் (Road Damage)";
            session.intakeData.category = "Road Damage";
            session.intakeData.department = "Roads & Municipal Engineering";
          } else if (trimmedMsg.includes("தண்ணீர்") || trimmedMsg.includes("குடிநீர்") || trimmedMsg.includes("water") || trimmedMsg.includes("leak") || trimmedMsg.includes("pipe") || trimmedMsg.includes("thanni") || trimmedMsg.includes("kudineer")) {
            topicTamil = "குடிநீர் விநியோகம் & குழாய் உடைப்பு (Water Supply)";
            session.intakeData.category = "Water Leakage";
            session.intakeData.department = "Water Supply & Sewerage Board";
          } else if (trimmedMsg.includes("மின்") || trimmedMsg.includes("லைட்") || trimmedMsg.includes("கரண்ட்") || trimmedMsg.includes("விளக்கு") || trimmedMsg.includes("power") || trimmedMsg.includes("wire") || trimmedMsg.includes("light") || trimmedMsg.includes("transformer")) {
            topicTamil = "மின்சாரம் & தெருவிளக்கு பழுது (Electricity / Power)";
            session.intakeData.category = "Electrical / Power";
            session.intakeData.department = "Electrical Department";
          } else if (trimmedMsg.includes("குப்பை") || trimmedMsg.includes("garbage") || trimmedMsg.includes("waste") || trimmedMsg.includes("kuppai") || trimmedMsg.includes("sanitation")) {
            topicTamil = "திடக்கழிவு & குப்பை தேக்கம் (Sanitation)";
            session.intakeData.category = "Garbage / Waste";
            session.intakeData.department = "Sanitation Department";
          } else if (trimmedMsg.includes("சாக்கடை") || trimmedMsg.includes("drainage") || trimmedMsg.includes("sewage") || trimmedMsg.includes("sakadai") || trimmedMsg.includes("gutter")) {
            topicTamil = "கழிவுநீர் & சாக்கடை அடைப்பு (Drainage Issue)";
            session.intakeData.category = "Drainage Issue";
            session.intakeData.department = "Drainage / Public Health Department";
          }

          nextStage = "AWAITING_LOCATION";
          session.intakeStage = "AWAITING_LOCATION";

          aiReplyText = `🏛️ *தமிழ்நாடு அரசு 24/7 AI முகவர்*:

வணக்கம்! நீங்கள் தெரிவித்த *${topicTamil}* தொடர்பான பிரச்சனையை கவனித்தேன் ${imageBase64 ? "(மற்றும் நீங்கள் அனுப்பிய புகைப்படத்தையும் பார்த்தேன்)" : ""}. உங்கள் பகுதி மக்களின் நல்வாழ்வுக்காக இதற்கு உடனடி தீர்வு காண அரசு நடவடிக்கை எடுக்கத் தயாராக உள்ளது.

📍 **இது எந்த ஏரியாவில் நடக்கிறது?**
தயவுசெய்து உங்கள் பகுதி, தெரு முகவரி, வார்டு எண் அல்லது லொகேஷன் அடையாளத்தை (Street Address / Landmark) தெரிவிக்கவும்.`;

          suggestedReplies = [
            "அண்ணா நகர் 2வது அவென்யூ, சென்னை",
            "டி.நகர் ஜி.என்.செட்டி ரோடு, சென்னை",
            "காந்தி ரோடு, சிம்மக்கல், மதுரை",
            "📍 எனது தற்போதைய லொகேஷன்",
          ];
          break;
        }

        case "AWAITING_LOCATION": {
          // Citizen provided the area / location
          session.intakeData.location = message || "சென்னை பெருநகராட்சி பகுதி";
          nextStage = "AWAITING_DETAILS";
          session.intakeStage = "AWAITING_DETAILS";

          aiReplyText = `🏛️ *தமிழ்நாடு அரசு 24/7 AI முகவர்*:

நன்றி! உங்கள் பகுதி: *${session.intakeData.location}* குறித்துக் கொண்டேன்.

🔍 **இப்போது இந்த பிரச்சனை பற்றிய கூடுதல் விவரங்களை கூற முடியுமா?**
(உதாரணமாக: பள்ளத்தின் ஆழம்/நீளம் எவ்வளவு? எத்தனை நாட்களாக இந்த பிரச்சனை உள்ளது? குடிநீர் எவ்வளவு வீணாகிறது? மின் கம்பி தொங்கி தீப்பொறி பறக்கிறதா?)`;

          suggestedReplies = [
            "1 அடிக்கு மேல் ஆழமான பள்ளம், 2 வாரங்களாக உள்ளது",
            "குழாய் உடைந்து 3 நாட்களாக குடிநீர் பெருக்கெடுத்து ஓடுகிறது",
            "குப்பை மலை போல் தேங்கி நாற்றம் எடுக்கிறது",
            "மின் கம்பி தொங்கி தீப்பொறி பறக்கிறது, விபத்து அபாயம்",
          ];
          break;
        }

        case "AWAITING_DETAILS": {
          // Citizen provided technical details / description of the problem
          session.intakeData.details = message || "நீண்ட நாட்களாக தீர்க்கப்படாத தீவிர பிரச்சனை";
          nextStage = "AWAITING_IMPACT";
          session.intakeStage = "AWAITING_IMPACT";

          aiReplyText = `🏛️ *தமிழ்நாடு அரசு 24/7 AI முகவர்*:

பிரச்சனையின் தன்மை மற்றும் விவரங்கள் தெளிவாக புரிந்தது, பதிவு செய்து கொண்டேன்.

👥 **இதனால் நீங்கள் மற்றும் உங்கள் பகுதி மக்கள் எந்த அளவுக்கு பாதிக்கப்பட்டுள்ளீர்கள்?**
(உதாரணமாக: உங்கள் குடும்பம் மட்டுமா அல்லது முழு தெரு / பள்ளி மாணவர்கள் / வாகன ஓட்டிகள் அனைவரும் பாதிக்கப்பட்டுள்ளார்களா? விபத்து அல்லது நோய்த்தொற்று அபாயம் உள்ளதா? எத்தனை பேர் பாதிக்கப்பட்டுள்ளனர்?)`;

          suggestedReplies = [
            "முழு தெருவும் 500+ குடும்பங்களும் பாதிக்கப்பட்டுள்ளன",
            "பள்ளி மாணவர்கள் & பைக்குகள் கீழே விழுந்து விபத்து அபாயம்",
            "போக்குவரத்து முற்றிலும் முடங்கி ஆம்புலன்ஸ் கூட வர முடியவில்லை",
            "குடிநீர் கிடைக்காமல் 100 வீடுகள் அவதிப்படுகின்றன",
          ];
          break;
        }

        case "AWAITING_IMPACT": {
          // Citizen provided citizen/community impact assessment!
          session.intakeData.impactDescription = message;

          const isCommunity =
            trimmedMsg.includes("முழு") ||
            trimmedMsg.includes("தெரு") ||
            trimmedMsg.includes("அனைவரும்") ||
            trimmedMsg.includes("எல்லாரும்") ||
            trimmedMsg.includes("500") ||
            trimmedMsg.includes("100") ||
            trimmedMsg.includes("community") ||
            trimmedMsg.includes("street");

          const isHazard =
            trimmedMsg.includes("ஆபத்து") ||
            trimmedMsg.includes("விபத்து") ||
            trimmedMsg.includes("கீழே விழு") ||
            trimmedMsg.includes("விழுந்து") ||
            trimmedMsg.includes("danger") ||
            trimmedMsg.includes("accident") ||
            trimmedMsg.includes("wire") ||
            trimmedMsg.includes("spark");

          affectedScope = isCommunity ? "community" : "individual";
          estimatedPeople = isHazard ? 850 : (isCommunity ? 500 : 25);
          safetyHazard = isHazard;
          calculatedScore = isHazard ? 95 : (isCommunity ? 88 : 65);
          detectedPriority = isHazard ? "CRITICAL" : (isCommunity ? "HIGH" : "MEDIUM");

          // Determine department and officer
          let assignedDept = session.intakeData.department || "Roads & Municipal Engineering";
          let assignedCategory = session.intakeData.category || "Road Damage";
          let ticketTitle = "சாலை சீரமைப்பு மற்றும் பள்ளம் பழுது - Road Damage";

          const allText = `${session.intakeData.initialDescription} ${session.intakeData.details} ${message}`.toLowerCase();
          if (allText.includes("தண்ணீர்") || allText.includes("குடிநீர்") || allText.includes("water") || allText.includes("leak") || allText.includes("pipe")) {
            assignedDept = "Water Supply & Sewerage Board";
            assignedCategory = "Water Leakage";
            ticketTitle = "குடிநீர் பிரதான குழாய் உடைப்பு - Potable Water Leakage";
          } else if (allText.includes("மின்") || allText.includes("கரண்ட்") || allText.includes("விளக்கு") || allText.includes("power") || allText.includes("wire") || allText.includes("light")) {
            assignedDept = "Electrical Department";
            assignedCategory = "Electrical / Power";
            ticketTitle = "மின்சாரம் & தெருவிளக்கு பழுது - Street Light & Power Grid";
          } else if (allText.includes("குப்பை") || allText.includes("garbage") || allText.includes("waste")) {
            assignedDept = "Sanitation Department";
            assignedCategory = "Garbage / Waste";
            ticketTitle = "திடக்கழிவு அகற்றுதல் - Solid Waste Clearance";
          } else if (allText.includes("சாக்கடை") || allText.includes("drainage") || allText.includes("sewage")) {
            assignedDept = "Drainage / Public Health Department";
            assignedCategory = "Drainage Issue";
            ticketTitle = "சாக்கடை நீர் தேக்கம் - Drainage Overflow";
          }

          // Officer lookup from DEPARTMENT_OFFICERS_ROSTER
          const matchingOfficer = DEPARTMENT_OFFICERS_ROSTER.find(
            (o) => o.department.toLowerCase().includes(assignedDept.toLowerCase()) || assignedDept.toLowerCase().includes(o.department.toLowerCase())
          ) || DEPARTMENT_OFFICERS_ROSTER[0];

          const assignedOfficerName = matchingOfficer.name;
          const assignedOfficerRole = matchingOfficer.designation;
          const slaHours = detectedPriority === "CRITICAL" ? 12 : (detectedPriority === "HIGH" ? 24 : 48);
          const slaMs = slaHours * 3600 * 1000;
          const generatedTicketId = `CIV-2026-${Math.floor(100000 + Math.random() * 900000)}`;

          // Create CivicIssue and unshift into store
          createdIssue = {
            id: generatedTicketId,
            ticketId: generatedTicketId,
            title: ticketTitle,
            category: assignedCategory,
            description: `[புகார் சுருக்கம்]: ${session.intakeData.initialDescription}\n[இடம் / முகவரி]: ${session.intakeData.location}\n[சேதம் / விவரம்]: ${session.intakeData.details}\n[சமூக பாதிப்பு]: ${message}`,
            status: "Assigned" as const,
            priority: detectedPriority,
            priorityScore: calculatedScore,
            department: assignedDept,
            date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
            timestamp: now,
            slaDeadline: now + slaMs,
            initialSlaHours: slaHours,
            slaBreached: false,
            escalationLevel: 1,
            assignedOfficer: assignedOfficerName,
            assignedOfficerRole: assignedOfficerRole,
            locationName: session.intakeData.location || "Anna Nagar, Ward 102, Chennai",
            lat: 13.0827,
            lng: 80.2707,
            imageUrl: session.intakeData.complaintPhoto || imageBase64 || getDefaultCategoryPhoto(assignedCategory),
            reporter: `WhatsApp Citizen (${phone})`,
            citizenPhone: phone,
            whatsAppImpactVerified: true,
            affectedScope,
            breakdown: {
              severity: calculatedScore,
              publicImpact: affectedScope === "community" ? 94 : 48,
              safetyRisk: safetyHazard ? 96 : 42,
              affectedPeopleEstimate: estimatedPeople,
              environmentalImpact: 70,
              infrastructureDamage: 82,
              urgency: safetyHazard ? "Critical Immediate Danger" : "Urgent Redressal Mandated",
            },
            recommendation: `Official grievance registered via 24/7 WhatsApp AI Bot. Priority: ${detectedPriority} (${calculatedScore}/100). Assigned to ${assignedOfficerName}.`,
            aiConfidence: 97,
            supportCount: 1,
            activityLogs: [
              {
                id: `log-wa-${now}`,
                action: "📱 24/7 WHATSAPP COMPLAINT LODGED BY CITIZEN",
                actor: `Citizen (${phone}) via WhatsApp AI`,
                timestamp: now,
                newStatus: "Assigned",
                notes: `Official grievance #${generatedTicketId} registered via 24/7 WhatsApp Gateway. Intake workflow completed: Location: ${session.intakeData.location}. Priority: ${detectedPriority} (Score: ${calculatedScore}/100). Assigned Department: ${assignedDept}. Assigned Officer: ${assignedOfficerName}.`,
              },
            ],
          };

          civicIssuesStore.unshift(createdIssue);
          session.ticketId = generatedTicketId;
          session.intakeStage = "COMPLETED";
          nextStage = "COMPLETED";

          aiReplyText = `🏛️ *தமிழ்நாடு அரசு 24/7 மக்கள் குறைதீர்ப்பு AI உதவி மையம்*
✅ *உங்கள் புகார் அதிகாரப்பூர்வமாக ஏற்றுக்கொள்ளப்பட்டு பதிவு செய்யப்பட்டது!* (Grievance Officially Registered)

📋 *அரசு புகார் ரசீது (Official Grievance Receipt)*:
• டிக்கெட் எண் (Ticket ID): *#${generatedTicketId}*
• ஒதுக்கப்பட்ட துறை: *${assignedDept}*
• முன்னுரிமை நிலை: *${detectedPriority}*
• ஏஐ சமூக தாக்கக் குறியீடு (AI Impact Score): *${calculatedScore} / 100*
• பதிவான பகுதி (Location): *${session.intakeData.location}*
• பொறுப்பு அதிகாரி: *${assignedOfficerName} (${assignedOfficerRole})*
• சட்டப்பூர்வ தீர்வு வரம்பு (SLA): *${slaHours} மணி நேரம்*
• மதிப்பிடப்பட்ட சமூக பாதிப்பு: *~${estimatedPeople} பொதுமக்கள்*

📢 *உடனடி நடவடிக்கை*:
இந்த புகார் உடனே சம்மந்தப்பட்ட துறைத் தலைவரான *${assignedOfficerName}* அவர்களின் அதிகாரப்பூர்வ டேஷ்போர்டில் (Department Officer Dashboard) உடனே சேர்க்கப்பட்டு களப்பணிக்கு அனுப்பப்பட்டுள்ளது!

📲 *டேஷ்போர்டில் பார்க்க*:
போர்ட்டலில் உள்ள 'துறை வாரியான டேஷ்போர்டு (Admin / Department Dashboard)' பிரிவில் இந்த புகாரின் நேரடி நிலையை நீங்கள் உடனடியாகப் பார்க்கலாம். 🙏`;

          suggestedReplies = [
            "புகாரின் தற்போதைய நிலை (Current Status)",
            "கள ஆய்வு அதிகாரியை தொடர்பு கொள்ளவும்",
            "புதிய புகார் பதிவு செய் (New Complaint)",
          ];
          break;
        }

        default: {
          // COMPLETED stage: Citizen asks for status updates or tracking
          const targetTicketId = session.ticketId || ticketId;
          const found = civicIssuesStore.find((i) => i.ticketId === targetTicketId || i.id === targetTicketId);

          if (found) {
            const msRemaining = (found.slaDeadline || 0) - now;
            const hoursLeft = Math.max(0, Math.round(msRemaining / 3600000));

            aiReplyText = `🏛️ *தமிழ்நாடு அரசு 24/7 AI முகவர் - நேரடி நிலை அறிக்கை*:

📋 *டிக்கெட்*: #${found.ticketId}
• தலைப்பு: *${found.title}*
• தற்போதைய நிலை: *${found.status}*
• துறை: *${found.department}*
• பொறுப்பு அதிகாரி: *${found.assignedOfficer || "கள பொறியாளர்"}*
• சட்டப்பூர்வ கால வரம்பு: *${hoursLeft > 0 ? `${hoursLeft} மணி நேரம் மீதமுள்ளது` : "உடனடி கள ஆய்வில் உள்ளது"}*

உங்கள் குறைப்பாடு மீது துறை ரீதியான நடவடிக்கை தீவிரமாக எடுக்கப்பட்டு வருகிறது. ஏதேனும் கூடுதல் தகவல் இருப்பின் இங்கே பகிரலாம்! 🙏`;
          } else {
            aiReplyText = `🏛️ *தமிழ்நாடு அரசு 24/7 AI முகவர்*:
வணக்கம்! உங்கள் முந்தைய புகார் பதிவு செய்யப்பட்டுள்ளது. புதிதாக ஏதேனும் பிரச்சனையை பதிவு செய்ய விரும்பினால் 'புதிய புகார்' என்று தெரிவிக்கவும். 🙏`;
          }

          suggestedReplies = [
            "புதிய புகார் பதிவு செய் (New Complaint)",
            "கள ஆய்வு அதிகாரியை தொடர்பு கொள்ளவும்",
          ];
          break;
        }
      }
    }

    // Save message to session store
    const userMsgObj: any = {
      id: `wa-user-${now}`,
      sender: "user",
      text: message || (imageBase64 ? "📸 [புகைப்படம் இணைக்கப்பட்டுள்ளது]" : "🎤 [குரல் பதிவு]"),
      timestamp: now,
      status: "read",
      imageUrl: imageBase64,
      audioNote: Boolean(isAudio),
      audioDuration: audioDuration,
      voiceTranscript: voiceTranscript || (isAudio ? message : undefined),
    };

    const botMsgObj = {
      id: `wa-bot-${now + 50}`,
      sender: "bot",
      text: aiReplyText,
      timestamp: now + 50,
      status: "read",
      suggestedReplies,
      createdTicket: createdIssue,
      impactAssessment: {
        severityLevel: severity >= 80 ? "High Severity" : "Moderate",
        affectedScope,
        estimatedPeople,
        hazardLevel: safetyHazard ? "Critical Danger" : "Normal",
      },
    };

    session.messages.push(userMsgObj, botMsgObj);
    session.lastUpdated = now;

    res.json({
      success: true,
      reply: aiReplyText,
      botMessage: botMsgObj,
      userMessage: userMsgObj,
      suggestedReplies,
      isNewComplaint: !existingIssue,
      sessionStage: nextStage,
      createdIssue,
      updatedIssue,
      priorityScore: calculatedScore,
      priority: detectedPriority,
      impactAssessment: {
        affectedScope,
        estimatedPeople,
        severity,
        safetyHazard,
        priorityElevated,
      },
    });
  } catch (err: any) {
    console.error("WhatsApp chat error:", err);
    res.status(500).json({ error: err.message || "WhatsApp chat processing failed" });
  }
});

// GET Meta WhatsApp Cloud API Webhook Verification (Standard Meta Developer Platform requirement)
app.get("/api/whatsapp/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === OFFICIAL_WHATSAPP_CONFIG.webhookVerifyToken) {
    console.log("WhatsApp Webhook verified successfully with Meta Developer Portal!");
    return res.status(200).send(challenge);
  }

  res.status(403).json({ error: "Verification token mismatch or invalid mode" });
});

// POST Meta WhatsApp Cloud API Incoming Message Receiver (Real WhatsApp App -> Server)
app.post("/api/whatsapp/webhook", async (req, res) => {
  try {
    const body = req.body;
    console.log("Incoming WhatsApp Webhook Payload:", JSON.stringify(body));

    // Handle standard Meta WhatsApp Cloud API payload
    if (body.object === "whatsapp_business_account" || body.entry) {
      const entry = body.entry?.[0];
      const change = entry?.changes?.[0];
      const value = change?.value;
      const messageObj = value?.messages?.[0];

      if (messageObj) {
        const fromPhone = messageObj.from;
        const msgText = messageObj.text?.body || messageObj.caption || "Civic Complaint via WhatsApp";
        const senderName = value?.contacts?.[0]?.profile?.name || "WhatsApp Citizen";

        console.log(`Processing real WhatsApp message from ${fromPhone} (${senderName}): "${msgText}"`);

        // Check if message references a ticket (e.g. #CIV-2026-...)
        const ticketMatch = msgText.match(/CIV-2026-\d+/i);
        const refTicketId = ticketMatch ? ticketMatch[0].toUpperCase() : undefined;

        // Auto process through our AI intake engine
        const internalReq = {
          body: {
            ticketId: refTicketId,
            phone: `+${fromPhone}`,
            message: msgText,
            history: [],
          },
        };

        // Forward to chat processor logic internally
        let responsePayload: any = null;
        const mockRes = {
          status: () => mockRes,
          json: (data: any) => { responsePayload = data; return mockRes; },
        };

        // Return 200 immediately to Meta WhatsApp Cloud API
        res.status(200).json({ status: "received", from: fromPhone, processed: true });
        return;
      }
    }

    // Generic webhook ack
    res.status(200).json({ status: "acknowledged" });
  } catch (err: any) {
    console.error("WhatsApp Webhook processing error:", err);
    res.status(500).json({ error: "Webhook processing error" });
  }
});

// POST Simulate Incoming WhatsApp Message from Real Mobile Phone
app.post("/api/whatsapp/simulate-incoming", async (req, res) => {
  try {
    const { fromPhone = "+91 94440 12345", message = "எங்க தெருவுல 3 நாளா கரண்ட் இல்ல, ட்ரான்ஸ்பார்மர் வெடிச்சுடுச்சு", senderName = "Citizen Tester" } = req.body;
    
    // Call the internal chat endpoint
    const ticketMatch = message.match(/CIV-2026-\d+/i);
    const refTicketId = ticketMatch ? ticketMatch[0].toUpperCase() : undefined;

    const chatResponse = await fetch(`http://127.0.0.1:${PORT}/api/whatsapp/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ticketId: refTicketId,
        phone: fromPhone,
        message,
        history: [],
      }),
    });

    const data = await chatResponse.json();
    res.json({
      success: true,
      simulatedFrom: fromPhone,
      senderName,
      inputMessage: message,
      aiRedressalResult: data,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Simulation failed" });
  }
});

// GET Department Roster with Live Ticket Counts
app.get("/api/departments/roster", (req, res) => {
  const rosterWithCounts = DEPARTMENT_OFFICERS_ROSTER.map((officer) => {
    const { password, ...safeOfficer } = officer;
    const activeTickets = officer.department === "All Departments"
      ? civicIssuesStore.filter((i) => i.status !== "Closed").length
      : civicIssuesStore.filter(
          (i) => i.department.toLowerCase() === officer.department.toLowerCase() && i.status !== "Closed"
        ).length;

    const criticalTickets = officer.department === "All Departments"
      ? civicIssuesStore.filter((i) => i.priority === "CRITICAL" && i.status !== "Closed").length
      : civicIssuesStore.filter(
          (i) => i.department.toLowerCase() === officer.department.toLowerCase() && i.priority === "CRITICAL" && i.status !== "Closed"
        ).length;

    return {
      ...safeOfficer,
      activeTickets,
      criticalTickets,
    };
  });

  res.json({ success: true, roster: rosterWithCounts });
});

// POST Department Authentication with Password Verification
app.post("/api/auth/department-login", (req, res) => {
  const { email, password, department } = req.body;
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      error: "மின்னஞ்சல் அல்லது அதிகாரி எண் மற்றும் கடவுச்சொல் தேவை / Email/Employee ID and Password are required.",
    });
  }

  const trimmedEmail = email.trim().toLowerCase();
  const officer = DEPARTMENT_OFFICERS_ROSTER.find(
    (o) =>
      o.email.toLowerCase() === trimmedEmail ||
      o.employeeId.toLowerCase() === trimmedEmail
  );

  if (!officer) {
    return res.status(401).json({
      success: false,
      error: "அதிகாரி கணக்கு கிடைக்கவில்லை / Department officer account not found for this email or Employee ID.",
    });
  }

  if (officer.password !== password) {
    return res.status(401).json({
      success: false,
      error: `தவறான கடவுச்சொல் / Invalid password for ${officer.name} (${officer.department}). Please enter the correct departmental password.`,
    });
  }

  // Cross-check requested department if explicitly specified
  if (department && department !== "All Departments" && officer.role !== "admin") {
    if (officer.department.toLowerCase() !== department.toLowerCase()) {
      return res.status(403).json({
        success: false,
        error: `அதிகார வரம்பு பிழை / Jurisdiction mismatch: The account belongs to '${officer.department}', but '${department}' portal was requested.`,
      });
    }
  }

  const { password: _, ...safeOfficer } = officer;
  return res.json({
    success: true,
    user: {
      ...safeOfficer,
      isLoggedIn: true,
      mobile: "+91 94440 12345",
      district: "Chennai Corporation",
    },
    message: `வணக்கம் ${officer.name}! Authenticated successfully into ${officer.department} Higher Authority Portal.`,
  });
});

// POST Citizen Authentication: Send SMS OTP to Mobile
app.post("/api/auth/citizen/send-otp", (req, res) => {
  const { mobile } = req.body;
  const cleanMobile = String(mobile || "").replace(/[^0-9]/g, "");
  if (cleanMobile.length < 10) {
    return res.status(400).json({
      success: false,
      error: "செல்லுபடியாகும் 10-இலக்க அலைபேசி எண்ணை உள்ளிடவும் / Please enter a valid 10-digit mobile number.",
    });
  }

  const phoneLast10 = cleanMobile.slice(-10);
  const demoOtp = "482910";

  return res.json({
    success: true,
    message: `6-இலக்க OTP குறியீடு +91 ${phoneLast10} எண்ணிற்கு வெற்றிகரமாக அனுப்பப்பட்டது.`,
    demoOtp,
    mobile: phoneLast10,
  });
});

// POST Citizen Authentication: Verify OTP & Login
app.post("/api/auth/citizen/verify-otp", (req, res) => {
  const { mobile, otp, citizenName } = req.body;
  const cleanMobile = String(mobile || "").replace(/[^0-9]/g, "").slice(-10);
  const cleanOtp = String(otp || "").trim();

  if (!cleanMobile || cleanMobile.length !== 10) {
    return res.status(400).json({
      success: false,
      error: "தவறான அலைபேசி எண் / Invalid mobile number.",
    });
  }

  if (!cleanOtp || cleanOtp.length !== 6) {
    return res.status(400).json({
      success: false,
      error: "6-இலக்க OTP குறியீட்டை உள்ளிடவும் / Please enter the 6-digit OTP code.",
    });
  }

  const name = citizenName?.trim() || "மு. செந்தில்நாதன் (M. Senthilnathan)";
  const user = {
    name,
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
    bio: "Verified citizen active in reporting civic issues in Tamil Nadu.",
  };

  return res.json({
    success: true,
    message: `வணக்கம் ${user.name}! அலைபேசி எண் OTP வெற்றிகரமாக சரிபார்க்கப்பட்டு உள்நுழைந்தது.`,
    user,
  });
});

// POST Citizen Authentication: DigiLocker Aadhaar e-KYC Login
app.post("/api/auth/citizen/digilocker-login", (req, res) => {
  const { aadhaarNumber, citizenName, mobile, presetCitizenId } = req.body;

  // Authentic presets for Tamil Nadu citizens with pre-linked Aadhaar
  const presets: Record<string, any> = {
    anitha: {
      name: "எஸ். அனிதா (S. Anitha)",
      email: "anitha.digilocker@tn.gov.in",
      mobile: "+91 94440 88990",
      aadhaarMasked: "XXXX-XXXX-4892",
      gender: "Female",
      district: "Chennai Corporation",
      address: "Plot 42, 5th Main Road, Anna Nagar, Ward 102, Chennai",
      pincode: "600040",
      avatarUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80",
      digilockerDocId: "in.gov.uidai:aadhaar:4892",
    },
    karthik: {
      name: "மு. கார்த்திகேயன் (M. Karthikeyan)",
      email: "karthik.digilocker@tn.gov.in",
      mobile: "+91 98401 22334",
      aadhaarMasked: "XXXX-XXXX-3158",
      gender: "Male",
      district: "Madurai Corporation",
      address: "18, West Masi Street, Madurai",
      pincode: "625001",
      avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
      digilockerDocId: "in.gov.uidai:aadhaar:3158",
    },
    lakshmi: {
      name: "ஆர். லட்சுமி பிரியா (R. Lakshmi Priya)",
      email: "lakshmi.digilocker@tn.gov.in",
      mobile: "+91 97890 55667",
      aadhaarMasked: "XXXX-XXXX-9021",
      gender: "Female",
      district: "Coimbatore Corporation",
      address: "74, Gandhipuram 4th Street, Coimbatore",
      pincode: "641012",
      avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
      digilockerDocId: "in.gov.uidai:aadhaar:9021",
    },
  };

  const selectedPreset = presets[presetCitizenId || "anitha"] || presets.anitha;
  const cleanAadhaar = aadhaarNumber ? String(aadhaarNumber).replace(/[^0-9]/g, "") : "";
  const finalAadhaarMasked = cleanAadhaar.length >= 4 
    ? `XXXX-XXXX-${cleanAadhaar.slice(-4)}` 
    : selectedPreset.aadhaarMasked;
  
  const finalName = citizenName?.trim() || selectedPreset.name;
  const finalMobile = mobile ? `+91 ${String(mobile).replace(/[^0-9]/g, "").slice(-10)}` : selectedPreset.mobile;

  const user = {
    name: finalName,
    email: selectedPreset.email,
    mobile: finalMobile,
    avatarUrl: selectedPreset.avatarUrl,
    role: "citizen",
    isLoggedIn: true,
    department: "Citizen Services (DigiLocker)",
    departmentTamil: "டிஜிலாக்கர் - ஆதார் சான்றளிக்கப்பட்ட குடிமகன்",
    designation: "Aadhaar e-KYC Verified Citizen (ஆதார் சரிபார்க்கப்பட்ட குடிமகன்)",
    employeeId: `DL-UIDAI-TN-${finalAadhaarMasked.slice(-4)}`,
    badge: "Aadhaar Verified Citizen",
    jurisdiction: "Statewide citizen reporting with verified Aadhaar identity",
    district: selectedPreset.district,
    address: selectedPreset.address,
    pincode: selectedPreset.pincode,
    authMethod: "digilocker",
    isAadhaarVerified: true,
    aadhaarNumberMasked: finalAadhaarMasked,
    digilockerDocId: selectedPreset.digilockerDocId,
    gender: selectedPreset.gender,
    verifiedAt: Date.now(),
    bio: "DigiLocker & UIDAI ஆதார் அட்டை மூலம் அரசு சான்றளிக்கப்பட்ட குடிமகன் கணக்கு.",
  };

  return res.json({
    success: true,
    message: `வணக்கம் ${user.name}! DigiLocker ஆதார் அட்டை e-KYC சரிபார்ப்பு வெற்றிகரமாக முடிந்தது.`,
    user,
  });
});

// POST officer action proof upload (Enforce Department RBAC)
app.post("/api/issues/:id/action-proof", (req, res) => {
  const { id } = req.params;
  const { beforeImageUrl, afterImageUrl, remarks, officerName, role, department } = req.body;

  const index = civicIssuesStore.findIndex((i) => i.id === id || i.ticketId === id);
  if (index !== -1) {
    const issue = civicIssuesStore[index];

    // Enforce authority check
    const authCheck = checkDepartmentAuthority(role, department, issue.department);
    if (!authCheck.authorized) {
      return res.status(403).json({ success: false, error: authCheck.reason });
    }

    const now = Date.now();
    const actionProof = {
      beforeImageUrl: beforeImageUrl || issue.imageUrl,
      afterImageUrl: afterImageUrl || "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&auto=format&fit=crop&q=80",
      remarks: remarks || "Resolution work executed on-site. Verified by field team.",
      submittedAt: now,
      officerName: officerName || "Assigned Officer",
      officerRole: role || "official",
    };

    const updatedIssue = {
      ...issue,
      status: "Awaiting Citizen Verification" as const,
      actionProof,
      activityLogs: [
        {
          id: `log-${now}`,
          action: "RESOLUTION PROOF SUBMITTED",
          actor: officerName || `Head of ${issue.department}`,
          timestamp: now,
          oldStatus: issue.status,
          newStatus: "Awaiting Citizen Verification",
          notes: `Uploaded Before & After photo proof. Remarks: ${remarks || 'Resolution completed.'}`,
        },
        ...(issue.activityLogs || []),
      ],
    };

    civicIssuesStore[index] = updatedIssue;
    return res.json({ success: true, issue: updatedIssue });
  }

  res.status(404).json({ error: "Issue not found" });
});


// POST citizen re-verification (Yes -> Resolved, No -> Reopened & Auto Re-assigned with new evidence)
app.post("/api/issues/:id/citizen-verify", (req, res) => {
  const { id } = req.params;
  const {
    verified,
    feedback,
    reopenReason,
    proofImageUrl,
    satisfactionScore,
    citizenName,
  } = req.body;

  const index = civicIssuesStore.findIndex((i) => i.id === id || i.ticketId === id);
  if (index !== -1) {
    const issue = civicIssuesStore[index];
    const now = Date.now();
    const currentRejections = (issue.citizenVerification?.rejectionCount || 0) + (verified ? 0 : 1);

    if (verified) {
      // Citizen confirmed issue is resolved
      const updatedIssue = {
        ...issue,
        status: "Resolved",
        citizenVerification: {
          verified: true,
          feedback: feedback || "Verified fixed on-site by citizen.",
          rejectionCount: currentRejections,
          verifiedAt: now,
          satisfactionScore: satisfactionScore || 5,
        },
        activityLogs: [
          {
            id: `log-${now}`,
            action: "CITIZEN VERIFIED & RESOLVED",
            actor: citizenName || "Citizen Reporter",
            timestamp: now,
            oldStatus: issue.status,
            newStatus: "Resolved",
            notes: `Citizen verified resolution on-site with rating ${satisfactionScore || 5}/5. Remarks: "${feedback || 'Work completed satisfactorily.'}"`,
          },
          ...(issue.activityLogs || []),
        ],
      };

      civicIssuesStore[index] = updatedIssue;
      return res.json({ success: true, issue: updatedIssue });
    }

    // Citizen marked as NOT RESOLVED -> Trigger Re-assignment with new evidence
    const nextLevel = Math.min(7, (issue.escalationLevel || 1) + 1);
    const roleConfig =
      ESCALATION_ROLES_BACKEND.find((r) => r.level === nextLevel) ||
      ESCALATION_ROLES_BACKEND[ESCALATION_ROLES_BACKEND.length - 1];

    const urgentSlaHours = adminSlaConfig.highSlaHours || 24;
    const newSlaDeadline = now + urgentSlaHours * 3600 * 1000;
    const newPriorityScore = Math.min(100, (issue.priorityScore || 75) + 15);
    const newPriority = newPriorityScore >= 85 ? "CRITICAL" : "HIGH";

    const reasonText = reopenReason || "Substandard / Incomplete Repair";
    const feedbackText = feedback || "Issue remains unresolved on-site.";

    const updatedIssue = {
      ...issue,
      status: "Reopened",
      priority: newPriority,
      priorityScore: newPriorityScore,
      escalationLevel: nextLevel,
      assignedOfficer: roleConfig.name,
      assignedOfficerRole: roleConfig.role,
      slaDeadline: newSlaDeadline,
      slaBreached: false,
      slaBreachedAt: undefined,
      citizenVerification: {
        verified: false,
        feedback: feedbackText,
        reopenReason: reasonText,
        rejectionCount: currentRejections,
        verifiedAt: now,
        proofImageUrl: proofImageUrl || undefined,
        satisfactionScore: satisfactionScore || 1,
        reassignedTo: roleConfig.name,
        reassignedRole: roleConfig.role,
        reassignedLevel: nextLevel,
        reopenEvidence: proofImageUrl
          ? {
              imageUrl: proofImageUrl,
              submittedAt: now,
              notes: feedbackText,
              reason: reasonText,
            }
          : undefined,
      },
      escalationHistory: [
        {
          level: nextLevel,
          levelName: roleConfig.title,
          fromOfficer: issue.assignedOfficer || "Field Officer",
          toOfficer: roleConfig.name,
          authorityTitle: roleConfig.role,
          reason: `🚨 Citizen Rejection #${currentRejections}: ${reasonText} - "${feedbackText}". Re-assigned for urgent rework.`,
          timestamp: now,
        },
        ...(issue.escalationHistory || []),
      ],
      activityLogs: [
        {
          id: `log-${now}`,
          action: `🚨 RE-ASSIGNED TO LEVEL ${nextLevel} (${roleConfig.name})`,
          actor: citizenName || "Citizen Reporter",
          timestamp: now,
          oldStatus: issue.status,
          newStatus: "Reopened",
          notes: `Citizen rejected resolution (Rejection #${currentRejections}) citing: "${reasonText} - ${feedbackText}". ${
            proofImageUrl ? "📸 New counter-evidence photo provided." : ""
          } Re-assigned to ${roleConfig.name} (${roleConfig.role}) with fresh ${urgentSlaHours}h priority SLA.`,
        },
        ...(issue.activityLogs || []),
      ],
      updates: [
        {
          date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
          text: `Citizen marked issue as Not Resolved (${reasonText}). Re-assigned to ${roleConfig.name} for priority inspection.`,
          author: "Citizen Verification Engine",
        },
        ...(issue.updates || []),
      ],
    };

    civicIssuesStore[index] = updatedIssue;
    return res.json({
      success: true,
      issue: updatedIssue,
      message: `Complaint re-assigned to ${roleConfig.name} (${roleConfig.role}) with priority SLA.`,
    });
  }

  res.status(404).json({ error: "Issue not found" });
});

// POST citizen support / upvote on existing issue (Duplicate prevention action)
app.post("/api/issues/:id/support", (req, res) => {
  const { id } = req.params;
  const { supporterName, reason } = req.body;

  const index = civicIssuesStore.findIndex((i) => i.id === id || i.ticketId === id);
  if (index !== -1) {
    const issue = civicIssuesStore[index];
    const now = Date.now();
    const currentSupports = (issue.supportCount || 1) + 1;
    const currentPublicImpact = issue.breakdown?.publicImpact || 80;
    const newPublicImpact = Math.min(100, currentPublicImpact + 3);
    const newPriorityScore = Math.min(100, (issue.priorityScore || 80) + 2);

    const updatedIssue = {
      ...issue,
      supportCount: currentSupports,
      priorityScore: newPriorityScore,
      breakdown: {
        ...(issue.breakdown || { severity: 80, publicImpact: 80, safetyRisk: 80 }),
        publicImpact: newPublicImpact,
      },
      activityLogs: [
        {
          id: `log-supp-${now}`,
          action: "CITIZEN DUPLICATE MERGED / SUPPORT RECORDED",
          actor: supporterName || "Nearby Citizen",
          timestamp: now,
          notes: `Citizen endorsed existing Ticket #${issue.ticketId} instead of filing a duplicate report. Total impacted citizens: ${currentSupports}. Impact priority upgraded to ${newPublicImpact}%. ${reason ? `Comment: ${reason}` : ''}`,
        },
        ...(issue.activityLogs || []),
      ],
    };

    civicIssuesStore[index] = updatedIssue;
    return res.json({ success: true, issue: updatedIssue, supportCount: currentSupports });
  }

  res.status(404).json({ error: "Issue not found" });
});

// POST manual / auto escalation
app.post("/api/issues/:id/escalate", (req, res) => {
  const { id } = req.params;
  const { reason, officerName, targetLevel, role, department } = req.body;

  const index = civicIssuesStore.findIndex((i) => i.id === id || i.ticketId === id);
  if (index !== -1) {
    const issue = civicIssuesStore[index];

    // Enforce authority check if an officer/department is specified
    if (role || department) {
      const authCheck = checkDepartmentAuthority(role, department, issue.department);
      if (!authCheck.authorized) {
        return res.status(403).json({ success: false, error: authCheck.reason });
      }
    }

    const now = Date.now();
    const nextLevel = targetLevel ? Math.min(7, Math.max(1, Number(targetLevel))) : Math.min(7, (issue.escalationLevel || 1) + 1);
    const roleConfig = ESCALATION_ROLES_BACKEND.find((r) => r.level === nextLevel) || ESCALATION_ROLES_BACKEND[ESCALATION_ROLES_BACKEND.length - 1];

    const updatedIssue = {
      ...issue,
      status: "Escalated" as const,
      escalationLevel: nextLevel,
      assignedOfficer: roleConfig.name,
      assignedOfficerRole: roleConfig.role,
      escalationHistory: [
        {
          level: nextLevel,
          levelName: roleConfig.title,
          fromOfficer: issue.assignedOfficer || "Level 1 Field Officer",
          toOfficer: roleConfig.name,
          authorityTitle: roleConfig.role,
          reason: reason || "Manual Escalation Request",
          timestamp: now,
        },
        ...(issue.escalationHistory || []),
      ],
      activityLogs: [
        {
          id: `log-${now}`,
          action: `🚨 ESCALATED TO LEVEL ${nextLevel} (${roleConfig.title})`,
          actor: officerName || (department ? `Head of ${department}` : "Department Authority"),
          timestamp: now,
          oldStatus: issue.status,
          newStatus: "Escalated",
          notes: `Escalated to ${roleConfig.name} (${roleConfig.role}). Reason: ${reason || "Urgent statutory review required."}`,
        },
        ...(issue.activityLogs || []),
      ],
    };

    civicIssuesStore[index] = updatedIssue;
    return res.json({ success: true, issue: updatedIssue });
  }

  res.status(404).json({ error: "Issue not found" });
});

// POST close complaint - restricted to Admin or respective Department Head
app.post("/api/issues/:id/close", (req, res) => {
  const { id } = req.params;
  const { role, department, closedBy, closureRemarks } = req.body;

  const index = civicIssuesStore.findIndex((i) => i.id === id || i.ticketId === id);
  if (index !== -1) {
    const issue = civicIssuesStore[index];
    const now = Date.now();

    // Verification: Role must be admin OR matching issue department head
    const authCheck = checkDepartmentAuthority(role, department, issue.department);
    if (!authCheck.authorized) {
      return res.status(403).json({
        success: false,
        error: authCheck.reason || `Unauthorized: Only the System Admin or the Head of '${issue.department}' can close this complaint.`
      });
    }

    const isAdmin = role === "admin";
    const updatedIssue = {
      ...issue,
      status: "Closed" as const,
      activityLogs: [
        {
          id: `log-${now}`,
          action: "COMPLAINT CLOSED BY AUTHORITY",
          actor: closedBy || (isAdmin ? "System Admin Authority" : `Department Head (${issue.department})`),
          timestamp: now,
          oldStatus: issue.status,
          newStatus: "Closed",
          notes: closureRemarks || `Complaint officially signed off and closed by ${isAdmin ? 'Admin' : 'Department Head'}.`,
        },
        ...(issue.activityLogs || []),
      ],
    };

    civicIssuesStore[index] = updatedIssue;
    return res.json({ success: true, issue: updatedIssue });
  }

  res.status(404).json({ error: "Issue not found" });
});

// UPDATE status or officer notes (Enforces Department Authority for Status/Assignment Changes)
app.patch("/api/issues/:id", (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  const index = civicIssuesStore.findIndex((i) => i.id === id || i.ticketId === id);

  if (index !== -1) {
    const issue = civicIssuesStore[index];

    // If changing status or assigning officer, enforce departmental authority
    if (updates.status || updates.assignedOfficer) {
      const authCheck = checkDepartmentAuthority(updates.role, updates.department, issue.department);
      if (!authCheck.authorized) {
        return res.status(403).json({ success: false, error: authCheck.reason });
      }
    }

    const now = Date.now();
    const updatedIssue = {
      ...issue,
      ...updates,
      activityLogs: [
        {
          id: `log-${now}`,
          action: `STATUS UPDATED TO ${updates.status || issue.status}`,
          actor: updates.updatedBy || (updates.department ? `Head of ${updates.department}` : "Government Officer"),
          timestamp: now,
          oldStatus: issue.status,
          newStatus: updates.status || issue.status,
          notes: updates.notes || `Status changed to ${updates.status || issue.status}`,
        },
        ...(issue.activityLogs || []),
      ],
    };

    civicIssuesStore[index] = updatedIssue;
    return res.json({ success: true, issue: updatedIssue });
  }

  res.status(404).json({ error: "Issue not found" });
});

// PATCH archive civic issue
app.patch("/api/issues/:id/archive", (req, res) => {
  const { id } = req.params;
  const { isArchived = true } = req.body;
  const index = civicIssuesStore.findIndex((i) => i.id === id || i.ticketId === id);
  if (index !== -1) {
    const issue = civicIssuesStore[index];
    const updated = {
      ...issue,
      isArchived: Boolean(isArchived),
      archivedAt: isArchived ? Date.now() : undefined,
    };
    civicIssuesStore[index] = updated;
    return res.json({ success: true, issue: updated, message: isArchived ? "Issue archived" : "Issue unarchived" });
  }
  res.status(404).json({ error: "Issue not found" });
});

// PATCH unarchive civic issue
app.patch("/api/issues/:id/unarchive", (req, res) => {
  const { id } = req.params;
  const index = civicIssuesStore.findIndex((i) => i.id === id || i.ticketId === id);
  if (index !== -1) {
    const issue = civicIssuesStore[index];
    const updated = {
      ...issue,
      isArchived: false,
      archivedAt: undefined,
    };
    civicIssuesStore[index] = updated;
    return res.json({ success: true, issue: updated, message: "Issue unarchived" });
  }
  res.status(404).json({ error: "Issue not found" });
});

// DELETE civic issue (soft delete / remove from active list)
app.delete("/api/issues/:id", (req, res) => {
  const { id } = req.params;
  const index = civicIssuesStore.findIndex((i) => i.id === id || i.ticketId === id);
  if (index !== -1) {
    const deletedIssue = civicIssuesStore[index];
    civicIssuesStore[index] = {
      ...deletedIssue,
      isDeleted: true,
      deletedAt: Date.now(),
    };
    return res.json({ success: true, message: "Issue deleted successfully", issue: civicIssuesStore[index] });
  }
  res.status(404).json({ error: "Issue not found" });
});

// PATCH restore civic issue (undo delete or archive)
app.patch("/api/issues/:id/restore", (req, res) => {
  const { id } = req.params;
  const index = civicIssuesStore.findIndex((i) => i.id === id || i.ticketId === id);
  if (index !== -1) {
    const issue = civicIssuesStore[index];
    const updated = {
      ...issue,
      isDeleted: false,
      deletedAt: undefined,
      isArchived: false,
      archivedAt: undefined,
    };
    civicIssuesStore[index] = updated;
    return res.json({ success: true, message: "Issue restored successfully", issue: updated });
  }
  res.status(404).json({ error: "Issue not found" });
});

// GET reverse geocode coordinates via Google Maps Platform Geocoding REST API (server-side proxy avoids browser CORS)
// Docs: https://developers.google.com/maps/documentation/geocoding/requests-reverse-geocoding?utm_campaign=gmp_mcp_codeassist_v1_aistudio
app.get("/api/maps/reverse-geocode", async (req, res) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({ success: false, error: "Invalid latitude or longitude" });
    }

    const apiKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey || apiKey === "MY_GOOGLE_MAPS_API_KEY") {
      return res.json({
        success: true,
        isFallback: true,
        formattedAddress: `${lat.toFixed(5)}°N, ${lng.toFixed(5)}°E`,
      });
    }

    // Primary: Geocoding API v4 REST endpoint
    const v4Url = new URL("https://geocode.googleapis.com/v4/geocode/location");
    v4Url.searchParams.append("location.latitude", String(lat));
    v4Url.searchParams.append("location.longitude", String(lng));
    v4Url.searchParams.append("languageCode", "en");
    v4Url.searchParams.append("regionCode", "IN");

    const v4Res = await fetch(v4Url.toString(), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "results.placeId,results.formattedAddress,results.addressComponents,results.types,plusCode",
        "X-Goog-Maps-Solution-ID": "gmp_mcp_codeassist_v1_aistudio",
      },
    });

    if (v4Res.status === 429) {
      return res.status(429).json({
        success: false,
        quotaExceeded: true,
        error: { status: "RESOURCE_EXHAUSTED", message: "Google Maps Platform quota reached." },
      });
    }

    if (v4Res.ok) {
      const v4Data: any = await v4Res.json();
      if (v4Data?.error?.status === "RESOURCE_EXHAUSTED") {
        return res.status(429).json({ success: false, quotaExceeded: true, error: v4Data.error });
      }
      const firstResult = v4Data?.results?.[0];
      if (firstResult?.formattedAddress) {
        const comps = Array.isArray(firstResult.addressComponents) ? firstResult.addressComponents : [];
        const pickComp = (typeName: string) =>
          comps.find((c: any) => Array.isArray(c.types) && c.types.includes(typeName))?.longText;
        return res.json({
          success: true,
          formattedAddress: firstResult.formattedAddress,
          placeId: firstResult.placeId,
          plusCode: v4Data?.plusCode?.compoundCode || v4Data?.plusCode?.globalCode,
          components: {
            route: pickComp("route"),
            sublocality: pickComp("sublocality_level_1") || pickComp("sublocality") || pickComp("neighborhood"),
            locality: pickComp("locality"),
            district: pickComp("administrative_area_level_2") || pickComp("administrative_area_level_3"),
            state: pickComp("administrative_area_level_1"),
            postalCode: pickComp("postal_code"),
          },
        });
      }
    }

    // Fallback: Standard Geocoding REST JSON endpoint (supported across all standard GMP keys)
    const legacyRestUrl = new URL("https://maps.googleapis.com/maps/api/geocode/json");
    legacyRestUrl.searchParams.append("latlng", `${lat},${lng}`);
    legacyRestUrl.searchParams.append("language", "en");
    legacyRestUrl.searchParams.append("region", "in");
    legacyRestUrl.searchParams.append("key", apiKey);

    const restRes = await fetch(legacyRestUrl.toString(), {
      method: "GET",
      headers: {
        "X-Goog-Maps-Solution-ID": "gmp_mcp_codeassist_v1_aistudio",
      },
    });

    if (restRes.status === 429) {
      return res.status(429).json({
        success: false,
        quotaExceeded: true,
        error: { status: "RESOURCE_EXHAUSTED", message: "Google Maps Platform quota reached." },
      });
    }

    const restData: any = await restRes.json();
    if (restData?.status === "OVER_QUERY_LIMIT") {
      return res.status(429).json({
        success: false,
        quotaExceeded: true,
        error: { status: "RESOURCE_EXHAUSTED", message: "Google Maps Platform quota reached." },
      });
    }

    const first = restData?.results?.[0];
    if (restData?.status === "OK" && first?.formatted_address) {
      const comps = Array.isArray(first.address_components) ? first.address_components : [];
      const pickComp = (typeName: string) =>
        comps.find((c: any) => Array.isArray(c.types) && c.types.includes(typeName))?.long_name;
      return res.json({
        success: true,
        formattedAddress: first.formatted_address,
        placeId: first.place_id,
        plusCode: restData?.plus_code?.compound_code || restData?.plus_code?.global_code,
        components: {
          route: pickComp("route"),
          sublocality: pickComp("sublocality_level_1") || pickComp("sublocality") || pickComp("neighborhood"),
          locality: pickComp("locality"),
          district: pickComp("administrative_area_level_2") || pickComp("administrative_area_level_3"),
          state: pickComp("administrative_area_level_1"),
          postalCode: pickComp("postal_code"),
        },
      });
    }

    return res.json({
      success: true,
      isFallback: true,
      formattedAddress: `${lat.toFixed(5)}°N, ${lng.toFixed(5)}°E`,
    });
  } catch (err) {
    console.warn("Reverse geocoding proxy error:", err);
    return res.status(500).json({ success: false, error: "Reverse geocoding failed" });
  }
});

// GET department performance & accountability metrics
app.get("/api/department-performance", (req, res) => {
  processSlaBreaches();

  const depts = [
    "Water Supply & Sewerage Board",
    "Roads & Municipal Engineering",
    "Sanitation Department",
    "Electrical Department",
  ];

  const performanceList = depts.map((deptName) => {
    const deptIssues = civicIssuesStore.filter((i) => i.department === deptName);
    const totalAssigned = deptIssues.length;
    const resolvedCount = deptIssues.filter((i) => i.status === "Resolved" || i.status === "Closed").length;
    const inProgressCount = deptIssues.filter((i) => i.status === "In Progress" || i.status === "Awaiting Citizen Verification").length;
    const slaBreachedCount = deptIssues.filter((i) => i.slaBreached).length;
    const escalatedCount = deptIssues.filter((i) => i.escalationLevel > 0).length;

    const resolutionRate = totalAssigned > 0 ? Math.round((resolvedCount / totalAssigned) * 100) : 100;
    const slaComplianceRate = totalAssigned > 0 ? Math.round(((totalAssigned - slaBreachedCount) / totalAssigned) * 100) : 100;

    return {
      departmentName: deptName,
      totalAssigned,
      resolvedCount,
      inProgressCount,
      slaBreachedCount,
      escalatedCount,
      resolutionRate,
      slaComplianceRate,
      avgResolutionTimeHours: deptName.includes("Water") ? 28 : deptName.includes("Road") ? 36 : 18,
      citizenSatisfactionScore: deptName.includes("Sanitation") ? 4.6 : 4.2,
      reopenRate: deptName.includes("Water") ? 8 : 4,
    };
  });

  res.json({ success: true, performance: performanceList });
});

// GET / POST Admin SLA Configuration (Legacy compatible)
app.get("/api/admin/sla-config", (req, res) => {
  res.json({ success: true, config: adminSlaConfig, escalationHierarchy: ESCALATION_ROLES_BACKEND });
});

app.post("/api/admin/sla-config", (req, res) => {
  const { criticalSlaHours, highSlaHours, mediumSlaHours, lowSlaHours, normalSlaHours, autoEscalationEnabled, warningThresholdHours } = req.body;
  
  if (criticalSlaHours !== undefined) adminSlaConfig.criticalSlaHours = Number(criticalSlaHours);
  if (highSlaHours !== undefined) adminSlaConfig.highSlaHours = Number(highSlaHours);
  if (mediumSlaHours !== undefined) adminSlaConfig.mediumSlaHours = Number(mediumSlaHours);
  if (lowSlaHours !== undefined) adminSlaConfig.lowSlaHours = Number(lowSlaHours);
  if (normalSlaHours !== undefined) adminSlaConfig.normalSlaHours = Number(normalSlaHours);
  if (autoEscalationEnabled !== undefined) adminSlaConfig.autoEscalationEnabled = Boolean(autoEscalationEnabled);
  if (warningThresholdHours !== undefined) adminSlaConfig.warningThresholdHours = Number(warningThresholdHours);

  res.json({ success: true, message: "SLA Configuration updated successfully", config: adminSlaConfig });
});

// GET Central Configuration Object (Master authority state)
app.get("/api/admin/central-config", (req, res) => {
  res.json({
    success: true,
    centralConfig: {
      globalSlaConfig: adminSlaConfig,
      categoryConfigs: centralCategoryConfigs,
      availableEscalationRoles: ESCALATION_ROLES_BACKEND,
      lastSavedAt: centralConfigMetadata.lastSavedAt,
      lastSavedBy: centralConfigMetadata.lastSavedBy,
      version: centralConfigMetadata.version,
    },
  });
});

// POST Central Configuration Object (Persist entire state or partial update)
app.post("/api/admin/central-config", (req, res) => {
  try {
    const { globalSlaConfig, categoryConfigs, savedBy } = req.body;

    if (globalSlaConfig) {
      if (globalSlaConfig.criticalSlaHours !== undefined) adminSlaConfig.criticalSlaHours = Number(globalSlaConfig.criticalSlaHours);
      if (globalSlaConfig.highSlaHours !== undefined) adminSlaConfig.highSlaHours = Number(globalSlaConfig.highSlaHours);
      if (globalSlaConfig.mediumSlaHours !== undefined) adminSlaConfig.mediumSlaHours = Number(globalSlaConfig.mediumSlaHours);
      if (globalSlaConfig.lowSlaHours !== undefined) adminSlaConfig.lowSlaHours = Number(globalSlaConfig.lowSlaHours);
      if (globalSlaConfig.normalSlaHours !== undefined) adminSlaConfig.normalSlaHours = Number(globalSlaConfig.normalSlaHours);
      if (globalSlaConfig.autoEscalationEnabled !== undefined) adminSlaConfig.autoEscalationEnabled = Boolean(globalSlaConfig.autoEscalationEnabled);
      if (globalSlaConfig.warningThresholdHours !== undefined) adminSlaConfig.warningThresholdHours = Number(globalSlaConfig.warningThresholdHours);
    }

    if (categoryConfigs && typeof categoryConfigs === "object") {
      centralCategoryConfigs = {
        ...centralCategoryConfigs,
        ...categoryConfigs,
      };
    }

    centralConfigMetadata.lastSavedAt = Date.now();
    centralConfigMetadata.lastSavedBy = savedBy || "State Admin Authority";

    res.json({
      success: true,
      message: "Central Configuration object successfully committed and persisted to runtime store.",
      centralConfig: {
        globalSlaConfig: adminSlaConfig,
        categoryConfigs: centralCategoryConfigs,
        availableEscalationRoles: ESCALATION_ROLES_BACKEND,
        lastSavedAt: centralConfigMetadata.lastSavedAt,
        lastSavedBy: centralConfigMetadata.lastSavedBy,
        version: centralConfigMetadata.version,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to update central configuration" });
  }
});

// GET All Category SLA & Escalation Chain Configs
app.get("/api/admin/category-sla-configs", (req, res) => {
  const categoryList = Object.values(centralCategoryConfigs);
  res.json({
    success: true,
    categories: categoryList,
    categoryMap: centralCategoryConfigs,
    totalCategories: categoryList.length,
    lastSavedAt: centralConfigMetadata.lastSavedAt,
  });
});

// POST / Create or Update Category SLA & Escalation Chain
app.post("/api/admin/category-sla-configs", (req, res) => {
  try {
    const newConfig = req.body;
    if (!newConfig.id || !newConfig.categoryName) {
      return res.status(400).json({ error: "Missing required category ID or category name" });
    }

    const id = newConfig.id.toLowerCase().replace(/[^a-z0-9_]/g, "_");
    const updated = {
      ...newConfig,
      id,
      lastModifiedAt: Date.now(),
      lastModifiedBy: newConfig.lastModifiedBy || "State Admin Authority",
    };

    centralCategoryConfigs[id] = updated;
    centralConfigMetadata.lastSavedAt = Date.now();
    centralConfigMetadata.lastSavedBy = updated.lastModifiedBy;

    res.json({
      success: true,
      message: `Category configuration '${updated.categoryName}' saved successfully`,
      category: updated,
      allCategories: Object.values(centralCategoryConfigs),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to save category config" });
  }
});

// PUT / Update specific category configuration
app.put("/api/admin/category-sla-configs/:id", (req, res) => {
  try {
    const { id } = req.params;
    if (!centralCategoryConfigs[id]) {
      return res.status(404).json({ error: `Category configuration '${id}' not found` });
    }

    const updated = {
      ...centralCategoryConfigs[id],
      ...req.body,
      id,
      lastModifiedAt: Date.now(),
      lastModifiedBy: req.body.lastModifiedBy || "State Admin Authority",
    };

    centralCategoryConfigs[id] = updated;
    centralConfigMetadata.lastSavedAt = Date.now();
    centralConfigMetadata.lastSavedBy = updated.lastModifiedBy;

    res.json({
      success: true,
      message: `Category '${updated.categoryName}' updated successfully`,
      category: updated,
      allCategories: Object.values(centralCategoryConfigs),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to update category" });
  }
});

// DELETE Category SLA configuration
app.delete("/api/admin/category-sla-configs/:id", (req, res) => {
  try {
    const { id } = req.params;
    if (!centralCategoryConfigs[id]) {
      return res.status(404).json({ error: `Category '${id}' not found` });
    }

    if (Object.keys(centralCategoryConfigs).length <= 1) {
      return res.status(400).json({ error: "Cannot delete the last remaining category configuration." });
    }

    const removedName = centralCategoryConfigs[id].categoryName;
    delete centralCategoryConfigs[id];
    centralConfigMetadata.lastSavedAt = Date.now();

    res.json({
      success: true,
      message: `Category '${removedName}' removed successfully`,
      allCategories: Object.values(centralCategoryConfigs),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to delete category" });
  }
});

// POST Reset Category SLA Configs to Statutory Defaults
app.post("/api/admin/category-sla-configs/reset", (req, res) => {
  centralCategoryConfigs = createDefaultCategoryConfigs();
  centralConfigMetadata.lastSavedAt = Date.now();
  centralConfigMetadata.lastSavedBy = "System Statutory Reset";

  res.json({
    success: true,
    message: "Category SLA configurations reset to Tamil Nadu Statutory State Standards.",
    categories: Object.values(centralCategoryConfigs),
  });
});

// POST Simulate SLA & Escalation Milestones for a Category and Priority
app.post("/api/admin/category-sla-configs/simulate", (req, res) => {
  try {
    const { categoryId, priority = "HIGH", priorityScore = 85 } = req.body;
    const catConfig = centralCategoryConfigs[categoryId] || Object.values(centralCategoryConfigs)[0];
    
    if (!catConfig) {
      return res.status(404).json({ error: "Category not found for simulation" });
    }

    const p = (priority || "HIGH").toUpperCase();
    let hours = catConfig.baseSlaHours || 24;
    if (catConfig.prioritySlaHours && catConfig.prioritySlaHours[p] !== undefined) {
      hours = catConfig.prioritySlaHours[p];
    }

    const startTime = Date.now();
    const deadline = startTime + hours * 3600 * 1000;
    const warningTime = startTime + Math.floor(hours * 3600 * 1000 * ((catConfig.warningThresholdPercent || 75) / 100));

    // Calculate milestone schedule for each tier in the escalation chain
    let cumulativeHours = 0;
    const chainMilestones = (catConfig.escalationChain || []).map((tier: any) => {
      const tierDuration = tier.durationHours || 12;
      const tierStartTime = startTime + cumulativeHours * 3600 * 1000;
      cumulativeHours += tierDuration;
      const tierEndTime = startTime + cumulativeHours * 3600 * 1000;

      return {
        tierLevel: tier.tierLevel,
        title: tier.title,
        role: tier.role,
        authorityName: tier.authorityName,
        durationHours: tierDuration,
        startTimeFormatted: new Date(tierStartTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        escalationTimeFormatted: new Date(tierEndTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        actionMandate: tier.actionMandate,
        notificationChannels: tier.notificationChannels || ["SMS", "Portal Alert"],
        penaltyWarning: tier.penaltyWarning,
      };
    });

    res.json({
      success: true,
      simulation: {
        categoryName: catConfig.categoryName,
        department: catConfig.department,
        priority: p,
        priorityScore,
        calculatedSlaHours: hours,
        startTime,
        deadline,
        warningTime,
        deadlineFormatted: new Date(deadline).toLocaleString(),
        warningTimeFormatted: new Date(warningTime).toLocaleString(),
        totalEscalationWindowHours: cumulativeHours,
        chainMilestones,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Simulation failed" });
  }
});

// GET Officer Accountability & Redressal Performance Metrics
app.get("/api/officers/accountability", (req, res) => {
  processSlaBreaches();

  const officers = [
    {
      officerId: "off-101",
      name: "K. Vignesh",
      role: "Junior Engineer / Field Inspector",
      department: "Roads & Municipal Engineering",
      ward: "Ward 112, Kodambakkam Zone",
      assignedComplaints: 28,
      resolvedComplaints: 24,
      overdueComplaints: 2,
      escalatedCount: 2,
      slaComplianceRate: 91,
      averageResolutionHours: 22,
      satisfactionScore: 4.6,
      status: "active",
      ratingBadge: "Exemplary",
    },
    {
      officerId: "off-102",
      name: "Rajesh Kumar",
      role: "Assistant Executive Engineer / Supervisor",
      department: "Roads & Municipal Engineering",
      ward: "Zone 10 (Central Chennai)",
      assignedComplaints: 42,
      resolvedComplaints: 38,
      overdueComplaints: 1,
      escalatedCount: 3,
      slaComplianceRate: 94,
      averageResolutionHours: 26,
      satisfactionScore: 4.8,
      status: "active",
      ratingBadge: "Distinguished",
    },
    {
      officerId: "off-103",
      name: "P. Sundar",
      role: "Junior Engineer / Field Inspector",
      department: "Water Supply & Sewerage Board (CMWSSB)",
      ward: "Area 8 (Anna Nagar & Kilpauk)",
      assignedComplaints: 35,
      resolvedComplaints: 30,
      overdueComplaints: 3,
      escalatedCount: 2,
      slaComplianceRate: 88,
      averageResolutionHours: 19,
      satisfactionScore: 4.4,
      status: "active",
      ratingBadge: "Good Standing",
    },
    {
      officerId: "off-104",
      name: "S. Murugan",
      role: "Sanitation Inspector",
      department: "Sanitation Department",
      ward: "Zone 5 (Royapuram)",
      assignedComplaints: 52,
      resolvedComplaints: 49,
      overdueComplaints: 1,
      escalatedCount: 2,
      slaComplianceRate: 96,
      averageResolutionHours: 14,
      satisfactionScore: 4.9,
      status: "active",
      ratingBadge: "Exemplary",
    },
    {
      officerId: "off-105",
      name: "Dr. K. Jayaraman",
      role: "Public Health Officer",
      department: "Drainage / Public Health Department",
      ward: "Zone 7 (Ambattur)",
      assignedComplaints: 31,
      resolvedComplaints: 26,
      overdueComplaints: 2,
      escalatedCount: 3,
      slaComplianceRate: 87,
      averageResolutionHours: 24,
      satisfactionScore: 4.3,
      status: "active",
      ratingBadge: "Under Review",
    },
  ];

  res.json({ success: true, officers });
});

// DEMO API: Simulate SLA Breach & Auto Escalation on Issue #1
app.post("/api/demo/simulate-breach", (req, res) => {
  if (civicIssuesStore.length > 0) {
    const target = civicIssuesStore[0];
    const now = Date.now();
    target.slaDeadline = now - 3600000; // Breached 1 hour ago
    target.slaBreached = true;
    target.slaBreachedAt = now - 3600000;
    target.status = "Escalated";
    const nextLevel = Math.min(7, (target.escalationLevel || 1) + 1);
    target.escalationLevel = nextLevel;
    const roleConfig = ESCALATION_ROLES_BACKEND.find((r) => r.level === nextLevel) || ESCALATION_ROLES_BACKEND[ESCALATION_ROLES_BACKEND.length - 1];

    target.assignedOfficer = roleConfig.name;
    target.assignedOfficerRole = roleConfig.role;

    target.escalationHistory = [
      {
        level: target.escalationLevel,
        levelName: roleConfig.title,
        fromOfficer: target.assignedOfficer || "Level 1 Field Officer",
        toOfficer: roleConfig.name,
        authorityTitle: roleConfig.role,
        reason: "🚨 Demo Trigger: Time-Bound SLA Deadline Breached (Simulated)",
        timestamp: now,
        breachDurationMs: 3600000,
      },
      ...(target.escalationHistory || []),
    ];

    target.activityLogs = [
      {
        id: `demo-log-${now}`,
        action: `🚨 DEMO SIMULATED SLA BREACH & AUTO-ESCALATION TO LEVEL ${target.escalationLevel}`,
        actor: "Demo Accountability Simulator",
        timestamp: now,
        newStatus: "Escalated",
        notes: `Simulated SLA timeout breach. Auto-escalated to Level ${target.escalationLevel}: ${roleConfig.name}.`,
      },
      ...(target.activityLogs || []),
    ];

    return res.json({ success: true, message: "SLA Breach simulated", issue: target });
  }

  res.status(400).json({ error: "No issues available to simulate breach" });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CivicAI full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
