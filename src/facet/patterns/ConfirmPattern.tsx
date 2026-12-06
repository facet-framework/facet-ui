import { useState } from "react";
import { Button, ConfirmButton, ListRow, Stack, Surface, Toast, ToastRegion } from "../primitives";

type Notice = { id: number; text: string; undo?: () => void };

/** A reversible action is done at once and offers Undo; an irreversible one asks twice. */
export function ConfirmPattern() {
  // example:start
  const [rows, setRows] = useState(["Payment limits", "Release checklist", "Access review"]);
  const [notices, setNotices] = useState<Notice[]>([]);

  const notify = (notice: Omit<Notice, "id">) =>
    setNotices((list) => [...list, { ...notice, id: Date.now() + list.length }]);
  const dismiss = (id: number) => setNotices((list) => list.filter((n) => n.id !== id));

  // Reversible: the row leaves at once. Undo puts it back at its place; the window ending
  // is the point where the app would commit the removal.
  const remove = (title: string, at: number) => {
    setRows((list) => list.filter((row) => row !== title));
    notify({
      text: `${title} removed`,
      undo: () => setRows((list) => [...list.slice(0, at), title, ...list.slice(at)]),
    });
  };

  return (
    <Stack gap={4}>
      <Surface>
        {rows.map((title, at) => (
          <ListRow
            key={title}
            title={title}
            trail={
              <Button size="small" variant="quiet" onClick={() => remove(title, at)}>
                Remove
              </Button>
            }
          />
        ))}
      </Surface>
      <div>
        <ConfirmButton
          label="Delete board"
          onConfirm={() => {
            notify({ text: "Board deleted" });
            return true;
          }}
        />
      </div>
      <ToastRegion inline>
        {notices.map(({ id, text, undo }) => (
          <Toast
            key={id}
            onUndo={undo}
            irreversible={!undo}
            duration={undo ? 8 : 4}
            onDismissed={() => dismiss(id)}
          >
            {text}
          </Toast>
        ))}
      </ToastRegion>
    </Stack>
  );
  // example:end
}
