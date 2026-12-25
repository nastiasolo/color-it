import {
  type Announcements,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { ReactNode } from 'react';

interface Props<T extends { id: string }> {
  items: T[];
  nameOf: (item: T) => string;
  onReorder: (items: T[]) => void;
  className?: string;
  children: (item: T, handle: ReactNode) => ReactNode;
}

export function SortableList<T extends { id: string }>({ items, nameOf, onReorder, className, children }: Props<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const indexOf = (id: unknown) => items.findIndex((i) => i.id === id);
  const label = (id: unknown) => {
    const item = items[indexOf(id)];
    return item ? nameOf(item) : 'item';
  };
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${label(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${label(active.id)} is at position ${indexOf(over.id) + 1} of ${items.length}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over ? `${label(active.id)} dropped at position ${indexOf(over.id) + 1}.` : `${label(active.id)} dropped.`,
    onDragCancel: ({ active }) => `${label(active.id)} returned to its place.`,
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      accessibility={{ announcements }}
      onDragEnd={({ active, over }) => {
        if (over && over.id !== active.id) onReorder(arrayMove(items, indexOf(active.id), indexOf(over.id)));
      }}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <ul className={className}>
          {items.map((item) => (
            <Row key={item.id} id={item.id} name={nameOf(item)} movable={items.length > 1}>
              {(handle) => children(item, handle)}
            </Row>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function Row(props: { id: string; name: string; movable: boolean; children: (handle: ReactNode) => ReactNode }) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: props.id,
  });
  const handle = props.movable && (
    <button
      type="button"
      ref={setActivatorNodeRef}
      className="handle"
      {...attributes}
      {...listeners}
      aria-label={`Move ${props.name}`}
    >
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path d="M2 5h12M2 11h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </button>
  );
  return (
    <li
      ref={setNodeRef}
      className={isDragging ? 'dragging' : undefined}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      {props.children(handle)}
    </li>
  );
}
