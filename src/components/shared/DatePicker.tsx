import { useState } from "react";
import { CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useApp } from "@/context/AppContext";
import { addDaysISO, fromISO, toISO, todayISO } from "@/lib/dates";
import type { ISODate } from "@/types";

/** Day selector with previous / next / today shortcuts. */
export function DatePicker({ value, onChange, label, step = 1 }: { value: ISODate; onChange: (d: ISODate) => void; label: string; step?: number }) {
  const { t, fmtDate, dir } = useApp();
  const [open, setOpen] = useState(false);
  const today = todayISO();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center rounded-lg border bg-card shadow-xs">
        <Button variant="ghost" size="icon" className="size-9 rounded-e-none" onClick={() => onChange(addDaysISO(value, -step))} aria-label={t("Previous day")}>
          <ChevronLeft className="rtl:rotate-180" />
        </Button>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" className="h-9 min-w-[190px] justify-start gap-2 rounded-none border-x px-3 font-medium" aria-label={label}>
              <CalendarIcon className="size-4 text-gold" />
              {fmtDate(value)}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              dir={dir}
              selected={fromISO(value)}
              defaultMonth={fromISO(value)}
              onSelect={(d) => {
                if (d) {
                  onChange(toISO(d));
                  setOpen(false);
                }
              }}
              className="pointer-events-auto p-3"
            />
          </PopoverContent>
        </Popover>
        <Button variant="ghost" size="icon" className="size-9 rounded-s-none" onClick={() => onChange(addDaysISO(value, step))} aria-label={t("Next day")}>
          <ChevronRight className="rtl:rotate-180" />
        </Button>
      </div>
      <Button variant="outline" size="sm" className="h-9 bg-card" disabled={value === today} onClick={() => onChange(today)}>
        {t("Today")}
      </Button>
    </div>
  );
}
