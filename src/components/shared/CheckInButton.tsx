import { useState } from "react";
import { AlertTriangle, LogIn } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useApp } from "@/context/AppContext";
import { reservationService } from "@/services";
import type { ReservationView } from "@/types";
import { Pill } from "./ui";

/**
 * The only way to check a guest in. A Not Cleared guest is never checked in on the
 * first click: the service refuses, and this warning asks to cancel or override.
 */
export function CheckInButton({ reservation }: { reservation: ReservationView }) {
  const { t, user } = useApp();
  const [warn, setWarn] = useState(false);

  if (reservation.status === "checked_in") return <Pill tone="success">{t("Checked in")}</Pill>;
  if (reservation.status === "checked_out") return <Pill>{t("Checked out")}</Pill>;
  if (reservation.status === "cancelled") return <Pill tone="danger">{t("Cancelled")}</Pill>;

  const attempt = (override: boolean) => {
    const result = reservationService.checkIn(user, reservation.id, { override });
    if (result.ok) {
      setWarn(false);
      toast.success(t("{guest} checked in to {unit}", { guest: reservation.guest.fullName, unit: reservation.unit.name }), {
        ...(override ? { description: t("Override recorded in the Audit Log.") } : {}),
      });
    } else if (result.reason === "not_cleared") {
      setWarn(true);
    } else {
      toast.error(t("Check-in could not be completed."));
    }
  };

  return (
    <>
      <Button size="sm" className="gap-2" onClick={() => attempt(false)}>
        <LogIn className="size-4 rtl:rotate-180" />
        {t("Check-in")}
      </Button>
      <AlertDialog open={warn} onOpenChange={setWarn}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-warning-soft text-warning">
              <AlertTriangle className="size-6" />
            </span>
            <AlertDialogTitle className="font-display text-2xl text-primary">{t("Guest is Not Cleared")}</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-sm text-muted-foreground">
                <p>
                  {t("{guest} is still Not Cleared — passport / ID documents have not been received or verified.", {
                    guest: reservation.guest.fullName,
                  })}
                </p>
                <p className="rounded-lg border bg-muted px-3 py-2 text-foreground">
                  {reservation.unit.name} · {reservation.id}
                </p>
                <p>{t("If you continue, this override is recorded in the Audit Log under your name.")}</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                attempt(true);
              }}
            >
              {t("Confirm Check-in Anyway")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
