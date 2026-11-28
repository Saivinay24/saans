/** The props every profile question takes. */
import type { FormState } from "@/components/formState";

/** The form, the question's one-line answer summary, and where its patches go. */
export interface QuestionProps {
  /** Prefix for element ids, unique per form. */
  readonly id: string;
  readonly form: FormState;
  readonly answer: string;
  readonly onChange: (patch: Partial<FormState>) => void;
}
