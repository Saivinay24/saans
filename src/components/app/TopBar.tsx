/** Top bar: the brand, the section menu once a plan exists, and the details drawer toggle on phones. */
import type { SectionId } from "@/components/plan/sections";

interface Props {
  readonly menu: ReadonlyArray<{ readonly id: SectionId; readonly label: string }>;
  readonly section: SectionId;
  readonly onOpen: (id: SectionId) => void;
  readonly started: boolean;
  readonly drawerOpen: boolean;
  readonly onToggleDrawer: () => void;
}

export function TopBar({ menu, section, onOpen, started, drawerOpen, onToggleDrawer }: Props) {
  return (
    <header className="topbar">
      <p className="brand" aria-label="Saans">
        saans
      </p>
      {menu.length > 0 && (
        <nav className="menu" aria-label="Plan sections">
          {menu.map((item) => (
            <button key={item.id} type="button" aria-current={section === item.id ? "page" : undefined} onClick={() => onOpen(item.id)}>
              {item.label}
            </button>
          ))}
        </nav>
      )}
      {started && (
        <button type="button" className="ghost details-toggle" aria-expanded={drawerOpen} aria-controls="details-panel" onClick={onToggleDrawer}>
          Your details
        </button>
      )}
    </header>
  );
}
