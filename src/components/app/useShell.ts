"use client";

/** Navigation state for the app shell: the open section, the phone drawer, and where focus goes on change. */
import { useCallback, useRef, useState } from "react";
import type { SectionId } from "@/components/plan/sections";

/** The open section, the drawer state and the ref focus moves to when either changes. */
export function useShell() {
  const [section, setSection] = useState<SectionId>("today");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  /** Moves focus to the new content so keyboard and screen-reader users land on what changed. */
  const focusContent = useCallback(() => {
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => contentRef.current?.focus());
  }, []);

  /** Opens a plan section and moves focus to it. */
  const open = (id: SectionId) => {
    setSection(id);
    focusContent();
  };

  /** A new plan was asked for: back to Today, drawer closed, focus on the content. */
  const restart = () => {
    setSection("today");
    setDrawerOpen(false);
    focusContent();
  };

  return { section, drawerOpen, setDrawerOpen, contentRef, open, restart };
}
