"use client";

/**
 * The whole app. Top bar: brand in the corner, section menu once a plan exists.
 * Left: "Your details" as a floating panel of collapsible questions, always there to change.
 * On phones that panel is a drawer opened from the top bar once a plan is showing.
 */
import { useCallback, useRef, useState } from "react";
import { availableSections, type SectionId } from "@/components/plan/sections";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { SmogLayer } from "@/components/SmogLayer";
import { INITIAL_FORM, type FormState } from "@/components/formState";
import { ContentColumn } from "@/components/app/ContentColumn";
import { DetailsPanel } from "@/components/app/DetailsPanel";
import { TopBar } from "@/components/app/TopBar";
import { useLocate } from "@/components/app/useLocate";
import { usePlan, type Status } from "@/components/app/usePlan";

/** Where the plan is for, in the words of the loading line. */
const placeOf = (form: FormState) => (form.coords ? "your location" : form.city || "your city");

/** Section menu for a plan: Today first, then every section that has something to say. */
const menuFor = (status: Status) =>
  status.kind === "done" ? [{ id: "today" as const, label: "Today" }, ...availableSections(status.plan).map((s) => ({ id: s.id, label: s.label }))] : [];

export function Assistant() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [section, setSection] = useState<SectionId>("today");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const update = useCallback((patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch })), []);
  const onCoords = useCallback((coords: FormState["coords"]) => update({ coords }), [update]);
  const { locating, locationError, locate } = useLocate(onCoords);
  const { status, airLevel, build } = usePlan();

  /** Moves focus to the new content so keyboard and screen-reader users land on what changed. */
  const focusContent = useCallback(() => {
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => contentRef.current?.focus());
  }, []);
  const open = (id: SectionId) => {
    setSection(id);
    focusContent();
  };
  const submit = () => {
    setSection("today");
    setDrawerOpen(false);
    focusContent();
    void build(form);
  };

  const started = status.kind !== "idle";
  return (
    <>
      <SmogLayer level={airLevel} />
      <TopBar menu={menuFor(status)} section={section} onOpen={open} started={started} drawerOpen={drawerOpen} onToggleDrawer={() => setDrawerOpen((o) => !o)} />
      <div className="layout" data-started={started} data-drawer={drawerOpen}>
        <DetailsPanel locationError={locationError} started={started}>
          <ProfileForm form={form} busy={status.kind === "loading"} locating={locating} hasPlan={status.kind === "done"} onChange={update} onLocate={locate} onSubmit={submit} />
        </DetailsPanel>
        {drawerOpen && <button type="button" className="scrim" aria-label="Close your details" onClick={() => setDrawerOpen(false)} />}
        <ContentColumn status={status} place={placeOf(form)} section={section} onOpen={open} contentRef={contentRef} />
      </div>
    </>
  );
}
