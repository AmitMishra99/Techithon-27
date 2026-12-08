import Event from "../models/Event.js";

export const TECHITHON_EVENTS = [
  {
    slug: "robo-combat",
    filterGroup: "hardware",
    category: "Robotics & Hardware",
    title: "Robowars & Drone Prix",
    icon: "precision_manufacturing",
    description:
      "Full-contact Robowars in the polycarbonate cage, PID line followers, and autonomous drone obstacle runs.",
    registrationType: "team",
    minTeamSize: 2,
    maxTeamSize: 5,
    registrationFee: 500,
    isActive: true,
    registrationDeadline: new Date("2027-03-14T23:59:59+05:30"),
    accent: "primary",
    rotateDirection: "cw",
    venue: "Polycarbonate Cage, ACE Courtyard",
    prizePool: "₹1,40,000",
    scheduleSlot: "Day 1 Qualifiers & Day 3 Finale (Mar 18–20)",
    eligibility: "UG / PG College Teams (Valid College ID)",
    subEvents: [
      {
        name: "Robowars Heavyweight (15kg & 30kg)",
        format: "3-min Knockout Bouts",
        teamSize: "2–5 Engineers",
      },
      {
        name: "Autonomous Drone Prix",
        format: "Timed FPV Obstacle Course",
        teamSize: "2–4 Engineers",
      },
      {
        name: "Hyperion Line Follower",
        format: "PID High-Speed Track",
        teamSize: "2–3 Engineers",
      },
    ],
  },
  {
    slug: "hackithon-24h",
    filterGroup: "software",
    category: "AI & Software",
    title: "Hackithon 24H Flagship",
    icon: "terminal",
    description:
      "24-hour flagship software and applied generative AI hackathon building production prototypes under live mentor reviews.",
    registrationType: "team",
    minTeamSize: 2,
    maxTeamSize: 4,
    registrationFee: 400,
    isActive: true,
    registrationDeadline: new Date("2027-03-12T23:59:59+05:30"),
    accent: "secondary",
    rotateDirection: "ccw",
    venue: "AI Compute Lab & Block B Floors 3–4",
    prizePool: "₹1,50,000",
    scheduleSlot: "Day 1–2 Continuous Sprint (Mar 18–19)",
    eligibility: "All Engineering, CS, IT & Science Students",
    subEvents: [
      {
        name: "Hackithon 24H Flagship",
        format: "24-Hour Build + Live Pitch",
        teamSize: "2–4 Developers",
      },
      {
        name: "Edge LLM Optimization Track",
        format: "Latency vs Accuracy Eval",
        teamSize: "2–4 Developers",
      },
      {
        name: "Full-Stack Rapid Prototype",
        format: "Architecture & Demo Jury",
        teamSize: "2–4 Developers",
      },
    ],
  },
  {
    slug: "code-combat-solo",
    filterGroup: "software",
    category: "Competitive Coding",
    title: "Code Combat ICPC Sprint",
    icon: "code",
    description:
      "Solo 90-minute algorithmic problem-solving ladder testing data structures, graph theory, and optimization speed.",
    registrationType: "individual",
    minTeamSize: 1,
    maxTeamSize: 1,
    registrationFee: 150,
    isActive: true,
    registrationDeadline: new Date("2027-03-15T23:59:59+05:30"),
    accent: "tertiary",
    rotateDirection: "cw",
    venue: "Systems Lab 2, Block B",
    prizePool: "₹45,000",
    scheduleSlot: "Day 1 Afternoon Sprint (Mar 18 · 14:00–16:30)",
    eligibility: "Individual Undergraduate & Postgraduate Students",
    subEvents: [
      {
        name: "Qualifier Speed Round",
        format: "45-Min Online Judge",
        teamSize: "Individual (1)",
      },
      {
        name: "Grand Finale Ladder",
        format: "45-Min Live Leaderboard",
        teamSize: "Individual (1)",
      },
    ],
  },
  {
    slug: "cyber-ctf",
    filterGroup: "software",
    category: "Cybersecurity",
    title: "ZeroDay CTF & SOC Arena",
    icon: "shield_lock",
    description:
      "Jeopardy-style Capture The Flag, binary reverse engineering, packet forensics, and live red-team defense simulations.",
    registrationType: "team",
    minTeamSize: 2,
    maxTeamSize: 3,
    registrationFee: 300,
    isActive: true,
    registrationDeadline: new Date("2027-03-14T23:59:59+05:30"),
    accent: "tertiary",
    rotateDirection: "cw",
    venue: "Network Security Lab, Block A",
    prizePool: "₹60,000",
    scheduleSlot: "Day 2 Live Arena (Mar 19 · 10:00–19:00)",
    eligibility: "Collegiate Security Squads (2–3 Members)",
    subEvents: [
      {
        name: "ZeroDay Jeopardy CTF",
        format: "6-Hour Pwn / Crypto / Web",
        teamSize: "2–3 Researchers",
      },
      {
        name: "Red-Team SOC Defense",
        format: "Live Attack-Defense Subnet",
        teamSize: "2–3 Researchers",
      },
      {
        name: "PCAP Forensics Sprint",
        format: "Incident Triage Timed Lab",
        teamSize: "2–3 Researchers",
      },
    ],
  },
  {
    slug: "iot-hardware",
    filterGroup: "hardware",
    category: "Embedded & IoT",
    title: "IoT & PCB Hardware Forge",
    icon: "memory",
    description:
      "Rapid KiCad PCB layout sprints, edge-AI sensor networks, and smart urban infrastructure hardware prototyping.",
    registrationType: "team",
    minTeamSize: 2,
    maxTeamSize: 4,
    registrationFee: 350,
    isActive: true,
    registrationDeadline: new Date("2027-03-13T23:59:59+05:30"),
    accent: "primary",
    rotateDirection: "cw",
    venue: "Electronics & Embedded Systems Bay",
    prizePool: "₹50,000",
    scheduleSlot: "Day 2 Build & Day 3 Expo (Mar 19–20)",
    eligibility: "Hardware & Embedded Student Teams",
    subEvents: [
      {
        name: "KiCad 4-Hour PCB Forge",
        format: "Schematic-to-Gerber Sprint",
        teamSize: "2–4 Engineers",
      },
      {
        name: "Smart Grid Sensor Expo",
        format: "Working Prototype Jury Eval",
        teamSize: "2–4 Engineers",
      },
      {
        name: "FPGA Timing Closure Duel",
        format: "Verilog Synthesis Challenge",
        teamSize: "2–3 Engineers",
      },
    ],
  },
  {
    slug: "sim-racing-xr",
    filterGroup: "arena",
    category: "Arena & XR",
    title: "Telemetry Sim-Racing & XR",
    icon: "sports_esports",
    description:
      "Solo direct-drive sim-racing telemetry time trials and spatial VR flight simulator runs inside the ACE XR Pod.",
    registrationType: "individual",
    minTeamSize: 1,
    maxTeamSize: 1,
    registrationFee: 0,
    isActive: true,
    registrationDeadline: new Date("2027-03-16T23:59:59+05:30"),
    accent: "secondary",
    rotateDirection: "ccw",
    venue: "ACE Main Auditorium & XR Pod",
    prizePool: "₹35,000",
    scheduleSlot: "Day 2 Semis & Day 3 Finals (Mar 19–20)",
    eligibility: "Open to All Verified College Students",
    subEvents: [
      {
        name: "Telemetry Sim-Racing Cup",
        format: "Direct-Drive Rig Time Trial",
        teamSize: "Individual (1)",
      },
      {
        name: "Spatial XR Drone Circuit",
        format: "VR Headset Timed Flight",
        teamSize: "Individual (1)",
      },
    ],
  },
];

export const seedEventsIfEmpty = async () => {
  const existingCount = await Event.countDocuments();
  if (existingCount > 0) {
    return 0;
  }

  const inserted = await Event.insertMany(TECHITHON_EVENTS, { ordered: true });
  console.log(`Seeded ${inserted.length} events into MongoDB events collection`);
  return inserted.length;
};

export const upsertDefaultEvents = async () => {
  let processed = 0;
  for (const eventData of TECHITHON_EVENTS) {
    await Event.findOneAndUpdate(
      { $or: [{ slug: eventData.slug }, { title: eventData.title }] },
      { $set: eventData },
      { upsert: true, new: true, runValidators: true }
    );
    processed += 1;
  }
  return processed;
};
