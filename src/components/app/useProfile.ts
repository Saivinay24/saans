"use client";

/** The form's state, patch-style updates, and device location feeding straight into it. */
import { useCallback, useState } from "react";
import { INITIAL_FORM, type FormState } from "@/components/formState";
import { useLocate } from "./useLocate";

/** The form state, an `update` that merges a patch, and the location controls. */
export function useProfile() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const update = useCallback(
    (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch })),
    [],
  );
  const onCoords = useCallback((coords: FormState["coords"]) => update({ coords }), [update]);
  return { form, update, ...useLocate(onCoords) };
}
