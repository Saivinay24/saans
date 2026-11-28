/** The app's state in one place: the profile, the plan request, and the shell's section and drawer. */
import { usePlan } from "./usePlan";
import { useProfile } from "./useProfile";
import { useShell } from "./useShell";

/** Building a plan returns the view to Today, closes the drawer, then requests the plan for the current form. */
export function useAssistant() {
  const profile = useProfile();
  const { status, airLevel, build } = usePlan();
  const shell = useShell();
  const submit = () => {
    shell.restart();
    void build(profile.form);
  };
  return { profile, status, airLevel, submit, shell };
}
