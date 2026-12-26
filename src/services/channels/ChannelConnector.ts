import type { Channel, ISODate, ISODateTime } from "@/types";

/** A message normalised from any channel into one inbox shape. */
export interface InboxMessage {
  id: string;
  channel: Channel;
  threadId: string;
  guestId: string | null;
  direction: "inbound" | "outbound";
  body: string;
  sentAt: ISODateTime;
  /** Channel message id; keeps webhook retries from creating duplicates. */
  idempotencyKey: string;
}

/** A reservation event as delivered by a channel webhook or polling sync. */
export interface ChannelReservationEvent {
  channel: Channel;
  externalRef: string;
  type: "created" | "modified" | "cancelled";
  unitExternalId: string;
  checkInDate: ISODate;
  checkOutDate: ISODate;
  idempotencyKey: string;
}

export type ConnectorStatus = "not_connected" | "connected" | "error";

/**
 * One implementation per platform (WhatsApp, Airbnb, Booking.com, Agoda, ...).
 * The inbox and calendar only talk to this interface, never to a vendor SDK.
 */
export interface ChannelConnector {
  readonly id: Channel;
  readonly label: string;
  readonly capabilities: { messaging: boolean; reservations: boolean; availabilitySync: boolean };
  status(): ConnectorStatus;
  /** Verifies a webhook signature before the payload is trusted. */
  verifyWebhook(headers: Record<string, string>, rawBody: string): Promise<boolean>;
  parseReservationEvent(payload: unknown): ChannelReservationEvent | null;
  parseInboundMessage(payload: unknown): InboxMessage | null;
  sendMessage(threadId: string, body: string): Promise<InboxMessage>;
  /** Blocks or opens dates on this channel when another channel books the unit. */
  pushAvailability(unitExternalId: string, from: ISODate, to: ISODate, available: boolean): Promise<void>;
}

export class ConnectorNotConfiguredError extends Error {
  constructor(label: string) {
    super(`${label} connector is not configured yet.`);
    this.name = "ConnectorNotConfiguredError";
  }
}

/** Phase 1 stand-in: declares capabilities, refuses live calls. */
function placeholderConnector(
  id: Channel,
  label: string,
  capabilities: ChannelConnector["capabilities"],
): ChannelConnector {
  const fail = () => Promise.reject(new ConnectorNotConfiguredError(label));
  return {
    id,
    label,
    capabilities,
    status: () => "not_connected",
    verifyWebhook: () => Promise.resolve(false),
    parseReservationEvent: () => null,
    parseInboundMessage: () => null,
    sendMessage: fail,
    pushAvailability: fail,
  };
}

/** Registry: add a platform by registering its connector here. */
export const channelConnectors: ChannelConnector[] = [
  placeholderConnector("whatsapp", "WhatsApp Business", { messaging: true, reservations: false, availabilitySync: false }),
  placeholderConnector("airbnb", "Airbnb", { messaging: true, reservations: true, availabilitySync: true }),
  placeholderConnector("booking", "Booking.com", { messaging: true, reservations: true, availabilitySync: true }),
  placeholderConnector("agoda", "Agoda", { messaging: false, reservations: true, availabilitySync: true }),
];

export const getConnector = (id: Channel): ChannelConnector | undefined =>
  channelConnectors.find((c) => c.id === id);
