import { useApp } from "@/context/AppContext";
import type { TurnaroundStatus } from "@/types";
import { Pill, type Tone } from "./ui";

const meta: Record<TurnaroundStatus, { label: string; tone: Tone }> = {
  occupied: { label: "Awaiting check-out", tone: "warning" },
  needs_cleaning: { label: "Needs cleaning", tone: "danger" },
  cleaning: { label: "Cleaning in progress", tone: "warning" },
  ready: { label: "Ready", tone: "success" },
};

export function TurnaroundBadge({ status, upcoming }: { status: TurnaroundStatus; upcoming?: boolean }) {
  const { t } = useApp();
  if (upcoming) return <Pill>{t("Not arrived yet")}</Pill>;
  const m = meta[status];
  return <Pill tone={m.tone}>{t(m.label)}</Pill>;
}
