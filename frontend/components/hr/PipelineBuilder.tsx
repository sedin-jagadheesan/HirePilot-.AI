import { DndContext, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { InterviewRound } from "@/services/api";

function SortableRound({
  round,
  onEdit,
  onDelete
}: {
  round: InterviewRound;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: String(round.order)
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="rounded-[1.5rem] border border-border/60 bg-background/80 p-4"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button type="button" className="rounded-full border border-border p-2" {...attributes} {...listeners}>
            <GripVertical className="h-4 w-4" />
          </button>
          <div>
            <p className="font-semibold">{round.name}</p>
            <p className="text-sm text-muted-foreground">
              {round.type} · {round.difficulty} · {round.timeLimit} min · pass {round.passingScore}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={onDelete}>
            <Trash2 className="mr-2 h-4 w-4" />
            Remove
          </Button>
        </div>
      </div>
    </div>
  );
}

export function PipelineBuilder({
  rounds,
  onChange,
  onAddRound,
  onEditRound,
  onDeleteRound
}: {
  rounds: InterviewRound[];
  onChange: (rounds: InterviewRound[]) => void;
  onAddRound: () => void;
  onEditRound: (round: InterviewRound) => void;
  onDeleteRound: (round: InterviewRound) => void;
}) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Pipeline Builder</CardTitle>
        <Button onClick={onAddRound}>Add Round</Button>
      </CardHeader>
      <CardContent>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={({ active, over }) => {
            if (!over || active.id === over.id) return;
            const oldIndex = rounds.findIndex((round) => String(round.order) === String(active.id));
            const newIndex = rounds.findIndex((round) => String(round.order) === String(over.id));
            const next = arrayMove(rounds, oldIndex, newIndex).map((round, index) => ({
              ...round,
              order: index + 1
            }));
            onChange(next);
          }}
        >
          <SortableContext items={rounds.map((round) => String(round.order))} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {rounds.map((round) => (
                <SortableRound
                  key={round.order}
                  round={round}
                  onEdit={() => onEditRound(round)}
                  onDelete={() => onDeleteRound(round)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </CardContent>
    </Card>
  );
}

