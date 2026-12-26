import { createFileRoute, Link } from "@tanstack/react-router";
import { Camera, CloudOff, MapPinned, Navigation, Send, UsersRound, type LucideIcon } from "lucide-react";

import { LockedModule, PageHeader, Pill } from "@/components/shared/ui";
import { Button } from "@/components/ui/button";
import { useApp } from "@/context/AppContext";
import { useLive } from "@/hooks/useLive";
import { isEnabled } from "@/lib/featureFlags";
import { pageHead } from "@/lib/head";
import { userService } from "@/services";
import { operationsCapabilities } from "@/services/operations/OperationsService";

export const Route = createFileRoute("/operations")({
  head: () => pageHead("Operations", "Field operations module — live map, task dispatch and photo proofs via the Mobile Ops App."),
  component: Operations,
});

const icons: LucideIcon[] = [Navigation, Send, UsersRound, Camera, CloudOff];
const pending = ["Maps SDK", "Background GPS", "Push Notifications", "Photo storage"];

function Operations() {
  const { t, user } = useApp();
  const staff = useLive(() => userService.fieldStaff(user), [user]);

  return (
    <>
      <PageHeader eyebrow={t("Architecture ready")} title={t("Operations")} />
      {isEnabled("ENABLE_OPERATIONS_MODULE") ? null : (
        <LockedModule
          flag="ENABLE_OPERATIONS_MODULE"
          icon={MapPinned}
          badge={t("Disabled · Architecture Ready")}
          title={t("Field operations, connected to the Mobile Ops App")}
          description={t("Live integrations stay off until the mapping, GPS, push and storage tools are chosen. The service contract is in place, so wiring them later needs no redesign.")}
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="font-display text-lg text-primary">{t("Prepared in OperationsService")}</h3>
              <ul className="mt-3 space-y-2">
                {operationsCapabilities.map((c, i) => {
                  const Icon = icons[i] ?? Send;
                  return (
                    <li key={c} className="flex items-center gap-3 rounded-lg border bg-muted/40 px-3 py-2.5 text-sm">
                      <Icon className="size-4 shrink-0 text-gold" />
                      {t(c)}
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-lg text-primary">{t("Waiting on tool decisions")}</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {pending.map((p) => (
                    <Pill key={p} tone="warning">
                      {t(p)}
                    </Pill>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="font-display text-lg text-primary">{t("Field staff in your scope")}</h3>
                <ul className="mt-3 divide-y rounded-lg border">
                  {staff.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                      <span className="font-medium">{s.name}</span>
                      <span className="text-muted-foreground">
                        {s.assignedArea} · {userService.get(s.managerId)?.name}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <Button asChild variant="outline" className="bg-card">
                <Link to="/settings">{t("View in Settings")}</Link>
              </Button>
            </div>
          </div>
        </LockedModule>
      )}
    </>
  );
}
