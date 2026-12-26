import type { ISODateTime, OperationsTask, User } from "@/types";

export interface StaffLocation {
  userId: string;
  lat: number;
  lng: number;
  accuracyM: number;
  recordedAt: ISODateTime;
  onShift: boolean;
}

export type NewOperationsTask = Pick<OperationsTask, "type" | "unitId" | "assignedTo" | "dueAt" | "idempotencyKey">;

/**
 * Contract between the web dashboard and the future Mobile Operations App.
 * Maps SDK, background GPS, push and storage providers plug in behind it.
 * Implementations must apply `scopeByRole` so Area Managers only reach their own units and staff.
 */
export interface OperationsService {
  listTasks(user: User): Promise<OperationsTask[]>;
  dispatchTask(user: User, task: NewOperationsTask): Promise<OperationsTask>;
  reassignTask(user: User, taskId: string, housekeeperId: string): Promise<OperationsTask>;
  updateTaskStatus(user: User, taskId: string, status: OperationsTask["status"]): Promise<OperationsTask>;
  attachPhotoProof(user: User, taskId: string, file: Blob): Promise<string>;
  /** Live shift locations of the staff the user manages. */
  liveLocations(user: User): Promise<StaffLocation[]>;
  subscribeToLocations(user: User, onUpdate: (locations: StaffLocation[]) => void): () => void;
  /** Replays tasks queued on a device while it was offline; idempotency keys make it safe. */
  syncOfflineQueue(user: User, queued: NewOperationsTask[]): Promise<OperationsTask[]>;
  notifyStaff(user: User, housekeeperId: string, message: string): Promise<void>;
}

export class OperationsDisabledError extends Error {
  constructor() {
    super("Operations module is disabled (ENABLE_OPERATIONS_MODULE = false).");
    this.name = "OperationsDisabledError";
  }
}

const disabled = () => Promise.reject(new OperationsDisabledError());

/** Phase 1 implementation: every live call is refused. */
export const operationsService: OperationsService = {
  listTasks: () => Promise.resolve([]),
  dispatchTask: disabled,
  reassignTask: disabled,
  updateTaskStatus: disabled,
  attachPhotoProof: disabled,
  liveLocations: () => Promise.resolve([]),
  subscribeToLocations: () => () => {},
  syncOfflineQueue: disabled,
  notifyStaff: disabled,
};

export const operationsCapabilities = [
  "Live map tracking of housekeeping staff",
  "Task dispatch to field staff",
  "Unit assignments by Area Manager",
  "Photo proofs on completed tasks",
  "Offline queue with safe replay",
] as const;
