export type EventFilterCategory = 'all' | 'hardware' | 'software' | 'arena';

export type AccentTone = 'primary' | 'secondary' | 'tertiary';

export interface AboutPairItem {
  id: string;
  slotCode: string;
  metric: string;
  icon: string;
  kicker: string;
  title: string;
  description: string;
  mediaTitle: string;
  mediaSubtitle: string;
  mediaIcon: string;
  imageSrc: string;
  imageAlt: string;
  imageFit?: 'cover' | 'contain';
  imagePosition?: string;
  accent: AccentTone;
  mediaFirst: boolean;
}

export interface SubEventItem {
  name: string;
  format: string;
  teamSize: string;
}

export interface EventCategoryItem {
  id: string;
  category: Exclude<EventFilterCategory, 'all'>;
  sectorLabel: string;
  title: string;
  icon: string;
  description: string;
  statsLabel: string;
  registerUrl: string;
  accent: AccentTone;
  rotateDirection: 'cw' | 'ccw';
  venue: string;
  prizePool: string;
  scheduleSlot: string;
  eligibility: string;
  subEvents: SubEventItem[];
}

export interface TimelineDay {
  id: string;
  dayLabel: string;
  timeRange: string;
  title: string;
  description: string;
  accent: AccentTone;
  highlights: string[];
}

export interface SponsorItem {
  id: string;
  name: string;
  role: string;
  logoSrc: string;
  accent: AccentTone;
}

export interface OverviewPillarItem {
  id: string;
  value: string;
  title: string;
  description: string;
  actionLabel: string;
  href: string;
  icon: string;
  accent: AccentTone;
}

export const OVERVIEW_PILLARS: OverviewPillarItem[] = [
  {
    id: 'competitions',
    value: '42+',
    title: 'Competitive Tracks',
    description:
      'Robowars cage bouts, 24-hour AI hackathons, cybersecurity CTFs, PCB sprints, and XR arenas.',
    actionLabel: 'Browse 6 tracks',
    href: '#events',
    icon: 'precision_manufacturing',
    accent: 'primary',
  },
  {
    id: 'prizes',
    value: '₹4.5L+',
    title: 'Total Prize Pool',
    description:
      'Cash bounties, cloud compute credits, robotics hardware kits, and industry interview fast-tracks.',
    actionLabel: 'Explore rewards',
    href: '#events',
    icon: 'trophy',
    accent: 'secondary',
  },
  {
    id: 'footfall',
    value: '12,000+',
    title: 'Student Innovators',
    description:
      'Engineers from 85+ Mumbai and national colleges competing live across ACE labs and auditoriums.',
    actionLabel: 'About ACE campus',
    href: '#about',
    icon: 'groups',
    accent: 'tertiary',
  },
  {
    id: 'duration',
    value: '72 HRS',
    title: 'March 18–20, 2027',
    description:
      'Three continuous days of qualifiers, overnight coding sprints, drone heats, and grand finals.',
    actionLabel: 'View 3-day schedule',
    href: '#schedule',
    icon: 'schedule',
    accent: 'primary',
  },
];

export const ABOUT_PAIRS: AboutPairItem[] = [
  {
    id: 'naac-rigor',
    slotCode: 'MEDIA SLOT 01',
    metric: 'A+',
    icon: 'verified',
    kicker: 'NAAC ACCREDITED INSTITUTION',
    title: 'Academic & Research Rigor',
    description:
      'University of Mumbai affiliated engineering campus recognized for outcome-based technical education, applied research publications, and patent-filing student chapters.',
    mediaTitle: 'Atharva Campus & Auditorium',
    mediaSubtitle: 'MALAD WEST, MUMBAI · 16:9 VISUAL',
    mediaIcon: 'apartment',
    imageSrc: '/assets/aistudio/image_12444477.png',
    imageAlt: 'Keynote address inside the packed Atharva University Mumbai auditorium',
    imageFit: 'cover',
    imagePosition: 'object-top',
    accent: 'primary',
    mediaFirst: false,
  },
  {
    id: 'robotics-labs',
    slotCode: 'MEDIA SLOT 02',
    metric: '24H',
    icon: 'smart_toy',
    kicker: 'AUTONOMOUS ROBOTICS & AI LABS',
    title: 'Fabrication & GPU Testbeds',
    description:
      'Dedicated combat-bot fabrication bays, industrial robotic arm cells, and deep-learning compute clusters powering national Robowars and 24-hour hackathon finalists.',
    mediaTitle: 'Robotics Arena & Hardware Bay',
    mediaSubtitle: 'AUTONOMOUS PROTOTYPING · 16:9 VISUAL',
    mediaIcon: 'precision_manufacturing',
    imageSrc: '/assets/aistudio/image_706158e6.png',
    imageAlt: 'Atharva engineering students operating an industrial robotic arm inside the robotics bay',
    imageFit: 'cover',
    imagePosition: 'object-center',
    accent: 'secondary',
    mediaFirst: true,
  },
  {
    id: 'collegiate-scale',
    slotCode: 'MEDIA SLOT 03',
    metric: '85+',
    icon: 'public',
    kicker: 'NATIONAL COLLEGIATE GRID',
    title: 'Inter-Collegiate Scale',
    description:
      'Over 12,000 student innovators from 85+ engineering colleges converge annually on the Atharva campus across six competitive technical sectors.',
    mediaTitle: 'Atharva Educational Complex',
    mediaSubtitle: '12,000+ FOOTFALL · 16:9 VISUAL',
    mediaIcon: 'stadium',
    imageSrc: '/assets/aistudio/image_dfce8505.png',
    imageAlt: 'Aerial view of the Atharva College of Engineering campus buildings in Malad West, Mumbai',
    imageFit: 'cover',
    imagePosition: 'object-center',
    accent: 'tertiary',
    mediaFirst: false,
  },
  {
    id: 'live-evaluation',
    slotCode: 'MEDIA SLOT 04',
    metric: '40+',
    icon: 'trophy',
    kicker: 'INDUSTRY JURY & MENTORSHIP',
    title: 'Live Engineering Evaluation',
    description:
      'Every hardware build and software sprint is judged live by senior engineering leads, security researchers, and Mumbai deep-tech founders.',
    mediaTitle: 'Coding Arena & Jury Floor',
    mediaSubtitle: 'LIVE EVALUATION · 16:9 VISUAL',
    mediaIcon: 'memory',
    imageSrc: '/assets/aistudio/image_43460ff8.png',
    imageAlt: 'Student teams building software and hardware prototypes inside the Atharva College of Engineering lab',
    imageFit: 'cover',
    imagePosition: 'object-center',
    accent: 'primary',
    mediaFirst: true,
  },
];

export const EVENT_CATEGORIES: EventCategoryItem[] = [
  {
    id: 'robo-combat',
    category: 'hardware',
    sectorLabel: 'SECTOR: HARDWARE',
    title: 'Robo Combat',
    icon: 'precision_manufacturing',
    description:
      'Full-contact Robowars in the polycarbonate cage, PID line followers, and autonomous drone runs.',
    statsLabel: '8 EVENTS · ₹1.4L POOL',
    registerUrl: 'https://forms.gle/techithon27-robotics',
    accent: 'primary',
    rotateDirection: 'cw',
    venue: 'Polycarbonate Cage, ACE Courtyard',
    prizePool: '₹1,40,000',
    scheduleSlot: 'Day 1 Qualifiers & Day 3 Finale (Mar 18–20)',
    eligibility: 'UG / PG College Teams (Valid College ID)',
    subEvents: [
      { name: 'Robowars Heavyweight (15kg & 30kg)', format: '3-min Knockout Bouts', teamSize: '2–5 Engineers' },
      { name: 'Autonomous Drone Prix', format: 'Timed FPV Obstacle Course', teamSize: '2–4 Engineers' },
      { name: 'Hyperion Line Follower', format: 'PID High-Speed Track', teamSize: '1–3 Engineers' },
    ],
  },
  {
    id: 'ai-code',
    category: 'software',
    sectorLabel: 'SECTOR: SOFTWARE',
    title: 'AI & Code',
    icon: 'terminal',
    description:
      '24-hour flagship Hackithon, algorithmic speed-coding sprints, and applied generative AI model optimization challenges.',
    statsLabel: '10 EVENTS · ₹1.5L POOL',
    registerUrl: 'https://forms.gle/techithon27-ai-code',
    accent: 'secondary',
    rotateDirection: 'ccw',
    venue: 'AI Compute Lab & Block B Floors 3–4',
    prizePool: '₹1,50,000',
    scheduleSlot: 'Day 1–2 Continuous Sprint (Mar 18–19)',
    eligibility: 'All Engineering & CS/IT Students',
    subEvents: [
      { name: 'Hackithon 24H Flagship', format: '24-Hour Build + Live Pitch', teamSize: '2–4 Developers' },
      { name: 'Code Combat ICPC Sprint', format: '90-Min Algorithmic Ladder', teamSize: '1–2 Developers' },
      { name: 'Edge LLM Quantization Challenge', format: 'Latency vs Accuracy Eval', teamSize: '1–3 Developers' },
    ],
  },
  {
    id: 'cyber-ctf',
    category: 'software',
    sectorLabel: 'SECTOR: SECURITY',
    title: 'Cyber & CTF',
    icon: 'shield_lock',
    description:
      'Jeopardy-style Capture The Flag, binary reverse engineering, packet forensics, and live red-team defense simulations.',
    statsLabel: '6 EVENTS · ₹60K POOL',
    registerUrl: 'https://forms.gle/techithon27-cybersec',
    accent: 'tertiary',
    rotateDirection: 'cw',
    venue: 'Network Security Lab, Block A',
    prizePool: '₹60,000',
    scheduleSlot: 'Day 2 Live Arena (Mar 19 · 10:00–19:00)',
    eligibility: 'Solo & Squad Security Researchers',
    subEvents: [
      { name: 'ZeroDay Jeopardy CTF', format: '6-Hour Pwn / Crypto / Web', teamSize: '1–4 Researchers' },
      { name: 'Red-Team SOC Defense', format: 'Live Attack-Defense Subnet', teamSize: '2–3 Researchers' },
      { name: 'PCAP Forensics Sprint', format: 'Incident Triage Timed Lab', teamSize: '1–2 Researchers' },
    ],
  },
  {
    id: 'esports-xr',
    category: 'arena',
    sectorLabel: 'SECTOR: ARENA',
    title: 'Esports & XR',
    icon: 'sports_esports',
    description:
      'High-refresh LAN tournaments, spatial VR flight simulators, and telemetry-driven sim-racing time trials.',
    statsLabel: '7 EVENTS · ₹50K POOL',
    registerUrl: 'https://forms.gle/techithon27-esports',
    accent: 'secondary',
    rotateDirection: 'ccw',
    venue: 'ACE Main Auditorium & XR Pod',
    prizePool: '₹50,000',
    scheduleSlot: 'Day 2 Semis & Day 3 Finals (Mar 19–20)',
    eligibility: 'Inter-Collegiate Players & XR Builders',
    subEvents: [
      { name: 'Valorant LAN Championship', format: 'Double-Elimination 5v5', teamSize: '5 Players' },
      { name: 'Telemetry Sim-Racing Cup', format: 'Direct-Drive Rig Time Trial', teamSize: 'Solo' },
      { name: 'Spatial XR Drone Arena', format: 'VR Headset Flight Circuit', teamSize: 'Solo / Duo' },
    ],
  },
  {
    id: 'iot-hardware',
    category: 'hardware',
    sectorLabel: 'SECTOR: EMBEDDED',
    title: 'IoT & Hardware',
    icon: 'memory',
    description:
      'Rapid PCB layout sprints, edge-AI sensor networks, and smart urban infrastructure hardware prototyping.',
    statsLabel: '6 EVENTS · ₹50K POOL',
    registerUrl: 'https://forms.gle/techithon27-iot-forge',
    accent: 'primary',
    rotateDirection: 'cw',
    venue: 'Electronics & Embedded Systems Bay',
    prizePool: '₹50,000',
    scheduleSlot: 'Day 2 Build & Day 3 Expo (Mar 19–20)',
    eligibility: 'Hardware & Embedded Student Teams',
    subEvents: [
      { name: 'KiCad 4-Hour PCB Forge', format: 'Schematic-to-Gerber Sprint', teamSize: '1–2 Engineers' },
      { name: 'Smart Grid Sensor Expo', format: 'Working Prototype Jury Eval', teamSize: '2–4 Engineers' },
      { name: 'FPGA Timing Closure Duel', format: 'Verilog Synthesis Challenge', teamSize: '1–2 Engineers' },
    ],
  },
  {
    id: 'tech-keynotes',
    category: 'arena',
    sectorLabel: 'SECTOR: SUMMIT',
    title: 'Tech Keynotes',
    icon: 'rocket_launch',
    description:
      'Hands-on WebGL shader labs, quantum computing primers, and founder fireside briefings at the ACE Auditorium.',
    statsLabel: '5 SESSIONS · OPEN PASS',
    registerUrl: 'https://forms.gle/techithon27-workshops',
    accent: 'tertiary',
    rotateDirection: 'ccw',
    venue: 'ACE Auditorium & Seminar Hall 1',
    prizePool: 'Certified Pass',
    scheduleSlot: 'Day 1–3 Scheduled Sessions (Mar 18–20)',
    eligibility: 'Open to All Registered Students',
    subEvents: [
      { name: 'Real-Time WebGL & GLSL Shaders', format: '90-Min Hands-On Workshop', teamSize: 'Individual' },
      { name: 'Quantum Circuits in Qiskit', format: 'Lab Briefing & Simulation', teamSize: 'Individual' },
      { name: 'Mumbai Deep-Tech Founders Panel', format: 'Keynote & Live Q&A', teamSize: 'Open Pass' },
    ],
  },
];

export const TIMELINE_DAYS: TimelineDay[] = [
  {
    id: 'day-01',
    dayLabel: 'DAY 01 · MARCH 18, 2027',
    timeRange: '08:30 – 22:00 IST',
    title: 'Ignition, Keynotes & Qualifiers',
    description:
      'Campus gates open at Atharva College of Engineering with the opening keynote, Hackithon 24H problem statement drop, and Robowars weight-class tech checks.',
    accent: 'primary',
    highlights: [
      '09:00 · Opening Keynote',
      '11:30 · Hackithon Kickoff',
      '16:00 · Robo Qualifiers',
    ],
  },
  {
    id: 'day-02',
    dayLabel: 'DAY 02 · MARCH 19, 2027',
    timeRange: '09:00 – 21:30 IST',
    title: 'Arena Finals, Drone Prix & CTF',
    description:
      'Autonomous drone obstacle heats, live Red-Team Capture The Flag attack-defense rounds, and Esports LAN knockout brackets across the main auditorium.',
    accent: 'secondary',
    highlights: [
      '10:00 · Drone Prix Heats',
      '13:30 · CTF Live Arena',
      '18:00 · XR & LAN Semis',
    ],
  },
  {
    id: 'day-03',
    dayLabel: 'DAY 03 · MARCH 20, 2027',
    timeRange: '09:30 – 20:00 IST',
    title: 'Championship Finals & Tech Expo',
    description:
      'Hardware & IoT prototype judging, heavyweight Robowars grand finale inside the main arena, and ₹4.5L+ prize distribution ceremony.',
    accent: 'tertiary',
    highlights: [
      '10:30 · IoT Hardware Expo',
      '15:00 · Robowars Finale',
      '18:30 · Awards & Closing',
    ],
  },
];

export const SPONSORS: SponsorItem[] = [
  {
    id: 'tcs',
    name: 'TCS',
    role: 'TITLE ENTERPRISE PARTNER',
    logoSrc: '/assets/sponsors/tcs.png',
    accent: 'primary',
  },
  {
    id: 'infosys',
    name: 'Infosys',
    role: 'DIGITAL INNOVATION PARTNER',
    logoSrc: '/assets/sponsors/infosys.png',
    accent: 'tertiary',
  },
  {
    id: 'hcl',
    name: 'HCLTech',
    role: 'ENGINEERING TRACK PARTNER',
    logoSrc: '/assets/sponsors/hcl.png',
    accent: 'primary',
  },
  {
    id: 'wipro',
    name: 'Wipro',
    role: 'CLOUD & AI PARTNER',
    logoSrc: '/assets/sponsors/wipro.png',
    accent: 'secondary',
  },
  {
    id: 'accenture',
    name: 'Accenture',
    role: 'TECH CONSULTING PARTNER',
    logoSrc: '/assets/sponsors/accenture.png',
    accent: 'secondary',
  },
  {
    id: 'ibm',
    name: 'IBM',
    role: 'QUANTUM & AI PARTNER',
    logoSrc: '/assets/sponsors/ibm.png',
    accent: 'tertiary',
  },
  {
    id: 'capgemini',
    name: 'Capgemini',
    role: 'SOFTWARE SPRINT PARTNER',
    logoSrc: '/assets/sponsors/capgemini.png',
    accent: 'primary',
  },
  {
    id: 'cognizant',
    name: 'Cognizant',
    role: 'PLATFORM ENGINEERING',
    logoSrc: '/assets/sponsors/cognizant.png',
    accent: 'tertiary',
  },
  {
    id: 'tech-mahindra',
    name: 'Tech Mahindra',
    role: 'CONNECTIVITY & IOT PARTNER',
    logoSrc: '/assets/sponsors/tech_mahindra.png',
    accent: 'secondary',
  },
  {
    id: 'deloitte',
    name: 'Deloitte',
    role: 'STRATEGY & CYBER PARTNER',
    logoSrc: '/assets/sponsors/deloitte.png',
    accent: 'primary',
  },
];
