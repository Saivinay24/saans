/** The dimmed backdrop behind the phone drawer; tapping it closes the drawer. */

/** A labelled button, so keyboard and screen-reader users can close the drawer the same way. */
export function Scrim({ onClose }: { readonly onClose: () => void }) {
  return (
    <button type="button" className="scrim" aria-label="Close your details" onClick={onClose} />
  );
}
