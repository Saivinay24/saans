/** The right-hand column: welcome, loading, error, or the plan. Focus lands here when it changes. */
import type { RefObject } from "react";
import { PlanView } from "@/components/plan/PlanView";
import type { SectionId } from "@/components/plan/sections";
import { Failure, Loading, StatusAnnouncer, Welcome } from "./StatusViews";
import type { Status } from "./usePlan";

interface Props {
  readonly status: Status;
  /** Where the plan is for, named in the loading line. */
  readonly place: string;
  readonly section: SectionId;
  readonly onOpen: (id: SectionId) => void;
  readonly contentRef: RefObject<HTMLDivElement | null>;
}

/** Renders whichever view the request status calls for, under one focusable, busy-aware container. */
export function ContentColumn({ status, place, section, onOpen, contentRef }: Props) {
  return (
    <div className="content" ref={contentRef} tabIndex={-1} aria-busy={status.kind === "loading"}>
      <StatusAnnouncer status={status} />
      {status.kind === "idle" ? (
        <Welcome />
      ) : (
        <h1 className="visually-hidden">Your plan for today</h1>
      )}
      {status.kind === "loading" && <Loading place={place} />}
      {status.kind === "error" && <Failure message={status.message} />}
      {status.kind === "done" && <PlanView plan={status.plan} section={section} onOpen={onOpen} />}
    </div>
  );
}
