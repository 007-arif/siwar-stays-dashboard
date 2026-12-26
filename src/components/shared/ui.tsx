import type { ReactNode } from "react";
import { Lock, type LucideIcon } from "lucide-react";

import { useApp } from "@/context/AppContext";
import { channelMeta } from "@/lib/channels";
import { cn } from "@/lib/utils";
import type { Channel, ClearanceStatus } from "@/types";

export type Tone = "success" | "warning" | "danger" | "neutral" | "gold" | "primary";

const tones: Record<Tone, string> = {
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  neutral: "bg-secondary text-secondary-foreground",
  gold: "bg-gold text-gold-foreground",
  primary: "bg-primary text-primary-foreground",
};

export function Pill({ tone = "neutral", icon: Icon, className, children }: { tone?: Tone; icon?: LucideIcon; className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium", tones[tone], className)}>
      {Icon && <Icon className="size-3.5" />}
      {children}
    </span>
  );
}

export function ClearanceBadge({ status }: { status: ClearanceStatus }) {
  const { t } = useApp();
  return status === "cleared" ? (
    <Pill tone="success">
      <span className="size-1.5 rounded-full bg-success" />
      {t("Cleared")}
    </Pill>
  ) : (
    <Pill tone="warning">
      <span className="size-1.5 rounded-full bg-warning" />
      {t("Not Cleared")}
    </Pill>
  );
}

export function ChannelBadge({ channel }: { channel: Channel }) {
  const meta = channelMeta[channel];
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm">
      <span className="size-2 rounded-full" style={{ backgroundColor: `var(${meta.cssVar})` }} />
      {meta.label}
    </span>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-gold">{eyebrow}</p>}
        <h1 className="font-display text-3xl text-primary sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, action, className, children }: { title?: string; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cn("panel overflow-hidden", className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
          {title && <h2 className="font-display text-lg text-primary">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function KpiCard({ label, value, hint, icon: Icon, tone = "primary" }: { label: string; value: ReactNode; hint?: string; icon: LucideIcon; tone?: "primary" | "gold" | "warning" | "danger" }) {
  const iconTone = {
    primary: "bg-primary text-primary-foreground",
    gold: "bg-gold text-gold-foreground",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
  }[tone];
  return (
    <div className="panel flex items-start justify-between gap-4 p-5">
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="mt-2 font-display text-4xl text-primary">{value}</p>
        {hint && <p className="mt-1 truncate text-xs text-muted-foreground">{hint}</p>}
      </div>
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", iconTone)}>
        <Icon className="size-5" />
      </span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, hint }: { icon: LucideIcon; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-secondary text-primary">
        <Icon className="size-5" />
      </span>
      <p className="font-medium">{title}</p>
      {hint && <p className="max-w-sm text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-xs uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium">{children}</dd>
    </div>
  );
}

/** Full-page state for a module switched off by a feature flag. */
export function LockedModule({ flag, title, description, icon: Icon, badge, children }: { flag: string; title: string; description: string; icon: LucideIcon; badge: string; children: ReactNode }) {
  const { t } = useApp();
  return (
    <div className="panel overflow-hidden">
      <div className="flex flex-col items-center gap-4 border-b bg-primary px-6 py-12 text-center text-primary-foreground">
        <span className="relative flex size-16 items-center justify-center rounded-2xl bg-gold text-gold-foreground">
          <Icon className="size-7" />
          <span className="absolute -bottom-2 -end-2 flex size-7 items-center justify-center rounded-full border-2 border-primary bg-card text-primary">
            <Lock className="size-3.5" />
          </span>
        </span>
        <Pill tone="gold">{badge}</Pill>
        <h2 className="font-display text-3xl">{title}</h2>
        <p className="max-w-xl text-sm text-primary-foreground/80">{description}</p>
        <code className="rounded-md bg-sidebar-accent px-3 py-1.5 text-xs text-primary-foreground" dir="ltr">
          {flag} = false
        </code>
        <p className="text-xs text-primary-foreground/70">{t("Managed from Settings → Feature Flags")}</p>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}
