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

export type EventRegistrationType = 'individual' | 'team';

export interface EventCategoryItem {
  id: string;
  _id: string;
  slug?: string;
  filterGroup: Exclude<EventFilterCategory, 'all'>;
  category: string;
  title: string;
  icon: string;
  description: string;
  registrationType: EventRegistrationType;
  minTeamSize: number;
  maxTeamSize: number;
  registrationFee: number;
  isActive: boolean;
  registrationDeadline: string;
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
