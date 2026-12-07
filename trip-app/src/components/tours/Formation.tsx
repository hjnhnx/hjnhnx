"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState, useTransition, type ReactNode } from "react";
import { saveFormation } from "@/app/actions/tours";
import Avatar from "@/components/Avatar";
import { Alert, Button } from "@/components/ui";
import { moveBike, seatBehind, unpair, type Bike } from "@/lib/formation";

export type FormationPerson = { id: string; name: string; avatarUrl: string; guest: boolean };

const BIKE = "bike:";
const PERSON = "person:";
const SLOT = "slot:";

/** Row label: first bike leads, last one sweeps. */
function roleOf(i: number, n: number) {
  if (i === 0) return { icon: "🚩", text: "Dẫn đoàn" };
  if (i === n - 1) return { icon: "🔚", text: "Chốt đoàn" };
  return null;
}

/**
 * "Đội hình": bikes in riding order (lead first, sweep last), rider on the left and
 * pillion on the right. Admins of an open tour rearrange it by drag and drop
 * (≡ moves a bike, a name dropped on an empty right seat rides pillion) or by tapping
 * a name then an empty seat.
 */
export default function Formation({
  tourId,
  people,
  initial,
  editable,
  arranged,
}: {
  tourId: string;
  people: FormationPerson[];
  initial: Bike[];
  editable: boolean;
  arranged: boolean;
}) {
  const router = useRouter();
  const dndId = useId(); // stable ids for dnd-kit's a11y nodes (avoids a hydration mismatch)
  const [bikes, setBikes] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [picked, setPicked] = useState<string | null>(null); // tap-to-pair
  const [dragging, setDragging] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, startSave] = useTransition();
  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const dirty = JSON.stringify(bikes) !== JSON.stringify(saved);
  const riders = bikes.length;
  const total = bikes.reduce((n, b) => n + (b.pillion ? 2 : 1), 0);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // Press and hold briefly on a phone, so normal swipes still scroll the page.
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // A dragged name only lands on empty seats; a dragged bike only on other bikes.
  const collision: CollisionDetection = (args) => {
    const kind = String(args.active.id).startsWith(PERSON) ? SLOT : BIKE;
    const droppableContainers = args.droppableContainers.filter((c) => String(c.id).startsWith(kind));
    const narrowed = { ...args, droppableContainers };
    if (kind === SLOT) return pointerWithin(narrowed);
    return closestCenter(narrowed);
  };

  const change = (next: Bike[]) => {
    setBikes(next);
    setPicked(null);
    setNotice(null);
    setError(null);
  };

  const onDragStart = (e: DragStartEvent) => {
    setDragging(String(e.active.id));
    setPicked(null);
  };
  const onDragEnd = (e: DragEndEvent) => {
    setDragging(null);
    const a = String(e.active.id);
    const o = e.over ? String(e.over.id) : null;
    if (!o) return;
    if (a.startsWith(PERSON) && o.startsWith(SLOT)) {
      change(seatBehind(bikes, a.slice(PERSON.length), o.slice(SLOT.length)));
    } else if (a.startsWith(BIKE) && o.startsWith(BIKE) && a !== o) {
      const from = bikes.findIndex((b) => BIKE + b.rider === a);
      const to = bikes.findIndex((b) => BIKE + b.rider === o);
      if (from >= 0 && to >= 0) change(moveBike(bikes, from, to));
    }
  };

  const tapSlot = (rider: string) => {
    if (picked && picked !== rider) change(seatBehind(bikes, picked, rider));
  };

  const save = () =>
    startSave(async () => {
      const r = await saveFormation(tourId, bikes);
      if ("error" in r) return setError(r.error);
      setSaved(bikes);
      setNotice("Đã lưu đội hình");
      router.refresh();
    });

  if (bikes.length === 0) {
    return (
      <div className="space-y-1 py-10 text-center">
        <div className="text-4xl">🏍</div>
        <p className="font-semibold">Tour chưa có ai tham gia</p>
      </div>
    );
  }

  const draggedPerson = dragging?.startsWith(PERSON) ? byId.get(dragging.slice(PERSON.length)) : undefined;
  const draggedBike = dragging?.startsWith(BIKE) ? bikes.find((b) => BIKE + b.rider === dragging) : undefined;

  const rows = bikes.map((b, i) => (
    <BikeRow
      key={b.rider}
      bike={b}
      index={i}
      count={bikes.length}
      byId={byId}
      editable={editable}
      picked={picked}
      draggingPerson={!!draggedPerson}
      onPick={(id) => setPicked((p) => (p === id ? null : id))}
      onSlot={tapSlot}
      onUnpair={() => change(unpair(bikes, b.rider))}
    />
  ));

  return (
    <div className="space-y-3">
      <p className="text-sm text-dim">
        {riders} xe · {total} người
        {!editable && !arranged && " · Admin chưa xếp đội hình."}
        {editable && (
          <>
            {" "}
            · Giữ <b className="text-ink">≡</b> kéo để đổi thứ tự. Kéo một tên (hoặc chạm tên rồi chạm ô trống) để ngồi sau xe đó.
          </>
        )}
      </p>

      <div className={`flex gap-2 px-2 text-[11px] font-semibold uppercase tracking-wide text-dim ${editable ? "pl-[3.25rem]" : "pl-11"}`}>
        <span className="flex-1">Xế</span>
        <span className="flex-1">Ôm</span>
      </div>
      {editable ? (
        <DndContext id={dndId} sensors={sensors} collisionDetection={collision} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
          <SortableContext items={bikes.map((b) => BIKE + b.rider)} strategy={verticalListSortingStrategy}>
            <ol className="space-y-2">{rows}</ol>
          </SortableContext>
          <DragOverlay dropAnimation={null}>
            {draggedPerson ? (
              <NameChip person={draggedPerson} lifted />
            ) : draggedBike ? (
              <div className="flex gap-2 rounded-2xl bg-surface p-2 shadow-xl ring-2 ring-ember">
                <div className="min-w-0 flex-1">
                  <NameChip person={byId.get(draggedBike.rider)} />
                </div>
                <div className="min-w-0 flex-1">{draggedBike.pillion && <NameChip person={byId.get(draggedBike.pillion)} />}</div>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      ) : (
        <ol className="space-y-2">{rows}</ol>
      )}

      {editable && (
        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] space-y-2 pt-1">
          {error && <Alert>{error}</Alert>}
          {notice && !dirty && <Alert kind="success">{notice}</Alert>}
          {dirty && (
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" disabled={saving} onClick={() => change(saved)}>
                Huỷ
              </Button>
              <Button className="flex-[2]" disabled={saving} onClick={save}>
                {saving ? "Đang lưu…" : "Lưu đội hình"}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function BikeRow({
  bike,
  index,
  count,
  byId,
  editable,
  picked,
  draggingPerson,
  onPick,
  onSlot,
  onUnpair,
}: {
  bike: Bike;
  index: number;
  count: number;
  byId: Map<string, FormationPerson>;
  editable: boolean;
  picked: string | null;
  draggingPerson: boolean;
  onPick: (id: string) => void;
  onSlot: (rider: string) => void;
  onUnpair: () => void;
}) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: BIKE + bike.rider,
    disabled: !editable,
  });
  const role = roleOf(index, count);
  const style = editable
    ? { transform: CSS.Translate.toString(transform), transition: transition }
    : undefined;

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`rounded-2xl bg-surface ring-1 ${role ? "ring-ember/40" : "ring-line"} ${isDragging ? "opacity-40" : ""}`}
    >
      {role && (
        <div className="px-3 pt-1.5 text-xs font-semibold text-ember">
          {role.icon} {role.text}
        </div>
      )}
      <div className="flex items-center gap-2 p-2">
        {editable ? (
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`Kéo để đổi vị trí xe của ${byId.get(bike.rider)?.name ?? ""}`}
            className="flex h-10 w-9 shrink-0 cursor-grab touch-none flex-col items-center justify-center rounded-xl leading-none text-dim active:bg-raised"
          >
            <span className="text-lg">≡</span>
            <span className="text-[10px] font-semibold">{index + 1}</span>
          </button>
        ) : (
          <span className="flex w-7 shrink-0 justify-center text-xs font-semibold text-dim">{index + 1}</span>
        )}
        <Seat>
          <Person id={bike.rider} byId={byId} editable={editable} picked={picked} onPick={onPick} />
        </Seat>
        <Seat>
          {bike.pillion ? (
            <div className="flex items-center gap-1">
              <div className="min-w-0 flex-1">
                <Person id={bike.pillion} byId={byId} editable={editable} picked={picked} onPick={onPick} />
              </div>
              {editable && (
                <button
                  type="button"
                  onClick={onUnpair}
                  aria-label={`Cho ${byId.get(bike.pillion)?.name ?? ""} đi xe riêng`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-dim active:bg-raised"
                >
                  ✕
                </button>
              )}
            </div>
          ) : (
            <EmptySeat
              rider={bike.rider}
              editable={editable}
              armed={!!picked && picked !== bike.rider}
              highlight={draggingPerson}
              onTap={() => onSlot(bike.rider)}
            />
          )}
        </Seat>
      </div>
    </li>
  );
}

function Seat({ children }: { children: ReactNode }) {
  return <div className="min-w-0 flex-1">{children}</div>;
}

function Person({
  id,
  byId,
  editable,
  picked,
  onPick,
}: {
  id: string;
  byId: Map<string, FormationPerson>;
  editable: boolean;
  picked: string | null;
  onPick: (id: string) => void;
}) {
  const person = byId.get(id);
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({ id: PERSON + id, disabled: !editable });
  if (!editable) return <NameChip person={person} />;
  return (
    <button
      type="button"
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={() => onPick(id)}
      aria-pressed={picked === id}
      className={`block w-full rounded-xl text-left ${isDragging ? "opacity-30" : ""} ${
        picked === id ? "ring-2 ring-ember" : ""
      }`}
    >
      <NameChip person={person} />
    </button>
  );
}

function NameChip({ person, lifted }: { person?: FormationPerson; lifted?: boolean }) {
  return (
    <span
      className={`flex min-h-10 items-center gap-2 rounded-xl bg-raised px-2 py-1.5 ${lifted ? "shadow-xl ring-2 ring-ember" : ""}`}
    >
      <Avatar url={person?.avatarUrl ?? ""} size={28} />
      <span className="min-w-0 flex-1 truncate text-sm font-medium">{person?.name ?? "?"}</span>
      {person?.guest && <span className="shrink-0 text-[10px] text-dim">khách</span>}
    </span>
  );
}

function EmptySeat({
  rider,
  editable,
  armed,
  highlight,
  onTap,
}: {
  rider: string;
  editable: boolean;
  armed: boolean;
  highlight: boolean;
  onTap: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: SLOT + rider, disabled: !editable });
  const base = "flex min-h-10 w-full items-center justify-center rounded-xl border-2 border-dashed text-xs";
  if (!editable) return <span className={`${base} border-line/60 text-dim/60`}>—</span>;
  return (
    <button
      type="button"
      ref={setNodeRef}
      onClick={onTap}
      disabled={!armed}
      className={`${base} ${
        isOver
          ? "border-ember bg-ember/15 text-ember"
          : armed || highlight
            ? "border-ember/60 text-ember"
            : "border-line text-dim"
      }`}
    >
      {isOver || armed ? "Ngồi sau xe này" : "Trống"}
    </button>
  );
}
