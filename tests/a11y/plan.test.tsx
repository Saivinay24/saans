/**
 * The plan for assistive tech: axe-clean in every section, a text alternative and data table for the chart,
 * language tags on translated and English text, and Today's picks as buttons into their sections.
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { PlanView } from "@/components/plan/PlanView";
import { violations } from "../helpers/axe";
import { must } from "../helpers/must";
import { samplePlan } from "../helpers/samplePlan";

afterEach(cleanup);

it("the plan has no axe violations and the chart has a text alternative", async () => {
  const { container } = render(<PlanView plan={samplePlan()} />);
  expect(await violations(container)).toEqual([]);
  expect(screen.getByRole("img").getAttribute("aria-label")).toMatch(/Cleanest waking hour: 1 PM/);
  expect(screen.getByRole("table", { name: "Hourly PM2.5 forecast" })).toBeTruthy();
});

it("marks the plan language and English fallbacks for screen readers", () => {
  const { container } = render(<PlanView plan={samplePlan()} />);
  expect(container.querySelector(".head-text")?.getAttribute("lang")).toBe("hi");
  // The glance strip is English labels and figures, marked so.
  expect(container.querySelector(".glance")?.getAttribute("lang")).toBe("en");
  expect(container.querySelector(".glance")?.textContent).toMatch(
    /Cleanest hour.*Worst hour.*Household risk/,
  );
  expect(
    screen.getByRole("heading", { name: "Very Poor air in Delhi today" }).getAttribute("lang"),
  ).toBe("en");
  const health = render(<PlanView plan={samplePlan()} section="health" />);
  const facts = [...health.container.querySelectorAll("li.fact")];
  expect(facts.length).toBeGreaterThan(0);
  expect(facts.every((li) => li.getAttribute("lang") === "en")).toBe(true);
});

it("Today shows at most three picks, never the general advisory, and each opens its section", async () => {
  const onOpen = vi.fn();
  render(<PlanView plan={samplePlan()} onOpen={onOpen} />);
  const picks = screen.getAllByRole("button", { name: /Open / });
  expect(picks.length).toBeGreaterThan(0);
  expect(picks.length).toBeLessThanOrEqual(3);
  expect(screen.queryByRole("button", { name: /Air is .*Open/ })).toBeNull();
  await userEvent.setup().click(must(picks[0], "first pick"));
  expect(onOpen).toHaveBeenCalledTimes(1);
});

it("each section view has no axe violations and shows only that section", async () => {
  for (const section of ["health", "day", "home", "choices"] as const) {
    const { container, unmount } = render(<PlanView plan={samplePlan()} section={section} />);
    expect(await violations(container)).toEqual([]);
    expect(container.querySelectorAll("h2").length).toBe(1);
    unmount();
  }
});
