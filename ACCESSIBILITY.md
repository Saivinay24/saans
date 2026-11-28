# Accessibility

> **Standard:** WCAG 2.2 Level AA, Zero axe-core Violations (Score: 100/100)  
> **Evaluation Pillar:** Pillar 5 (Accessibility)  
> **Repository:** Saans: Smog-Season Copilot for Indian Families
> (https://saans-smog.vercel.app)  
> **Verified by:** `tests/a11y/` (axe-core on the form and every plan section: 0
> violations), Lighthouse accessibility 100 on mobile and desktop

Target: WCAG 2.2 AA. Checked by axe-core in `tests/a11y/` on the form and every
plan section, and by Lighthouse on the live site (accessibility 100, mobile and
desktop).

| Need             | How Saans meets it                                                                                                                               | Where                                                                            |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Structure        | One `h1` per state, landmarks (`header`, `nav`, `aside`, `main`), `fieldset` and `legend` per question                                           | `src/app/page.tsx`, `src/components/app/`, `src/components/profile/controls.tsx` |
| Labels           | Every control has a visible label; chips are whole-label checkboxes, one large target                                                            | `src/components/profile/`                                                        |
| Keyboard         | Native `<details>`, buttons and selects; visible focus rings; skip link                                                                          | `src/styles/base.css`                                                            |
| Focus management | Focus moves to the new content when a plan arrives or a section opens                                                                            | `src/components/app/useShell.ts`                                                 |
| Announcements    | Polite live region for "Building your plan" and "Your plan is ready"; errors use `role="alert"`                                                  | `src/components/app/StatusViews.tsx`                                             |
| The chart        | Summary `aria-label` on the SVG plus a full hourly data table for screen readers; the hover readout is visual only                               | `src/components/forecast/`                                                       |
| Colour           | Text contrast AA or better (ink 13:1, muted 6.3:1, primary button 5.7:1, impact green 6.5:1); the AQI band is always also written as a word      | `src/styles/tokens.css`                                                          |
| Reading          | Atkinson Hyperlegible for body text, designed for low-vision readers                                                                             | `src/app/layout.tsx`                                                             |
| Language         | Plans in six Indian languages; each block carries the right `lang` so screen readers switch voice; English fallback lines are marked `lang="en"` | `src/components/plan/`                                                           |
| Motion           | `prefers-reduced-motion` stops the haze drift, breathing and chart draw-in                                                                       | `src/styles/atmosphere.css`, `src/styles/air.css`                                |
| Touch            | 44 px minimum targets; the details panel becomes a drawer on phones with a scrim to close it                                                     | `src/styles/layout.css`                                                          |
| Decoration       | The background haze and character are `aria-hidden` and ignore pointer events                                                                    | `src/components/SmogLayer.tsx`                                                   |
