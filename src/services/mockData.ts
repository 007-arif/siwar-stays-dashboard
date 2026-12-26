import { addDaysISO } from "@/lib/dates";
import type {
  AuditLog,
  Channel,
  ChatLog,
  Guest,
  ISODate,
  MaintenanceTicket,
  OperationsTask,
  Reservation,
  ReservationStatus,
  Technician,
  Unit,
  User,
} from "@/types";

export interface Db {
  users: User[];
  units: Unit[];
  guests: Guest[];
  reservations: Reservation[];
  technicians: Technician[];
  tickets: MaintenanceTicket[];
  auditLogs: AuditLog[];
  chatLogs: ChatLog[];
  operationsTasks: OperationsTask[];
}

const users: User[] = [
  { id: "usr-hq-1", name: "Karim Arif", role: "super_admin", assignedArea: "HQ", managerId: null, phone: "+20 100 555 0101" },
  { id: "usr-am-1", name: "Nour El-Din Fahmy", role: "area_manager", assignedArea: "Zamalek", managerId: null, phone: "+20 101 555 0142" },
  { id: "usr-am-2", name: "Salma Abdelrahman", role: "area_manager", assignedArea: "Maadi Corniche", managerId: null, phone: "+20 102 555 0177" },
  { id: "usr-am-3", name: "Tarek Mansour", role: "area_manager", assignedArea: "Garden City", managerId: null, phone: "+20 106 555 0119" },
  { id: "usr-hk-1", name: "Fatma Sayed", role: "housekeeper", assignedArea: "Zamalek", managerId: "usr-am-1", phone: "+20 111 555 0133" },
  { id: "usr-hk-2", name: "Mona Abdallah", role: "housekeeper", assignedArea: "Zamalek", managerId: "usr-am-1", phone: "+20 112 555 0164" },
  { id: "usr-hk-3", name: "Samir Atef", role: "housekeeper", assignedArea: "Maadi Corniche", managerId: "usr-am-2", phone: "+20 114 555 0188" },
  { id: "usr-hk-4", name: "Aya Lotfy", role: "housekeeper", assignedArea: "Garden City", managerId: "usr-am-3", phone: "+20 115 555 0126" },
];

type UnitSeed = [id: string, room: string, floor: number, capacity: number, bedrooms: number, rate: number];
const buildings: { building: string; label: string; area: string; managerId: string; units: UnitSeed[] }[] = [
  {
    building: "Zamalek Tower",
    label: "Zamalek Tower",
    area: "Zamalek",
    managerId: "usr-am-1",
    units: [
      ["u-a2", "A2", 2, 2, 1, 4200],
      ["u-a6", "A6", 6, 4, 2, 6800],
      ["u-a9", "A9", 9, 4, 2, 7200],
      ["u-a11", "A11", 11, 6, 3, 9800],
    ],
  },
  {
    building: "Nile View Suites",
    label: "Nile View Suite",
    area: "Maadi Corniche",
    managerId: "usr-am-2",
    units: [
      ["u-b4", "B4", 4, 2, 1, 3900],
      ["u-b7", "B7", 7, 3, 1, 4600],
      ["u-b12", "B12", 12, 4, 2, 7500],
      ["u-b15", "B15", 15, 5, 3, 10500],
    ],
  },
  {
    building: "Garden City Residence",
    label: "Garden City",
    area: "Garden City",
    managerId: "usr-am-3",
    units: [
      ["u-c1", "C1", 1, 2, 1, 3600],
      ["u-c3", "C3", 3, 3, 1, 4400],
      ["u-c5", "C5", 5, 4, 2, 6200],
      ["u-c8", "C8", 8, 4, 2, 6900],
    ],
  },
];

type GuestSeed = [name: string, nationality: string, cleared: boolean, prefs: string[]];
const guestSeeds: GuestSeed[] = [
  ["Omar Hassan", "Egyptian", true, ["High floor", "Late check-out", "Extra pillows"]],
  ["Lina Mostafa", "Egyptian", false, ["Quiet unit", "Baby cot"]],
  ["Karim Salah", "Egyptian", true, ["Airport pickup", "Nile view"]],
  ["Mahmoud Ali", "Egyptian", true, ["Early check-in"]],
  ["Yasmin El-Sayed", "Egyptian", false, ["Non-smoking", "Workspace desk"]],
  ["Hany Abdelaziz", "Egyptian", false, ["Parking spot"]],
  ["Nadia Farouk", "Egyptian", true, ["Weekly housekeeping", "Nile view"]],
  ["Sherif Mansour", "Egyptian", true, ["Late check-out"]],
  ["Dina Khalil", "Egyptian", true, ["Hypoallergenic bedding"]],
  ["Ahmed Tantawy", "Egyptian", false, ["Airport pickup"]],
  ["Rania Gamal", "Egyptian", true, ["High floor", "Fresh flowers on arrival"]],
  ["Mostafa Ibrahim", "Egyptian", false, ["Ground floor"]],
  ["Sara Nabil", "Egyptian", true, ["Workspace desk", "Fast Wi-Fi"]],
  ["Youssef Shaker", "Egyptian", true, ["Parking spot"]],
  ["Mariam Fathy", "Egyptian", true, ["Quiet unit"]],
  ["Tamer Raafat", "Egyptian", true, ["Nile view", "Daily housekeeping"]],
  ["Heba Zaki", "Egyptian", false, ["Baby cot", "Early check-in"]],
  ["Khaled Naguib", "Egyptian", true, ["Extra towels"]],
  ["Farida Soliman", "Egyptian", true, ["Non-smoking"]],
  ["Amr Sabry", "Egyptian", true, ["Late check-out", "Arabic coffee set"]],
  ["Laila Hegazy", "Egyptian", false, ["High floor"]],
  ["Ziad Barakat", "Egyptian", true, ["Airport pickup"]],
  ["Sophie Laurent", "French", false, ["Nile view", "English-speaking host"]],
  ["James Whitaker", "British", true, ["Workspace desk", "Late check-out"]],
  ["Nermeen Adel", "Egyptian", true, ["Weekly housekeeping"]],
  ["Hossam Refaat", "Egyptian", false, ["Parking spot"]],
];

/** [guestIdx, unitIdx, startOffsetFromToday, nights, channel, paidFraction, notes, statusOverride?] */
type StaySeed = [number, number, number, number, Channel, number, string, ReservationStatus?];
const staySeeds: StaySeed[] = [
  // Zamalek Tower
  [0, 0, -3, 4, "airbnb", 1, "Returning guest. Requested late check-out if available."],
  [1, 0, 1, 3, "booking", 0.3, "Travelling with an infant — baby cot requested."],
  [12, 0, 6, 3, "direct", 0.5, "Corporate stay, invoice to company."],
  [2, 1, -5, 5, "booking", 1, "Airport transfer booked for departure day."],
  [3, 1, 0, 3, "airbnb", 1, "Arriving around 16:00 from Alexandria."],
  [13, 1, 4, 3, "agoda", 0.2, ""],
  [14, 2, -6, 4, "agoda", 1, ""],
  [4, 2, 0, 5, "booking", 0.5, "National ID copy still pending — guest will send via WhatsApp."],
  [5, 3, -2, 4, "whatsapp", 0.6, "Checked in before documents were verified. Balance due on departure."],
  [15, 3, 2, 4, "airbnb", 1, "Anniversary stay — fresh flowers on arrival."],
  // Nile View Suites
  [6, 4, -4, 4, "airbnb", 1, "", "checked_out"],
  [7, 4, 0, 2, "direct", 1, "Paid in full by bank transfer."],
  [16, 4, 3, 5, "booking", 0.25, "Passport scan not yet received."],
  [8, 5, -1, 4, "booking", 1, "Hypoallergenic bedding prepared."],
  [17, 5, 5, 2, "whatsapp", 0, "Hold confirmed over WhatsApp, deposit pending."],
  [10, 6, -7, 4, "direct", 1, ""],
  [9, 6, 0, 4, "agoda", 0.4, "Late arrival expected after 22:00. Passport copies not received."],
  [22, 6, 5, 4, "airbnb", 1, "International guest — passport and entry stamp required at check-in."],
  [11, 7, -3, 2, "booking", 1, ""],
  [23, 7, 1, 2, "booking", 1, "Business traveller, needs invoice."],
  [10, 7, 4, 3, "direct", 0.5, "Returning guest, prefers high floor."],
  // Garden City Residence
  [18, 8, -2, 3, "agoda", 1, ""],
  [11, 8, 1, 4, "whatsapp", 0.3, "ID verification outstanding from previous stay."],
  [21, 9, -4, 3, "airbnb", 1, ""],
  [19, 9, 0, 1, "whatsapp", 1, "One-night stay, regular guest."],
  [20, 9, 2, 2, "booking", 0.5, ""],
  [13, 10, -1, 1, "direct", 1, "Parking spot reserved."],
  [14, 10, 1, 2, "airbnb", 1, ""],
  [12, 11, -1, 3, "airbnb", 1, "Needs fast Wi-Fi for remote work."],
  [16, 11, -9, 2, "booking", 0, "Cancelled by guest — free cancellation window.", "cancelled"],
];

/** Historic stays: [guestIdx, unitIdx, daysAgoCheckout, nights, channel] */
const pastSeeds: [number, number, number, number, Channel][] = [
  [0, 1, 60, 3, "airbnb"], [0, 5, 150, 4, "direct"], [0, 9, 260, 2, "booking"],
  [2, 0, 45, 2, "booking"], [2, 6, 200, 5, "booking"],
  [3, 4, 120, 3, "airbnb"],
  [6, 8, 95, 2, "airbnb"], [6, 2, 180, 3, "direct"], [6, 10, 300, 4, "airbnb"],
  [8, 3, 70, 3, "booking"],
  [10, 7, 110, 2, "direct"], [10, 11, 220, 3, "direct"],
  [12, 9, 130, 4, "airbnb"],
  [13, 5, 100, 2, "agoda"],
  [15, 0, 200, 3, "airbnb"], [15, 2, 320, 2, "airbnb"],
  [17, 6, 140, 3, "whatsapp"],
  [18, 1, 170, 2, "agoda"],
  [19, 10, 50, 1, "whatsapp"], [19, 4, 160, 2, "whatsapp"], [19, 8, 240, 3, "direct"], [19, 3, 330, 2, "direct"],
  [21, 11, 190, 3, "airbnb"],
  [23, 7, 250, 4, "booking"],
  [24, 2, 110, 3, "direct"], [24, 5, 230, 2, "airbnb"],
  [25, 9, 400, 2, "booking"],
];

const refPrefix: Record<Channel, string> = {
  booking: "BDC",
  airbnb: "HM",
  agoda: "AGD",
  whatsapp: "WA",
  direct: "DIR",
};

const pad = (n: number, len = 2) => String(n).padStart(len, "0");
const at = (date: ISODate, time: string) => `${date}T${time}:00`;

/** Builds the whole mock database relative to `today`, so every date picker has data. */
export function createSeed(today: ISODate): Db {
  const units: Unit[] = buildings.flatMap((b) =>
    b.units.map(
      ([id, room, floor, capacity, bedrooms, rate]): Unit => ({
        id,
        name: `${b.label} ${room}`,
        building: b.building,
        floor,
        room,
        area: b.area,
        capacity,
        bedrooms,
        baseRateEGP: rate,
        areaManagerId: b.managerId,
        status: "available",
      }),
    ),
  );

  const guests: Guest[] = guestSeeds.map(([fullName, nationality, cleared, preferences], i) => {
    const slug = fullName.toLowerCase().replace(/[^a-z]+/g, ".");
    return {
      id: `gst-${pad(i + 1)}`,
      fullName,
      phone: `+20 1${i % 3}${(i * 7) % 10} ${pad(400 + i * 13, 3)} ${pad(1000 + i * 271, 4)}`,
      email: `${slug}@example.com`,
      nationality,
      clearanceStatus: cleared ? "cleared" : "not_cleared",
      passportVerified: cleared,
      documents: {
        passportReceived: cleared || i % 2 === 1,
        passportVerified: cleared,
        entryStampChecked: cleared,
        registrationFormSigned: cleared || i % 4 === 0,
      },
      lifetimeValueEGP: 0,
      totalStays: 0,
      preferences,
    };
  });

  const reservations: Reservation[] = [];
  const push = (
    gi: number,
    ui: number,
    start: number,
    nights: number,
    channel: Channel,
    paid: number,
    notes: string,
    override?: ReservationStatus,
  ) => {
    const guest = guests[gi];
    const unit = units[ui];
    if (!guest || !unit) return;
    const end = start + nights;
    const status: ReservationStatus =
      override ?? (end < 0 ? "checked_out" : start < 0 ? "checked_in" : "upcoming");
    const total = unit.baseRateEGP * nights;
    const n = 1001 + reservations.length;
    reservations.push({
      id: `RSV-${n}`,
      guestId: guest.id,
      unitId: unit.id,
      channel,
      checkInDate: addDaysISO(today, start),
      checkOutDate: addDaysISO(today, end),
      checkInTime: "15:00",
      checkOutTime: "12:00",
      nights,
      bookingDate: addDaysISO(today, start - 6 - ((gi * 5 + ui * 3) % 21)),
      amountPaidEGP: Math.round((total * paid) / 50) * 50,
      totalAmountEGP: total,
      status,
      turnaroundStatus:
        status === "checked_out" ? (end >= -1 ? "needs_cleaning" : "ready") : "occupied",
      notes,
      externalRef: `${refPrefix[channel]}-${(n * 7919) % 900000 + 100000}`,
      idempotencyKey: `${channel}:${refPrefix[channel]}-${(n * 7919) % 900000 + 100000}:v1`,
    });
  };
  staySeeds.forEach((s) => push(...s));
  pastSeeds.forEach(([gi, ui, ago, nights, ch]) => push(gi, ui, -ago - nights, nights, ch, 1, ""));

  // Derived guest aggregates and live unit status.
  for (const g of guests) {
    const mine = reservations.filter((r) => r.guestId === g.id && r.status !== "cancelled");
    g.lifetimeValueEGP = mine.reduce((sum, r) => sum + r.amountPaidEGP, 0);
    g.totalStays = mine.filter((r) => r.status !== "upcoming").length;
  }
  for (const u of units) {
    if (reservations.some((r) => r.unitId === u.id && r.status === "checked_in")) u.status = "occupied";
  }
  const setStatus = (id: string, status: Unit["status"]) => {
    const u = units.find((x) => x.id === id);
    if (u) u.status = status;
  };
  setStatus("u-b4", "cleaning");
  setStatus("u-b15", "maintenance");

  const technicians: Technician[] = [
    { id: "tech-1", name: "Hassan El-Masry", specialty: "AC & HVAC" },
    { id: "tech-2", name: "Wael Ramadan", specialty: "Plumbing" },
    { id: "tech-3", name: "Ibrahim Saad", specialty: "Electrical" },
    { id: "tech-4", name: "Mina Girgis", specialty: "Carpentry & General" },
  ];

  const d = (offset: number, time: string) => at(addDaysISO(today, offset), time);
  const tickets: MaintenanceTicket[] = [
    { id: "MT-2041", unitId: "u-a11", guestId: "gst-06", title: "AC not cooling in master bedroom", description: "Guest reports warm air only since last night. Thermostat set to 20°C.", priority: "high", source: "whatsapp", status: "assigned", assignedTo: "tech-1", eta: d(0, "14:30"), createdAt: d(0, "08:12") },
    { id: "MT-2042", unitId: "u-b15", guestId: null, title: "Water leak under kitchen sink", description: "Found during pre-arrival inspection. Cabinet base is wet; unit blocked until fixed.", priority: "emergency", source: "inspection", status: "assigned", assignedTo: "tech-2", eta: d(0, "11:00"), createdAt: d(0, "07:40") },
    { id: "MT-2043", unitId: "u-a2", guestId: "gst-01", title: "Wi-Fi router dropping connection", description: "Intermittent disconnects every 20–30 minutes.", priority: "standard", source: "whatsapp", status: "open", assignedTo: null, eta: null, createdAt: d(0, "09:55") },
    { id: "MT-2044", unitId: "u-c8", guestId: "gst-13", title: "Bathroom extractor fan noisy", description: "Rattling noise when fan is on.", priority: "standard", source: "manual", status: "open", assignedTo: null, eta: null, createdAt: d(-1, "18:20") },
    { id: "MT-2045", unitId: "u-b7", guestId: "gst-09", title: "Power socket sparking near desk", description: "Guest unplugged devices. Socket taped off by housekeeping.", priority: "emergency", source: "whatsapp", status: "open", assignedTo: null, eta: null, createdAt: d(0, "10:05") },
    { id: "MT-2046", unitId: "u-c3", guestId: null, title: "Balcony door handle loose", description: "Noted during turnaround inspection.", priority: "standard", source: "inspection", status: "assigned", assignedTo: "tech-4", eta: d(1, "10:00"), createdAt: d(-1, "13:10") },
    { id: "MT-2047", unitId: "u-a6", guestId: "gst-03", title: "Water heater tripping breaker", description: "Replaced thermostat element; tested for 2 hours.", priority: "high", source: "manual", status: "resolved", assignedTo: "tech-3", eta: d(-2, "16:00"), createdAt: d(-3, "09:30") },
    { id: "MT-2048", unitId: "u-b12", guestId: null, title: "Dishwasher not draining", description: "Filter cleaned and drain hose re-seated.", priority: "standard", source: "inspection", status: "resolved", assignedTo: "tech-2", eta: d(-4, "12:00"), createdAt: d(-5, "11:45") },
  ];

  const hanyStay = reservations.find((r) => r.guestId === "gst-06" && r.status === "checked_in");
  const auditLogs: AuditLog[] = [
    { id: "AUD-0003", actorId: "usr-am-1", action: "checkin_override_not_cleared", entityType: "reservation", entityId: hanyStay?.id ?? "RSV-1009", details: "Checked in Hany Abdelaziz while Not Cleared (documents unverified).", timestamp: d(-2, "15:42") },
    { id: "AUD-0002", actorId: "usr-hq-1", action: "unit_reassigned", entityType: "unit", entityId: "u-c5", details: "Garden City C5 reassigned from Salma Abdelrahman to Tarek Mansour.", timestamp: d(-5, "11:05") },
    { id: "AUD-0001", actorId: "usr-am-2", action: "guest_clearance_changed", entityType: "guest", entityId: "gst-09", details: "Dina Khalil marked Cleared after passport verification.", timestamp: d(-6, "17:20") },
  ];

  const chatLogs: ChatLog[] = [
    { id: "chat-1", guestId: "gst-01", channel: "whatsapp", summary: "Asked about late check-out; offered 14:00 at no charge.", timestamp: d(-1, "19:10") },
    { id: "chat-2", guestId: "gst-05", channel: "whatsapp", summary: "Promised to send national ID copy before arrival.", timestamp: d(-1, "12:30") },
    { id: "chat-3", guestId: "gst-06", channel: "whatsapp", summary: "Reported AC issue in master bedroom.", timestamp: d(0, "08:05") },
    { id: "chat-4", guestId: "gst-10", channel: "agoda", summary: "Confirmed late arrival after 22:00.", timestamp: d(-1, "21:15") },
    { id: "chat-5", guestId: "gst-20", channel: "whatsapp", summary: "Requested same unit as last visit.", timestamp: d(-3, "10:40") },
    { id: "chat-6", guestId: "gst-23", channel: "airbnb", summary: "Asked which documents are required at check-in.", timestamp: d(-2, "16:25") },
    { id: "chat-7", guestId: "gst-02", channel: "booking", summary: "Requested baby cot and high chair.", timestamp: d(-2, "09:50") },
  ];

  return {
    users: users.map((u) => ({ ...u })),
    units,
    guests,
    reservations,
    technicians,
    tickets,
    auditLogs,
    chatLogs,
    operationsTasks: [],
  };
}
