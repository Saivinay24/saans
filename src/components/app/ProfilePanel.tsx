/** The details panel with the profile form, wired to the profile state and the plan's status. */
import { ProfileForm } from "@/components/profile/ProfileForm";
import { DetailsPanel } from "./DetailsPanel";
import type { Status } from "./usePlan";
import type { useProfile } from "./useProfile";

interface Props {
  readonly profile: ReturnType<typeof useProfile>;
  readonly status: Status;
  readonly onSubmit: () => void;
}

/** The form is busy while a plan loads, and offers "Update plan" once one exists. */
export function ProfilePanel({ profile, status, onSubmit }: Props) {
  return (
    <DetailsPanel locationError={profile.locationError} started={status.kind !== "idle"}>
      <ProfileForm
        form={profile.form}
        busy={status.kind === "loading"}
        locating={profile.locating}
        hasPlan={status.kind === "done"}
        onChange={profile.update}
        onLocate={profile.locate}
        onSubmit={onSubmit}
      />
    </DetailsPanel>
  );
}
