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

/** The plan's sections as buttons; the open one is marked as the current page. */
function SectionMenu({ menu, section, onOpen }: Pick<Props, "menu" | "section" | "onOpen">) {
  return (
    <nav className="menu" aria-label="Plan sections">
      {menu.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-current={section === item.id ? "page" : undefined}
          onClick={() => onOpen(item.id)}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}

/** The brand, the section menu once a plan exists, and the "Your details" toggle on phones. */
export function TopBar({ menu, section, onOpen, started, drawerOpen, onToggleDrawer }: Props) {
  return (
    <header className="topbar">
      <p className="brand" aria-label="Saans">
        saans
      </p>
      {menu.length > 0 && <SectionMenu menu={menu} section={section} onOpen={onOpen} />}
      {started && (
        <button
          type="button"
          className="ghost details-toggle"
          aria-expanded={drawerOpen}
          aria-controls="details-panel"
          onClick={onToggleDrawer}
        >
          Your details
        </button>
      )}
    </header>
  );
}
