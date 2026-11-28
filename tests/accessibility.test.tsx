// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProfileForm } from "@/components/ProfileForm";
import { PlanView } from "@/components/PlanView";
import { INITIAL_FORM, toRequest } from "@/components/formState";
import { buildPlan } from "@/lib/domain/plan";
import { verifyNarrative } from "@/lib/domain/verify";
import type { PlanResponse } from "@/lib/services/planService";
import { DELHI, air, request } from "./helpers/fixtures";

afterEach(cleanup);

async function violations(container: HTMLElement) {
  // color-contrast needs real layout, which jsdom does not compute; contrast is checked manually (see README).
  const result = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
  return result.violations.map((v) => `${v.id}: ${v.nodes.length}`);
}

function samplePlan(): PlanResponse {
  const plan = buildPlan(request(), DELHI, air());
  const verified = verifyNarrative(null, plan.facts);
  return { ...plan, facts: verified.facts, language: "hi", headline: "Very Poor air in Delhi today", headlineSource: "rules", overview: null, aiUsed: false, aiVerified: false };
}

describe("accessibility", () => {
  const form = (props: Partial<Parameters<typeof ProfileForm>[0]> = {}) => (
    <ProfileForm form={INITIAL_FORM} busy={false} locating={false} hasPlan={false} onChange={() => {}} onLocate={() => {}} onSubmit={() => {}} {...props} />
  );

  it("the details panel has no axe violations and every control is labelled", async () => {
    const { container } = render(form());
    expect(await violations(container)).toEqual([]);
    expect(screen.getByLabelText("City")).toBeTruthy();
    expect(screen.getByLabelText("Plan language")).toBeTruthy();
    expect(screen.getByLabelText("Daily commute")).toBeTruthy();
    expect(screen.getByLabelText("Cooking fuel")).toBeTruthy();
  });

  it("shows each question as a collapsible bar with its current answer; only the first starts open", () => {
    const { container } = render(form());
    const bars = [...container.querySelectorAll("details.question")];
    expect(bars).toHaveLength(4);
    expect(bars.map((d) => (d as HTMLDetailsElement).open)).toEqual([true, false, false, false]);
    expect(bars[0]?.querySelector("summary")?.textContent).toContain("Delhi, English");
    expect(bars[1]?.querySelector("summary")?.textContent).toContain("Children");
  });

  it("reads Build first and Update plan once a plan exists", () => {
    const { rerender } = render(form());
    expect(screen.getByRole("button", { name: "Build today's plan" })).toBeTruthy();
    rerender(form({ hasPlan: true }));
    expect(screen.getByRole("button", { name: "Update plan" })).toBeTruthy();
  });

  it("an empty city opens the first bar and explains instead of submitting", async () => {
    const onSubmit = vi.fn();
    const { container } = render(form({ form: { ...INITIAL_FORM, city: "" }, onSubmit }));
    (container.querySelector("details") as HTMLDetailsElement).open = false;
    await userEvent.setup().click(screen.getByRole("button", { name: "Build today's plan" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect((container.querySelector("details") as HTMLDetailsElement).open).toBe(true);
    expect(screen.getByRole("alert").textContent).toBe("Type your city or use your location.");
  });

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
    expect(container.querySelector(".glance")?.textContent).toMatch(/Cleanest hour.*Worst hour.*Household risk/);
    expect(screen.getByRole("heading", { name: "Very Poor air in Delhi today" }).getAttribute("lang")).toBe("en");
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
    await userEvent.setup().click(picks[0]!);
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

  it("is operable by keyboard: tab to a chip, toggle it with space", async () => {
    const onChange = vi.fn();
    render(form({ onChange }));
    const user = userEvent.setup();
    screen.getByRole("checkbox", { name: "Someone over 60" }).focus();
    await user.keyboard(" ");
    expect(onChange).toHaveBeenCalledWith({ elderly: true });
  });
});

describe("form mapping", () => {
  it("prefers browser coordinates and zeroes the commute when there is none", () => {
    const req = toRequest({ ...INITIAL_FORM, coords: { lat: 28.61, lon: 77.21 }, commuteMode: "none" });
    expect(req.location).toEqual({ lat: 28.61, lon: 77.21 });
    expect(req.lifestyle.commuteKmPerDay).toBe(0);
  });
});

describe("smog layer", async () => {
  const { SmogLayer, smogDensity, SMOG_DENSITY, wearsMask } = await import("@/components/SmogLayer");

  it("figure breathes in clean air and wears a mask from Poor up, matching the N95 advice", () => {
    expect([null, 0, 1, 2, 3, 4, 5].map(wearsMask)).toEqual([false, false, false, false, true, true, true]);
    const { container, rerender } = render(<SmogLayer level={1} bandColor="#92d050" />);
    expect(container.querySelector(".figure")?.getAttribute("data-air")).toBe("clean");
    rerender(<SmogLayer level={3} bandColor="#ff8c00" />);
    expect(container.querySelector(".figure")?.getAttribute("data-air")).toBe("masked");
  });

  it("is decorative: hidden from assistive tech", () => {
    const { container } = render(<SmogLayer level={4} bandColor="#e60000" />);
    const layer = container.querySelector(".smog");
    expect(layer?.getAttribute("aria-hidden")).toBe("true");
    expect(layer?.getAttribute("data-level")).toBe("4");
  });

  it("is clear before a plan and thickens with every CPCB band, capped for contrast", () => {
    expect(smogDensity(null)).toBe(0);
    const levels = [0, 1, 2, 3, 4, 5].map(smogDensity);
    expect(levels.every((d, i) => i === 0 || d > levels[i - 1]!)).toBe(true);
    expect(Math.max(...SMOG_DENSITY)).toBeLessThanOrEqual(0.8);
    expect(smogDensity(9)).toBe(SMOG_DENSITY[5]);
  });
});

describe("headline as a title", async () => {
  const { asTitle } = await import("@/components/PlanView");
  it("drops a closing full stop or danda, keeps other punctuation", () => {
    expect(asTitle("Stay safe inside today.")).toBe("Stay safe inside today");
    expect(asTitle("आज घर के अंदर रहें।")).toBe("आज घर के अंदर रहें");
    expect(asTitle("Is the air safe?")).toBe("Is the air safe?");
  });
});

