/** Siwar Stays — domain schema. Mirrors the future database tables one-to-one. */

export type ISODate = string; // yyyy-MM-dd
export type ISODateTime = string;

export type Role = "super_admin" | "area_manager" | "housekeeper";

export interface User {
  id: string;
  name: string;
  role: Role;
  /** Area label for managers / field staff; "HQ" for super admins. */
  assignedArea: string;
  /** Housekeepers report to an area manager. */
  managerId: string | null;
  phone: string;
}

export type UnitStatus = "available" | "occupied" | "cleaning" | "maintenance";

export interface Unit {
  id: string;
  name: string;
  building: string;
  floor: number;
  room: string;
  area: string;
  capacity: number;
  bedrooms: number;
  baseRateEGP: number;
  /** Row-level security key: an Area Manager only sees units carrying their id. */
  areaManagerId: string | null;
  status: UnitStatus;
}

export type ClearanceStatus = "cleared" | "not_cleared";

export interface GuestDocuments {
  passportReceived: boolean;
  passportVerified: boolean;
  entryStampChecked: boolean;
  registrationFormSigned: boolean;
}

export interface Guest {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  nationality: string;
  clearanceStatus: ClearanceStatus;
  passportVerified: boolean;
  documents: GuestDocuments;
  lifetimeValueEGP: number;
  totalStays: number;
  preferences: string[];
}

export type Channel = "booking" | "airbnb" | "agoda" | "whatsapp" | "direct";
export type ReservationStatus = "upcoming" | "checked_in" | "checked_out" | "cancelled";
export type TurnaroundStatus = "occupied" | "needs_cleaning" | "cleaning" | "ready";

export interface Reservation {
  id: string;
  guestId: string;
  unitId: string;
  channel: Channel;
  checkInDate: ISODate;
  checkOutDate: ISODate;
  checkInTime: string; // HH:mm
  checkOutTime: string; // HH:mm
  nights: number;
  bookingDate: ISODate;
  amountPaidEGP: number;
  totalAmountEGP: number;
  status: ReservationStatus;
  turnaroundStatus: TurnaroundStatus;
  notes: string;
  /** Reference on the source channel (e.g. Airbnb confirmation code). */
  externalRef: string;
  /** De-duplicates webhook deliveries / retried imports from channels. */
  idempotencyKey: string;
}

export type TicketPriority = "emergency" | "high" | "standard";
export type TicketStatus = "open" | "assigned" | "resolved";
export type TicketSource = "whatsapp" | "manual" | "inspection";

export interface Technician {
  id: string;
  name: string;
  specialty: string;
}

export interface MaintenanceTicket {
  id: string;
  unitId: string;
  guestId: string | null;
  title: string;
  description: string;
  priority: TicketPriority;
  source: TicketSource;
  status: TicketStatus;
  /** Technician id, or null while unassigned. */
  assignedTo: string | null;
  eta: ISODateTime | null;
  createdAt: ISODateTime;
}

export type AuditAction =
  | "checkin_override_not_cleared"
  | "check_in"
  | "check_out"
  | "guest_clearance_changed"
  | "guest_document_updated"
  | "unit_reassigned"
  | "unit_updated"
  | "unit_created"
  | "ticket_created"
  | "ticket_assigned"
  | "ticket_status_changed";

export interface AuditLog {
  id: string;
  actorId: string;
  action: AuditAction;
  entityType: "reservation" | "guest" | "unit" | "ticket";
  entityId: string;
  details: string;
  timestamp: ISODateTime;
}

export interface ChatLog {
  id: string;
  guestId: string;
  channel: Channel;
  summary: string;
  timestamp: ISODateTime;
}

/** Stubbed for the future Mobile Operations App (ENABLE_OPERATIONS_MODULE). */
export type OperationsTaskType = "cleaning" | "inspection" | "delivery" | "maintenance_support";
export type OperationsTaskStatus = "queued" | "dispatched" | "in_progress" | "done" | "failed";

export interface OperationsTask {
  id: string;
  type: OperationsTaskType;
  unitId: string;
  assignedTo: string | null; // housekeeper user id
  assignedBy: string; // area manager / super admin user id
  status: OperationsTaskStatus;
  dueAt: ISODateTime;
  photoProofUrls: string[];
  /** Lets the mobile app replay its offline queue safely. */
  idempotencyKey: string;
  createdAt: ISODateTime;
}

/** Joined read models returned by the services. */
export interface ReservationView extends Reservation {
  guest: Guest;
  unit: Unit;
}

export interface TicketView extends MaintenanceTicket {
  unit: Unit;
  technician: Technician | null;
}

export type ServiceResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; reason: "not_cleared" | "forbidden" | "not_found" | "invalid_state" };
