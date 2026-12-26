import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Building2, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";

import { EmptyState, PageHeader, Panel, Pill, type Tone } from "@/components/shared/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApp } from "@/context/AppContext";
import { useLive } from "@/hooks/useLive";
import { pageHead } from "@/lib/head";
import { isSuperAdmin, unitService, userService } from "@/services";
import type { Unit, UnitStatus } from "@/types";

export const Route = createFileRoute("/properties")({
  head: () => pageHead("Properties & Units", "Buildings, units, capacity, nightly rates and Area Manager assignment."),
  component: Properties,
});

const statusMeta: Record<UnitStatus, { label: string; tone: Tone }> = {
  available: { label: "Available", tone: "success" },
  occupied: { label: "Occupied", tone: "gold" },
  cleaning: { label: "Cleaning", tone: "warning" },
  maintenance: { label: "Maintenance", tone: "danger" },
};
const NONE = "none";
const toInt = (v: string, min: number) => Math.max(min, Math.round(Number(v) || 0));

function Properties() {
  const { t, user, money } = useApp();
  const admin = isSuperAdmin(user);
  const units = useLive(() => unitService.list(user), [user]);
  const managers = userService.areaManagers();
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const buildings = [...new Set(units.map((u) => u.building))];
  const editingUnit = units.find((u) => u.id === editing);

  return (
    <>
      <PageHeader
        eyebrow={t("Portfolio")}
        title={t("Properties & Units")}
        description={
          admin
            ? t("Assign each unit to an Area Manager. A manager can only access the units assigned to them.")
            : t("You are seeing only the units assigned to you. Assignments are managed by HQ.")
        }
        actions={
          admin && (
            <Button className="gap-2" onClick={() => setAdding(true)}>
              <Plus className="size-4" />
              {t("Add Unit")}
            </Button>
          )
        }
      />

      {units.length === 0 && (
        <Panel>
          <EmptyState icon={Building2} title={t("No units assigned to you yet.")} />
        </Panel>
      )}

      <div className="space-y-6">
        {buildings.map((b) => {
          const rows = units.filter((u) => u.building === b);
          return (
            <Panel
              key={b}
              title={b}
              action={
                <span className="text-sm text-muted-foreground">
                  {rows[0]?.area} · {t("{n} units", { n: rows.length })}
                </span>
              }
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("Unit")}</TableHead>
                    <TableHead>{t("Floor")}</TableHead>
                    <TableHead>{t("Capacity")}</TableHead>
                    <TableHead>{t("Base Nightly Rate")}</TableHead>
                    <TableHead>{t("Status")}</TableHead>
                    <TableHead>{t("Area Manager")}</TableHead>
                    <TableHead className="text-end">{t("Action")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="whitespace-nowrap font-medium">{u.name}</TableCell>
                      <TableCell>{u.floor}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {t("{n} guests", { n: u.capacity })} · {t("{n} BR", { n: u.bedrooms })}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{money(u.baseRateEGP)}</TableCell>
                      <TableCell>
                        <Pill tone={statusMeta[u.status].tone}>{t(statusMeta[u.status].label)}</Pill>
                      </TableCell>
                      <TableCell>
                        {admin ? (
                          <Select
                            value={u.areaManagerId ?? NONE}
                            onValueChange={(v) => {
                              const result = unitService.assignManager(user, u.id, v === NONE ? null : v);
                              if (result.ok) toast.success(t("{unit} reassigned", { unit: u.name }), { description: t("Recorded in the Audit Log.") });
                            }}
                          >
                            <SelectTrigger className="h-9 w-[200px] bg-card" aria-label={t("Area Manager for {unit}", { unit: u.name })}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={NONE}>{t("Unassigned")}</SelectItem>
                              {managers.map((m) => (
                                <SelectItem key={m.id} value={m.id}>
                                  {m.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          (userService.get(u.areaManagerId)?.name ?? t("Unassigned"))
                        )}
                      </TableCell>
                      <TableCell className="text-end">
                        <Button variant="ghost" size="sm" className="gap-2" onClick={() => setEditing(u.id)}>
                          <Pencil className="size-4" />
                          {t("Edit")}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Panel>
          );
        })}
      </div>

      {editingUnit && <EditUnitDialog unit={editingUnit} onClose={() => setEditing(null)} />}
      {adding && <AddUnitDialog buildings={buildings} units={units} onClose={() => setAdding(false)} />}
    </>
  );
}

function EditUnitDialog({ unit, onClose }: { unit: Unit; onClose: () => void }) {
  const { t, user } = useApp();
  const [capacity, setCapacity] = useState(String(unit.capacity));
  const [rate, setRate] = useState(String(unit.baseRateEGP));
  const [status, setStatus] = useState<UnitStatus>(unit.status);

  const save = () => {
    const result = unitService.update(user, unit.id, { capacity: toInt(capacity, 1), baseRateEGP: toInt(rate, 0), status });
    if (result.ok) {
      toast.success(t("{unit} updated", { unit: unit.name }));
      onClose();
    } else toast.error(t("You cannot edit this unit."));
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-primary">{unit.name}</DialogTitle>
          <DialogDescription>
            {unit.building} · {t("Floor {n}", { n: unit.floor })}
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="eu-cap">{t("Capacity")}</Label>
            <Input id="eu-cap" type="number" min={1} max={20} className="mt-1.5 bg-card" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="eu-rate">{t("Base Nightly Rate")} (EGP)</Label>
            <Input id="eu-rate" type="number" min={0} step={50} className="mt-1.5 bg-card" value={rate} onChange={(e) => setRate(e.target.value)} />
          </div>
          <div className="col-span-2">
            <Label htmlFor="eu-status">{t("Status")}</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as UnitStatus)}>
              <SelectTrigger id="eu-status" className="mt-1.5 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(statusMeta) as UnitStatus[]).map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(statusMeta[s].label)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("Cancel")}
          </Button>
          <Button onClick={save}>{t("Save Changes")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AddUnitDialog({ buildings, units, onClose }: { buildings: string[]; units: Unit[]; onClose: () => void }) {
  const { t, user } = useApp();
  const managers = userService.areaManagers();
  const [building, setBuilding] = useState(buildings[0] ?? "");
  const [room, setRoom] = useState("");
  const [floor, setFloor] = useState("1");
  const [capacity, setCapacity] = useState("2");
  const [rate, setRate] = useState("4000");
  const sample = units.find((u) => u.building === building);
  const [managerId, setManagerId] = useState(sample?.areaManagerId ?? NONE);

  const save = () => {
    const result = unitService.create(user, {
      building,
      room: room.trim().toUpperCase(),
      floor: toInt(floor, 0),
      area: sample?.area ?? building,
      capacity: toInt(capacity, 1),
      bedrooms: Math.max(1, Math.ceil(toInt(capacity, 1) / 2)),
      baseRateEGP: toInt(rate, 0),
      areaManagerId: managerId === NONE ? null : managerId,
    });
    if (result.ok) {
      toast.success(t("{unit} added", { unit: result.data.name }));
      onClose();
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-primary">{t("Add Unit")}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <Label htmlFor="au-building">{t("Building")}</Label>
            <Select
              value={building}
              onValueChange={(v) => {
                setBuilding(v);
                setManagerId(units.find((u) => u.building === v)?.areaManagerId ?? NONE);
              }}
            >
              <SelectTrigger id="au-building" className="mt-1.5 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {buildings.map((b) => (
                  <SelectItem key={b} value={b}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="au-room">{t("Unit number")}</Label>
            <Input id="au-room" className="mt-1.5 bg-card" value={room} maxLength={8} placeholder="A14" onChange={(e) => setRoom(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="au-floor">{t("Floor")}</Label>
            <Input id="au-floor" type="number" min={0} className="mt-1.5 bg-card" value={floor} onChange={(e) => setFloor(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="au-cap">{t("Capacity")}</Label>
            <Input id="au-cap" type="number" min={1} className="mt-1.5 bg-card" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="au-rate">{t("Base Nightly Rate")} (EGP)</Label>
            <Input id="au-rate" type="number" min={0} step={50} className="mt-1.5 bg-card" value={rate} onChange={(e) => setRate(e.target.value)} />
          </div>
          <div className="col-span-2">
            <Label htmlFor="au-manager">{t("Area Manager")}</Label>
            <Select value={managerId} onValueChange={setManagerId}>
              <SelectTrigger id="au-manager" className="mt-1.5 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{t("Unassigned")}</SelectItem>
                {managers.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name} · {m.assignedArea}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("Cancel")}
          </Button>
          <Button disabled={!room.trim() || !building} onClick={save}>
            {t("Add Unit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
