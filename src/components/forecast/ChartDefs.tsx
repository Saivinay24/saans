/** All SVG definitions the forecast chart's layers reference, gathered in one <defs>. */
import { BandDefs, type BandProps } from "./BandDefs";
import { FocusDefs } from "./FocusDefs";

/** Band and sky definitions first, then the hover and fade masks. */
export function ChartDefs({
  lo,
  hi,
  ...band
}: BandProps & { readonly lo: number; readonly hi: number }) {
  return (
    <defs>
      <BandDefs {...band} />
      <FocusDefs uid={band.uid} lo={lo} hi={hi} />
    </defs>
  );
}
