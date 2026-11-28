/** What the activity advice works from: how each activity is done, and the case one piece of advice is built for. */
import type { BREATHING_RATE_M3_PER_HOUR } from "@/lib/constants";
import type { WindowPick } from "@/lib/domain/windows";

/** How an activity is done: its label, how long, how hard the family breathes, and whether it can move. */
export interface ActivityProfile {
  readonly label: string;
  readonly hours: number;
  readonly breathing: keyof typeof BREATHING_RATE_M3_PER_HOUR;
  /** False for activities the family cannot reschedule, like a work shift. */
  readonly movable: boolean;
}

/** What each builder needs: the activity, its profile, today's windows, and whether a purifier is at home. */
export interface Case {
  readonly id: string;
  readonly profile: ActivityProfile;
  readonly picked: WindowPick;
  readonly hasPurifier: boolean;
}
