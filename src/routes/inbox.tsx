import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, MessagesSquare, Minus } from "lucide-react";

import { LockedModule, PageHeader, Pill } from "@/components/shared/ui";
import { Button } from "@/components/ui/button";
import { useApp } from "@/context/AppContext";
import { isEnabled } from "@/lib/featureFlags";
import { pageHead } from "@/lib/head";
import { channelConnectors } from "@/services/channels/ChannelConnector";

export const Route = createFileRoute("/inbox")({
  head: () => pageHead("AI Inquiries & Inbox", "Unified guest inbox across WhatsApp, Airbnb and Booking.com — activated once channels are connected."),
  component: Inbox,
});

function Inbox() {
  const { t } = useApp();
  const yesNo = (v: boolean) => (v ? <Check className="mx-auto size-4 text-success" /> : <Minus className="mx-auto size-4 text-muted-foreground" />);

  return (
    <>
      <PageHeader eyebrow={t("Coming soon")} title={t("AI Inquiries & Inbox")} />
      {isEnabled("ENABLE_INBOX") ? null : (
        <LockedModule
          flag="ENABLE_INBOX"
          icon={MessagesSquare}
          badge={t("Coming Soon · Module Disabled")}
          title={t("One inbox for every guest conversation")}
          description={t("The unified inbox will be activated once external channels are connected. Messages from WhatsApp, Airbnb and Booking.com will land here with AI-drafted replies.")}
        >
          <h3 className="font-display text-lg text-primary">{t("Channel connectors ready to wire")}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("Each platform plugs in through the same ChannelConnector interface — no screen changes needed.")}
          </p>
          <div className="mt-4 overflow-x-auto rounded-lg border">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-muted/60 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-start font-medium">{t("Connector")}</th>
                  <th className="px-4 py-3 font-medium">{t("Messaging")}</th>
                  <th className="px-4 py-3 font-medium">{t("Reservations")}</th>
                  <th className="px-4 py-3 font-medium">{t("Availability sync")}</th>
                  <th className="px-4 py-3 text-end font-medium">{t("Status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {channelConnectors.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-medium">{c.label}</td>
                    <td className="px-4 py-3">{yesNo(c.capabilities.messaging)}</td>
                    <td className="px-4 py-3">{yesNo(c.capabilities.reservations)}</td>
                    <td className="px-4 py-3">{yesNo(c.capabilities.availabilitySync)}</td>
                    <td className="px-4 py-3 text-end">
                      <Pill tone="warning">{t("Not connected")}</Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button asChild variant="outline" className="mt-5 bg-card">
            <Link to="/settings">{t("View in Settings")}</Link>
          </Button>
        </LockedModule>
      )}
    </>
  );
}
