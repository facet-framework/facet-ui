import { useEffect, useRef, useState } from "react";
import {
  Button,
  Collection,
  ListRow,
  OfflineState,
  Segment,
  Stack,
  Surface,
  type CollectionState,
} from "../primitives";

export type Situation = "loading" | "ready" | "empty" | "error" | "offline";

// example:start
const records = ["Payment limits", "Release checklist", "Access review"];

/** One list, one defined form for each situation. Offline keeps the last known rows and says so. */
function RecordList({
  situation,
  onSituation,
}: {
  situation: Situation;
  onSituation: (next: Situation) => void;
}) {
  const state: CollectionState = situation === "offline" ? "ready" : situation;
  return (
    <Stack gap={3}>
      {situation === "offline" ? (
        <OfflineState
          detail="Showing the last known state"
          since="since 14:20"
          onReconnect={() => onSituation("loading")}
        />
      ) : null}
      <Collection
        state={state}
        skeletonRows={3}
        empty={{
          title: "No records yet",
          icon: "contents",
          action: <Button variant="primary">Create the first record</Button>,
        }}
        error={{
          title: "Records do not load",
          reason: <span className="t-mono">HTTP 503</span>,
          onRetry: () => onSituation("loading"),
        }}
      >
        <Surface>
          {records.map((title) => (
            <ListRow key={title} title={title} sub="Updated today" />
          ))}
        </Surface>
      </Collection>
    </Stack>
  );
}
// example:end

/** The list with a switch for the situation; a real list gets its situation from the request. */
export function StatesPattern({ first = "loading" }: { first?: Situation }) {
  const [situation, setSituation] = useState<Situation>(first);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // Retry and reconnect start a request that ends in the list; the switch just shows a form.
  const request = (next: Situation) => {
    window.clearTimeout(timer.current);
    setSituation(next);
    if (next === "loading") timer.current = window.setTimeout(() => setSituation("ready"), 1200);
  };
  return (
    <Stack gap={4}>
      <Segment
        label="Situation"
        value={situation}
        onValueChange={(next) => {
          window.clearTimeout(timer.current);
          setSituation(next);
        }}
        options={[
          { value: "loading", label: "Loading" },
          { value: "ready", label: "Ready" },
          { value: "empty", label: "Empty" },
          { value: "error", label: "Error" },
          { value: "offline", label: "Offline" },
        ]}
      />
      <RecordList situation={situation} onSituation={request} />
    </Stack>
  );
}
