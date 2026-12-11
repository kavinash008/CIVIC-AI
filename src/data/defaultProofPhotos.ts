export interface SampleProofPhoto {
  id: string;
  title: string;
  titleTa: string;
  description: string;
  imageUrl: string;
  badgeLabel: string;
  departmentId: string;
  complaintTypeId: string;
}

export interface ComplaintTypeConfig {
  id: string;
  name: string;
  nameTa: string;
  icon: string;
  samplePhotos: SampleProofPhoto[];
}

export interface DepartmentConfig {
  id: string;
  name: string;
  nameTa: string;
  icon: string;
  categoryKey: string;
  complaintTypes: ComplaintTypeConfig[];
}

export const MAJOR_DEPARTMENTS_CONFIG: DepartmentConfig[] = [
  {
    id: "roads",
    name: "Roads & Highways",
    nameTa: "சாலைகள் & நெடுஞ்சாலைகள்",
    icon: "add_road",
    categoryKey: "road",
    complaintTypes: [
      {
        id: "potholes",
        name: "Potholes & Deep Craters",
        nameTa: "ஆபத்தான சாலை பள்ளங்கள்",
        icon: "warning",
        samplePhotos: [
          {
            id: "road_pothole_1",
            title: "Deep Asphalt Pothole on Arterial Road",
            titleTa: "பிரதான சாலையில் ஆபத்தான குழி",
            description: "Cratered asphalt cavity causing two-wheeler skidding and traffic jam.",
            imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuARVbYeYYJIsFogar6F1gDfV249dQh_ulQcHiVpf-nu8s1xon_C0v7awA9sEUvtKpDoaFEJ4U-Oj51iudElewR7ne2lWV2oyeutzGlIjgEAWaUVDOyTyWhrdD04NkcVP1-1W22oD7flrrOGw2QEiRWzD7LebZ5iiroNi_0ZSIGAuaws_vtK5LS96QCQ5QITNZJbt5scLcDXRr0fWgUPqc-hCorU0nxOk3NBz4kgbeoG8NAo54T2epzL",
            badgeLabel: "Pothole Sample",
            departmentId: "roads",
            complaintTypeId: "potholes",
          },
          {
            id: "road_pothole_2",
            title: "Waterlogged Road Pothole Cluster",
            titleTa: "மழைநீர் தேங்கிய தொடர் குழிகள்",
            description: "Hidden pothole underneath accumulated rainwater at intersection.",
            imageUrl: "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Waterlogged Pothole",
            departmentId: "roads",
            complaintTypeId: "potholes",
          },
          {
            id: "road_pothole_3",
            title: "Severe Asphalt Crater with Exposed Subgrade",
            titleTa: "அடிமட்ட சரளைக்கல் பெயர்ந்த ஆழமான குழி",
            description: "Deep cavity in the middle of carriageway with sharp gravel edges.",
            imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b2?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Crater Sample",
            departmentId: "roads",
            complaintTypeId: "potholes",
          },
        ],
      },
      {
        id: "damaged_roads",
        name: "Damaged Roads & Erosion",
        nameTa: "பழுதடைந்த சாலைகள் & மண் அரிப்பு",
        icon: "construction",
        samplePhotos: [
          {
            id: "road_damaged_1",
            title: "Cracked Asphalt & Surface Erosion",
            titleTa: "தார் பெயர்ந்த சேதமடைந்த சாலை",
            description: "Extensive gravel wear, heavy asphalt peeling, and uneven leveling.",
            imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b2?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Surface Erosion",
            departmentId: "roads",
            complaintTypeId: "damaged_roads",
          },
          {
            id: "road_damaged_2",
            title: "Caved-in Road Sub-base Cavity",
            titleTa: "சாலை உள்வாங்கி பள்ளம் ஏற்படுதல்",
            description: "Structural collapse of road sub-layer after heavy vehicle passage.",
            imageUrl: "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Road Cavity Sample",
            departmentId: "roads",
            complaintTypeId: "damaged_roads",
          },
          {
            id: "road_damaged_3",
            title: "Shoulder Breakdown & Edge Erosion",
            titleTa: "சாலையோர மண் அரிப்பு & சரிவு",
            description: "Road edge crumbling away into side ditch, endangering motorists.",
            imageUrl: "https://images.unsplash.com/photo-1508873696983-2df57046475b?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Edge Erosion",
            departmentId: "roads",
            complaintTypeId: "damaged_roads",
          },
        ],
      },
      {
        id: "broken_surfaces",
        name: "Broken Road Surfaces & Cracks",
        nameTa: "உடைந்த தார் சாலை & விரிசல்கள்",
        icon: "broken_image",
        samplePhotos: [
          {
            id: "road_broken_1",
            title: "Alligator Cracking & Longitudinal Road Fractures",
            titleTa: "நீள்வட்ட விரிசல்கள் & உடைந்த தார்",
            description: "Wide fissures running across traffic lanes requiring resurfacing.",
            imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b2?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Fissure Sample",
            departmentId: "roads",
            complaintTypeId: "broken_surfaces",
          },
          {
            id: "road_broken_2",
            title: "Dislodged Concrete Paver Roadway",
            titleTa: "பெயர்ந்த சிமெண்ட் தரைக்கற்கள்",
            description: "Interlocking paver surface broken and unevenly shifted under traffic.",
            imageUrl: "https://images.unsplash.com/photo-1518458028785-8fbcd101ebb9?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Broken Pavers",
            departmentId: "roads",
            complaintTypeId: "broken_surfaces",
          },
        ],
      },
    ],
  },
  {
    id: "electricity",
    name: "Street Lights / Electricity",
    nameTa: "தெருவிளக்கு / மின்சாரம்",
    icon: "bolt",
    categoryKey: "light",
    complaintTypes: [
      {
        id: "broken_street_lights",
        name: "Broken Street Lights",
        nameTa: "எரியாத / பழுதான தெருவிளக்கு",
        icon: "lightbulb",
        samplePhotos: [
          {
            id: "elec_light_1",
            title: "Flickering / Non-Operational LED Street Light",
            titleTa: "இருளில் உள்ள தெருவிளக்கு கம்பம்",
            description: "Overhead streetlight dead during night hours leaving pedestrian lane dark.",
            imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuANMwn6lptbtID4-DGwhny8IZ0NbedgJUkDk_YhVKS0Ohg-K_R2IsVvZPVldtMgc3uoy4rzgykJfx6jdQ6RHT2z6OsKnz5axw4O8dsuJ7TwhzSX05HrwdHIFHvkAB5nOElsbar9Wd9wIQSYJ8-aIiFtrofbHQn2LWU0iprMePVcHnyAuxsLi8ZkW6YkE-Qqch96jZY9IW1EFufRItekyXBrnXtwM4DB8J-7y28cCSWmCiI3cRtJwTA3",
            badgeLabel: "Street Light Sample",
            departmentId: "electricity",
            complaintTypeId: "broken_street_lights",
          },
          {
            id: "elec_light_2",
            title: "Shattered Fixture & Dangling Lamp Head",
            titleTa: "உடைந்த தெருவிளக்கு கண்ணாடி கூண்டு",
            description: "Lamp glass cracked and bulb fixture hanging loose in public corridor.",
            imageUrl: "https://images.unsplash.com/photo-1509114397022-ed747cca3f65?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Shattered Fixture",
            departmentId: "electricity",
            complaintTypeId: "broken_street_lights",
          },
          {
            id: "elec_light_3",
            title: "Completely Unlit Residential Crossroad",
            titleTa: "முழுமையாக இருளில் மூழ்கிய தெரு",
            description: "Series of adjacent street lights not functioning after transformer glitch.",
            imageUrl: "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Dark Crossroad",
            departmentId: "electricity",
            complaintTypeId: "broken_street_lights",
          },
        ],
      },
      {
        id: "damaged_poles",
        name: "Damaged Electric Poles",
        nameTa: "சாய்ந்த / சேதமடைந்த மின்கம்பம்",
        icon: "electric_meter",
        samplePhotos: [
          {
            id: "elec_pole_1",
            title: "Leaning Cement Electric Pole & Strained Wires",
            titleTa: "விபத்து அபாயத்தில் சாய்ந்த மின்கம்பம்",
            description: "Foundation cracked cement pole tilted precariously towards roadway.",
            imageUrl: "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Damaged Pole",
            departmentId: "electricity",
            complaintTypeId: "damaged_poles",
          },
          {
            id: "elec_pole_2",
            title: "Corroded Metal Utility Pole Base",
            titleTa: "அடியில் துருப்பிடித்து அரிக்கப்பட்ட மின்கம்பம்",
            description: "Severely rusted metal utility pole base with structural instability.",
            imageUrl: "https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Rusted Pole",
            departmentId: "electricity",
            complaintTypeId: "damaged_poles",
          },
        ],
      },
      {
        id: "exposed_wires",
        name: "Exposed Wires & Sparking Cables",
        nameTa: "அபாயகரமான திறந்த மின்சார கம்பிகள்",
        icon: "warning_amber",
        samplePhotos: [
          {
            id: "elec_wire_1",
            title: "Snapped Low-Hanging Power Distribution Cables",
            titleTa: "தாழ்வாக தொங்கும் உயர் அழுத்த மின் கம்பி",
            description: "Dangling exposed insulated wire near school/bus stop walkway.",
            imageUrl: "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Live Wire Hazard",
            departmentId: "electricity",
            complaintTypeId: "exposed_wires",
          },
          {
            id: "elec_wire_2",
            title: "Open Junction Box with Uncovered Terminals",
            titleTa: "திறந்து கிடக்கும் தெரு மின் இணைப்பு பெட்டி",
            description: "Ground-level electrical junction box with missing lid exposing live busbars.",
            imageUrl: "https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Open Junction Box",
            departmentId: "electricity",
            complaintTypeId: "exposed_wires",
          },
        ],
      },
    ],
  },
  {
    id: "water_supply",
    name: "Water Supply",
    nameTa: "குடிநீர் வழங்கல்",
    icon: "water_drop",
    categoryKey: "water",
    complaintTypes: [
      {
        id: "water_leakage",
        name: "Water Leakage",
        nameTa: "குடிநீர் குழாய் கசிவு",
        icon: "water",
        samplePhotos: [
          {
            id: "water_leak_1",
            title: "Underground Potable Water Main Valve Leak",
            titleTa: "சாலையில் பீறிட்டு பாயும் குடிநீர்",
            description: "High pressure drinking water leaking continuously onto public street.",
            imageUrl: "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Water Leak Sample",
            departmentId: "water_supply",
            complaintTypeId: "water_leakage",
          },
          {
            id: "water_leak_2",
            title: "Municipal Valve Sump Overflow & Street Flooding",
            titleTa: "நிரம்பி வழியும் தரைமட்ட குடிநீர் தொட்டி",
            description: "Storage sump chamber overflowing onto residential footpath continuously.",
            imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b2?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Sump Overflow",
            departmentId: "water_supply",
            complaintTypeId: "water_leakage",
          },
        ],
      },
      {
        id: "broken_pipelines",
        name: "Broken Pipelines & Ruptures",
        nameTa: "உடைந்த பிரதான குடிநீர் குழாய்",
        icon: "plumbing",
        samplePhotos: [
          {
            id: "water_broken_1",
            title: "Fractured Distribution Pipeline Gushing Water",
            titleTa: "உடைந்த பிரதான விநியோக குழாய்",
            description: "Extensive treated water loss flooding surrounding residential compound.",
            imageUrl: "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Broken Pipeline",
            departmentId: "water_supply",
            complaintTypeId: "broken_pipelines",
          },
          {
            id: "water_broken_2",
            title: "Dislodged Cast Iron Pipeline Junction",
            titleTa: "இணைப்பு பெயர்ந்த குடிநீர் குழாய்",
            description: "Heavy pipe separation under road pressure causing deep roadside trench.",
            imageUrl: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Dislodged Pipe",
            departmentId: "water_supply",
            complaintTypeId: "broken_pipelines",
          },
        ],
      },
      {
        id: "contaminated_water",
        name: "Contaminated / Muddy Water",
        nameTa: "மாசுபட்ட / கலங்கலான குடிநீர்",
        icon: "opacity",
        samplePhotos: [
          {
            id: "water_contam_1",
            title: "Discolored Odorous Tap Water Supply",
            titleTa: "துர்நாற்றத்துடன் வரும் அசுத்த குடிநீர்",
            description: "Turbid brownish contaminated drinking water from household tap connection.",
            imageUrl: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Contaminated Water",
            departmentId: "water_supply",
            complaintTypeId: "contaminated_water",
          },
          {
            id: "water_contam_2",
            title: "Silt and Rust Infested Municipal Supply",
            titleTa: "வண்டல் கலந்த விநியோக குடிநீர்",
            description: "Reddish iron silt residue depositing in water storage vessels.",
            imageUrl: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Silt Residue",
            departmentId: "water_supply",
            complaintTypeId: "contaminated_water",
          },
        ],
      },
    ],
  },
  {
    id: "sanitation",
    name: "Sanitation",
    nameTa: "சுகாதாரம் & தூய்மை",
    icon: "cleaning_services",
    categoryKey: "garbage",
    complaintTypes: [
      {
        id: "garbage_accumulation",
        name: "Garbage Accumulation",
        nameTa: "குப்பை கழிவு குவியல்",
        icon: "delete",
        samplePhotos: [
          {
            id: "san_accum_1",
            title: "Uncollected Market Road Waste & Street Litter",
            titleTa: "சாலையோரம் தேங்கியுள்ள குப்பை குவியல்",
            description: "Piles of unsegregated organic waste causing foul odor and health hazard.",
            imageUrl: "https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Garbage Pile",
            departmentId: "sanitation",
            complaintTypeId: "garbage_accumulation",
          },
          {
            id: "san_accum_2",
            title: "Scattered Single-Use Plastic Mound",
            titleTa: "மக்காத பிளாஸ்டிக் கழிவுகள் குவியல்",
            description: "Heaped polythene bags and packaging littering pedestrian pavement.",
            imageUrl: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Plastic Pile",
            departmentId: "sanitation",
            complaintTypeId: "garbage_accumulation",
          },
        ],
      },
      {
        id: "overflowing_bins",
        name: "Overflowing Garbage Bins",
        nameTa: "நிரம்பி வழியும் குப்பை தொட்டி",
        icon: "delete_forever",
        samplePhotos: [
          {
            id: "san_bin_1",
            title: "Community Municipal Dumpster Spilling Over",
            titleTa: "தெருவில் நிரம்பி வழியும் குப்பை தொட்டி",
            description: "Overloaded metal trash bin with waste spilling onto road walkway.",
            imageUrl: "https://images.unsplash.com/photo-1605600659908-0ef719419d41?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Overflowing Bin",
            departmentId: "sanitation",
            complaintTypeId: "overflowing_bins",
          },
          {
            id: "san_bin_2",
            title: "Uncleared Waste Overflowing Bin Boundary",
            titleTa: "தொட்டியை தாண்டி சிதறிய குப்பைகள்",
            description: "Debris scattered several meters around full municipal collection container.",
            imageUrl: "https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Spilling Dumpster",
            departmentId: "sanitation",
            complaintTypeId: "overflowing_bins",
          },
        ],
      },
      {
        id: "unclean_public_areas",
        name: "Unclean Public Areas & Filth",
        nameTa: "சுகாதாரமற்ற பொது இடங்கள்",
        icon: "pest_control",
        samplePhotos: [
          {
            id: "san_area_1",
            title: "Littered Bus Stop & Unsanitary Pedestrian Zone",
            titleTa: "தூய்மையற்ற பொது நடைபாதை பகுதி",
            description: "Persistent filth and unhygienic conditions attracting stray animals.",
            imageUrl: "https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Unclean Area",
            departmentId: "sanitation",
            complaintTypeId: "unclean_public_areas",
          },
          {
            id: "san_area_2",
            title: "Commercial Alleyway Filth & Stagnation",
            titleTa: "கழிவுநீர் மற்றும் குப்பை கலந்த சந்து",
            description: "Accumulated decay and grime between commercial shopping complex shops.",
            imageUrl: "https://images.unsplash.com/photo-1605600659908-0ef719419d41?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Filth Accumulation",
            departmentId: "sanitation",
            complaintTypeId: "unclean_public_areas",
          },
        ],
      },
    ],
  },
  {
    id: "drainage",
    name: "Drainage",
    nameTa: "கழிவுநீர் & சாக்கடை கால்வாய்",
    icon: "waves",
    categoryKey: "vandalism",
    complaintTypes: [
      {
        id: "blocked_drains",
        name: "Blocked Drains & Silt Choking",
        nameTa: "அடைபட்ட கழிவுநீர் கால்வாய்",
        icon: "block",
        samplePhotos: [
          {
            id: "drain_block_1",
            title: "Stormwater Drain Choked with Plastic & Debris",
            titleTa: "பிளாஸ்டிக் கழிவுகளால் அடைபட்ட கால்வாய்",
            description: "Channel blocked causing water stagnation and backflow during rains.",
            imageUrl: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Blocked Drain",
            departmentId: "drainage",
            complaintTypeId: "blocked_drains",
          },
          {
            id: "drain_block_2",
            title: "Heavy Silt Accumulation in Street Gutter",
            titleTa: "வண்டல் மண் அடைபட்ட சாக்கடை",
            description: "Thick silt and vegetation choking concrete canal, preventing sewage flow.",
            imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b2?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Silt Choked",
            departmentId: "drainage",
            complaintTypeId: "blocked_drains",
          },
        ],
      },
      {
        id: "overflowing_sewage",
        name: "Overflowing Sewage on Street",
        nameTa: "தெருவில் வழியும் சாக்கடை நீர்",
        icon: "water_damage",
        samplePhotos: [
          {
            id: "drain_sewage_1",
            title: "Black Wastewater Spilling onto Residential Road",
            titleTa: "சாலையில் பாயும் துர்நாற்ற கழிவுநீர்",
            description: "Underground manhole overflow creating severe dengue and health risk.",
            imageUrl: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Sewage Overflow",
            departmentId: "drainage",
            complaintTypeId: "overflowing_sewage",
          },
          {
            id: "drain_sewage_2",
            title: "Stagnant Blackwater Pooling in Front of Houses",
            titleTa: "வீடுகளின் முன் தேங்கியுள்ள கழிவுநீர்",
            description: "Foul wastewater backflowing onto doorsteps due to blocked central trunk line.",
            imageUrl: "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Blackwater Pool",
            departmentId: "drainage",
            complaintTypeId: "overflowing_sewage",
          },
        ],
      },
      {
        id: "damaged_drainage",
        name: "Damaged Drainage Systems & Broken Slabs",
        nameTa: "உடைந்த சாக்கடை மூடி & சிமெண்ட் கால்வாய்",
        icon: "broken_image",
        samplePhotos: [
          {
            id: "drain_damage_1",
            title: "Broken Concrete Slab over Open Drain",
            titleTa: "உடைந்த சாக்கடை சிமெண்ட் மூடி பலகை",
            description: "Deep open canal exposed on pedestrian footpath posing severe fall danger.",
            imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b2?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Broken Slab Sample",
            departmentId: "drainage",
            complaintTypeId: "damaged_drainage",
          },
          {
            id: "drain_damage_2",
            title: "Collapsed Concrete Canal Retaining Wall",
            titleTa: "இடிந்து விழுந்த சாக்கடை பக்கவாட்டு சுவர்",
            description: "Lateral wall collapsed into waterway causing soil cave-in.",
            imageUrl: "https://images.unsplash.com/photo-1584463699039-44446b7e0d37?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Collapsed Wall",
            departmentId: "drainage",
            complaintTypeId: "damaged_drainage",
          },
        ],
      },
    ],
  },
  {
    id: "toilets",
    name: "Public Toilets",
    nameTa: "பொதுக் கழிப்பிடங்கள்",
    icon: "wc",
    categoryKey: "other",
    complaintTypes: [
      {
        id: "unclean_toilets",
        name: "Unclean Toilets & Hygiene Issues",
        nameTa: "அழுக்கான பொது கழிப்பறை",
        icon: "soap",
        samplePhotos: [
          {
            id: "toilet_unclean_1",
            title: "Severely Unmaintained Public Restroom",
            titleTa: "சுகாதாரமற்ற பொது கழிப்பறை வளாகம்",
            description: "Unhygienic fixtures, stained floors, and lack of periodic sanitation.",
            imageUrl: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Unclean Toilet",
            departmentId: "toilets",
            complaintTypeId: "unclean_toilets",
          },
          {
            id: "toilet_unclean_2",
            title: "Choked Restroom Drainage & Foul Stagnation",
            titleTa: "வடிகால் அடைபட்ட அசுத்த கழிப்பறை",
            description: "Floor drains backed up with dirty water preventing citizen usage.",
            imageUrl: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Choked Restroom",
            departmentId: "toilets",
            complaintTypeId: "unclean_toilets",
          },
        ],
      },
      {
        id: "damaged_toilet_facilities",
        name: "Damaged Toilet Facilities & Doors",
        nameTa: "சேதமடைந்த கதவுகள் & குழாய்கள்",
        icon: "door_sliding",
        samplePhotos: [
          {
            id: "toilet_damage_1",
            title: "Broken Flush Mechanism, Doors & Leaking Taps",
            titleTa: "உடைந்த கதவு மற்றும் குழாய் அமைப்புகள்",
            description: "Broken latches, missing taps, and damaged plumbing fixtures.",
            imageUrl: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Damaged Fixture",
            departmentId: "toilets",
            complaintTypeId: "damaged_toilet_facilities",
          },
          {
            id: "toilet_damage_2",
            title: "Damaged Water Taps and Missing Washbasin",
            titleTa: "உடைந்த குடிநீர் குழாய்கள் & தொட்டி",
            description: "Water pipes broken off causing continuous leakage in facility.",
            imageUrl: "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Broken Taps",
            departmentId: "toilets",
            complaintTypeId: "damaged_toilet_facilities",
          },
        ],
      },
    ],
  },
  {
    id: "traffic",
    name: "Traffic / Transport",
    nameTa: "போக்குவரத்து / சாலை பாதுகாப்பு",
    icon: "traffic",
    categoryKey: "other",
    complaintTypes: [
      {
        id: "damaged_signals",
        name: "Damaged Traffic Signals",
        nameTa: "பழுதான போக்குவரத்து சிக்னல்",
        icon: "traffic",
        samplePhotos: [
          {
            id: "traffic_sig_1",
            title: "Non-Functioning Junction Traffic Lights",
            titleTa: "எரியாத சந்திப்பு போக்குவரத்து விளக்குகள்",
            description: "Blank / flickering red-yellow-green signal heads causing vehicular gridlock.",
            imageUrl: "https://images.unsplash.com/photo-1508873696983-2df57046475b?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Broken Signal",
            departmentId: "traffic",
            complaintTypeId: "damaged_signals",
          },
          {
            id: "traffic_sig_2",
            title: "Tilted & Physically Damaged Signal Post",
            titleTa: "வாகனம் மோதி சாய்ந்த சிக்னல் கம்பம்",
            description: "Vehicle impact caused traffic signal post to tilt precariously over lane.",
            imageUrl: "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Tilted Signal Post",
            departmentId: "traffic",
            complaintTypeId: "damaged_signals",
          },
        ],
      },
      {
        id: "illegal_parking",
        name: "Illegal Parking Blocking Road",
        nameTa: "போக்குவரத்தை தடுக்கும் விதிமீறல் பார்க்கிங்",
        icon: "no_parking",
        samplePhotos: [
          {
            id: "traffic_park_1",
            title: "Commercial Vehicles Encroaching Active Carriageway",
            titleTa: "சாலையை ஆக்கிரமித்து நிற்கும் வாகனங்கள்",
            description: "Unauthorized heavy vehicle parking obstructing emergency lane and pedestrian path.",
            imageUrl: "https://images.unsplash.com/photo-1508873696983-2df57046475b?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Illegal Parking",
            departmentId: "traffic",
            complaintTypeId: "illegal_parking",
          },
          {
            id: "traffic_park_2",
            title: "Double Parking on Busy Bus Route",
            titleTa: "பேருந்து தடத்தில் இரட்டை வரிசை பார்க்கிங்",
            description: "Cars and vans parked two-wide narrowing a four-lane road to single file.",
            imageUrl: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Double Parking",
            departmentId: "traffic",
            complaintTypeId: "illegal_parking",
          },
        ],
      },
      {
        id: "damaged_bus_stops",
        name: "Damaged Bus Stops & Shelters",
        nameTa: "சேதமடைந்த பேருந்து நிழற்குடை",
        icon: "directions_bus",
        samplePhotos: [
          {
            id: "traffic_bus_1",
            title: "Broken Roof & Seats at Passenger Bus Stop",
            titleTa: "உடைந்த கூரை & இருக்கைகள் கொண்ட பேருந்து நிறுத்தம்",
            description: "Damaged tin sheet canopy and missing seats exposing commuters to sun/rain.",
            imageUrl: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Bus Stop Sample",
            departmentId: "traffic",
            complaintTypeId: "damaged_bus_stops",
          },
          {
            id: "traffic_bus_2",
            title: "Rusted Frame and Smashed Glass Passenger Shelter",
            titleTa: "துருப்பிடித்த உடைந்த பேருந்து நிழற்குடை",
            description: "Corroded structural supports leaning toward the roadway.",
            imageUrl: "https://images.unsplash.com/photo-1518458028785-8fbcd101ebb9?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Rusted Shelter",
            departmentId: "traffic",
            complaintTypeId: "damaged_bus_stops",
          },
        ],
      },
    ],
  },
  {
    id: "waste_management",
    name: "Waste Management",
    nameTa: "திடக்கழிவு மேலாண்மை",
    icon: "recycling",
    categoryKey: "garbage",
    complaintTypes: [
      {
        id: "improper_waste_dumping",
        name: "Improper Waste Dumping on Vacant Plot",
        nameTa: "திறந்தவெளியில் சட்டவிரோத குப்பை கொட்டுதல்",
        icon: "delete_sweep",
        samplePhotos: [
          {
            id: "waste_dump_1",
            title: "Illegal Open-Air Solid Waste Dumping",
            titleTa: "காலியிடத்தில் சட்டவிரோத குப்பை குவிப்பு",
            description: "Industrial packaging, plastic debris and domestic refuse dumped in open area.",
            imageUrl: "https://images.unsplash.com/photo-1605600659908-0ef719419d41?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Illegal Dumping",
            departmentId: "waste_management",
            complaintTypeId: "improper_waste_dumping",
          },
          {
            id: "waste_dump_2",
            title: "Burning Garbage Pile Hazard on Roadside",
            titleTa: "சாலையோரம் தீ வைத்து எரிக்கப்படும் குப்பை",
            description: "Unlawful combustion of mixed waste producing toxic smoke.",
            imageUrl: "https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Burning Waste",
            departmentId: "waste_management",
            complaintTypeId: "improper_waste_dumping",
          },
        ],
      },
      {
        id: "overflowing_bins_wm",
        name: "Overflowing Commercial Bins",
        nameTa: "நிரம்பி வழியும் வணிக வளாக குப்பை தொட்டிகள்",
        icon: "delete",
        samplePhotos: [
          {
            id: "waste_bin_wm_1",
            title: "Spilling Secondary Waste Storage Bins",
            titleTa: "வணிக பகுதியில் நிரம்பிய குப்பை தொட்டி",
            description: "Excess refuse piling up around designated bins preventing pedestrian movement.",
            imageUrl: "https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Spilling Bins",
            departmentId: "waste_management",
            complaintTypeId: "overflowing_bins_wm",
          },
          {
            id: "waste_bin_wm_2",
            title: "Commercial Packaging Waste Overflow",
            titleTa: "கடைகளின் அட்டைப்பெட்டிகள் மற்றும் கழிவுகள்",
            description: "Cartons, styrofoam, and crates overflowing onto carriage lane.",
            imageUrl: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Packaging Overflow",
            departmentId: "waste_management",
            complaintTypeId: "overflowing_bins_wm",
          },
        ],
      },
      {
        id: "waste_accumulation_wm",
        name: "Plastic & Construction Debris Accumulation",
        nameTa: "கட்டுமான கழிவுகள் & பிளாஸ்டிக் தேக்கம்",
        icon: "layers_clear",
        samplePhotos: [
          {
            id: "waste_accum_wm_1",
            title: "Accumulated Construction Debris & Rubble",
            titleTa: "சாலையோரம் குவிக்கப்பட்ட கட்டிட இடிபாடுகள்",
            description: "Unclaimed cement concrete debris and demolition soil blocking roadside.",
            imageUrl: "https://images.unsplash.com/photo-1605600659908-0ef719419d41?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Debris Accumulation",
            departmentId: "waste_management",
            complaintTypeId: "waste_accumulation_wm",
          },
          {
            id: "waste_accum_wm_2",
            title: "Concrete Waste Chunks Left on Footpath",
            titleTa: "நடைபாதையில் கொட்டப்பட்ட கான்கிரீட் பாளங்கள்",
            description: "Disused building materials and broken masonry hazard for pedestrians.",
            imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b2?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Concrete Rubble",
            departmentId: "waste_management",
            complaintTypeId: "waste_accumulation_wm",
          },
        ],
      },
    ],
  },
  {
    id: "parks",
    name: "Public Parks",
    nameTa: "பூங்காக்கள் & விளையாட்டு மைதானம்",
    icon: "park",
    categoryKey: "other",
    complaintTypes: [
      {
        id: "damaged_benches",
        name: "Damaged Benches",
        nameTa: "உடைந்த பூங்கா இருக்கைகள்",
        icon: "chair",
        samplePhotos: [
          {
            id: "park_bench_1",
            title: "Smashed Concrete / Cast Iron Park Bench",
            titleTa: "உடைந்த பூங்கா சிமெண்ட் இருக்கை",
            description: "Broken seat slats and exposed rusted metal frame posing injury danger.",
            imageUrl: "https://images.unsplash.com/photo-1519331379826-f10be5486c6f?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Broken Bench",
            departmentId: "parks",
            complaintTypeId: "damaged_benches",
          },
          {
            id: "park_bench_2",
            title: "Fractured Granite Sitting Slab",
            titleTa: "நடைபாதை கிரானைட் இருக்கை விரிசல்",
            description: "Heavy granite seating slab snapped in two pieces with sharp corners.",
            imageUrl: "https://images.unsplash.com/photo-1518458028785-8fbcd101ebb9?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Granite Slab Broken",
            departmentId: "parks",
            complaintTypeId: "damaged_benches",
          },
        ],
      },
      {
        id: "broken_play_equipment",
        name: "Broken Play Equipment",
        nameTa: "குழந்தைகள் விளையாட்டு உபகரணங்கள் பழுது",
        icon: "toys",
        samplePhotos: [
          {
            id: "park_play_1",
            title: "Damaged Children Swings & Broken Slide",
            titleTa: "குழந்தைகள் விளையாட்டு சறுக்கல் பழுது",
            description: "Snapped chain on swing set and cracked fiberglass slide surface.",
            imageUrl: "https://images.unsplash.com/photo-1519331379826-f10be5486c6f?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Play Equipment",
            departmentId: "parks",
            complaintTypeId: "broken_play_equipment",
          },
          {
            id: "park_play_2",
            title: "Rusted Seesaw and Snapped Monkey Bars",
            titleTa: "துருப்பிடித்த சீசா மற்றும் விளையாட்டு கம்பிகள்",
            description: "Rusted play equipment joints with high child safety hazard.",
            imageUrl: "https://images.unsplash.com/photo-1519331379826-f10be5486c6f?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Rusted Seesaw",
            departmentId: "parks",
            complaintTypeId: "broken_play_equipment",
          },
        ],
      },
      {
        id: "unmaintained_parks",
        name: "Unmaintained Parks & Overgrown Weeds",
        nameTa: "பராமரிப்பற்ற பூங்கா புல்வெளி & புதர்கள்",
        icon: "grass",
        samplePhotos: [
          {
            id: "park_unmaint_1",
            title: "Overgrown Thorny Bushes & Dry Vegetation",
            titleTa: "காய்ந்த புதர்கள் மற்றும் பராமரிப்பற்ற பூங்கா",
            description: "Uncut grass and weed proliferation obscuring jogging tracks.",
            imageUrl: "https://images.unsplash.com/photo-1519331379826-f10be5486c6f?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Unmaintained Park",
            departmentId: "parks",
            complaintTypeId: "unmaintained_parks",
          },
          {
            id: "park_unmaint_2",
            title: "Fallen Tree Branches Obstructing Walking Track",
            titleTa: "நடைபாதையில் முறிந்து விழுந்த மரக்கிளைகள்",
            description: "Heavy storm-blown tree branches blocking public jogging circuit.",
            imageUrl: "https://images.unsplash.com/photo-1508873696983-2df57046475b?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Fallen Branches",
            departmentId: "parks",
            complaintTypeId: "unmaintained_parks",
          },
        ],
      },
    ],
  },
  {
    id: "infrastructure",
    name: "Street / Public Infrastructure",
    nameTa: "பொது உள்கட்டமைப்பு & நடைபாதை",
    icon: "apartment",
    categoryKey: "other",
    complaintTypes: [
      {
        id: "broken_footpaths",
        name: "Broken Footpaths & Missing Pavers",
        nameTa: "உடைந்த நடைபாதை தரை ஓடுகள்",
        icon: "view_compact",
        samplePhotos: [
          {
            id: "infra_foot_1",
            title: "Dislodged Paver Blocks on Pedestrian Walkway",
            titleTa: "பெயர்ந்து கிடக்கும் நடைபாதை பேவர் பிளாக்",
            description: "Loose, cracked concrete pavers causing tripping hazard for elderly citizens.",
            imageUrl: "https://images.unsplash.com/photo-1518458028785-8fbcd101ebb9?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Broken Footpath",
            departmentId: "infrastructure",
            complaintTypeId: "broken_footpaths",
          },
          {
            id: "infra_foot_2",
            title: "Cracked Curbstone and Sunken Walkway Slab",
            titleTa: "உடைந்த நடைபாதை பக்கவாட்டு எல்லைக்கல்",
            description: "Damaged concrete curb exposing pedestrians to roadway traffic.",
            imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b2?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Cracked Curb",
            departmentId: "infrastructure",
            complaintTypeId: "broken_footpaths",
          },
        ],
      },
      {
        id: "damaged_structures",
        name: "Damaged Public Structures & Retaining Walls",
        nameTa: "சேதமடைந்த பொது கட்டமைப்புகள் / தடுப்புச்சுவர்",
        icon: "fence",
        samplePhotos: [
          {
            id: "infra_struct_1",
            title: "Cracked Concrete Bridge Parapet / Retaining Wall",
            titleTa: "விரிசல் விழுந்த பாலம் தடுப்புச்சுவர்",
            description: "Structural fracture along road culvert / protective guard wall.",
            imageUrl: "https://images.unsplash.com/photo-1584463699039-44446b7e0d37?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Damaged Structure",
            departmentId: "infrastructure",
            complaintTypeId: "damaged_structures",
          },
          {
            id: "infra_struct_2",
            title: "Broken Pedestrian Safety Railings",
            titleTa: "உடைந்த பாதசாரி பாதுகாப்பு இரும்பு தடுப்பு",
            description: "Smashed galvanized iron guardrail exposing deep canal bank.",
            imageUrl: "https://images.unsplash.com/photo-1508873696983-2df57046475b?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Broken Guardrail",
            departmentId: "infrastructure",
            complaintTypeId: "damaged_structures",
          },
        ],
      },
      {
        id: "open_manholes",
        name: "Open Manholes & Missing Covers",
        nameTa: "ஆபத்தான திறந்த கழிவுநீர் மூடி",
        icon: "radio_button_unchecked",
        samplePhotos: [
          {
            id: "infra_manhole_1",
            title: "Dangerous Uncovered Manhole Chamber",
            titleTa: "மூடியற்ற திறந்த சாக்கடை பள்ளம்",
            description: "Missing cast iron lid on busy road corner posing fatal fall hazard.",
            imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b2?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Open Manhole",
            departmentId: "infrastructure",
            complaintTypeId: "open_manholes",
          },
          {
            id: "infra_manhole_2",
            title: "Sunk & Broken Cast Iron Manhole Rim",
            titleTa: "உள்வாங்கிய சேதமடைந்த மேன்ஹோல்",
            description: "Fractured ring frame depressed 6 inches below active asphalt level.",
            imageUrl: "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&auto=format&fit=crop&q=80",
            badgeLabel: "Sunken Manhole",
            departmentId: "infrastructure",
            complaintTypeId: "open_manholes",
          },
        ],
      },
    ],
  },
];

// Helper to get department by ID
export function getDepartmentConfig(departmentId: string): DepartmentConfig | undefined {
  return MAJOR_DEPARTMENTS_CONFIG.find((d) => d.id === departmentId);
}

// Helper to get complaint types for a department
export function getComplaintTypesForDepartment(departmentId: string): ComplaintTypeConfig[] {
  const dept = getDepartmentConfig(departmentId);
  return dept ? dept.complaintTypes : [];
}

// Helper to get all sample photos for a department
export function getAllDepartmentSamplePhotos(departmentId: string): SampleProofPhoto[] {
  const dept = getDepartmentConfig(departmentId);
  if (!dept) return [];
  return dept.complaintTypes.flatMap((c) => c.samplePhotos);
}

// Helper to get sample photos for selected department and complaint type
export function getSamplePhotosForSelection(
  departmentId: string,
  complaintTypeId?: string
): SampleProofPhoto[] {
  const dept = getDepartmentConfig(departmentId);
  if (!dept) return [];

  if (complaintTypeId) {
    const cType = dept.complaintTypes.find((c) => c.id === complaintTypeId);
    if (cType && cType.samplePhotos.length > 0) {
      return cType.samplePhotos;
    }
  }

  // Fallback: all sample photos in department
  return dept.complaintTypes.flatMap((c) => c.samplePhotos);
}
