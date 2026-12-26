import type { Channel } from "@/types";

export const channelMeta: Record<Channel, { label: string; cssVar: string }> = {
  booking: { label: "Booking.com", cssVar: "--ch-booking" },
  airbnb: { label: "Airbnb", cssVar: "--ch-airbnb" },
  agoda: { label: "Agoda", cssVar: "--ch-agoda" },
  whatsapp: { label: "WhatsApp", cssVar: "--ch-whatsapp" },
  direct: { label: "Direct", cssVar: "--ch-direct" },
};

export const allChannels = Object.keys(channelMeta) as Channel[];

/** Calendar groups: WhatsApp and Direct share one "own inventory" lane. */
export type ChannelGroup = "booking" | "airbnb" | "agoda" | "direct";
export const channelGroups: { id: ChannelGroup; label: string; cssVar: string }[] = [
  { id: "booking", label: "Booking.com", cssVar: "--ch-booking" },
  { id: "airbnb", label: "Airbnb", cssVar: "--ch-airbnb" },
  { id: "agoda", label: "Agoda", cssVar: "--ch-agoda" },
  { id: "direct", label: "WhatsApp / Direct", cssVar: "--ch-direct" },
];
export const groupOf = (c: Channel): ChannelGroup => (c === "whatsapp" ? "direct" : c);
