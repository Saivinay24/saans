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
  it("every setup step has no axe violations and every control is labelled", async () => {
    for (const step of [0, 1, 2, 3]) {
      const { container, unmount } = render(<ProfileForm step={step} onBack={() => {}} form={INITIAL_FORM} busy={false} locating={false} onChange={() => {}} onLocate={() => {}} onSubmit={() => {}} />);
      expect(await violations(container)).toEqual([]);
      unmount();
    }
    render(<ProfileForm step={0} onBack={() => {}} form={INITIAL_FORM} busy={false} locating={false} onChange={() => {}} onLocate={() => {}} onSubmit={() => {}} />);
    expect(screen.getByLabelText("City")).toBeTruthy();
    expect(screen.getByLabelText("Plan language")).toBeTruthy();
  });

  it("shows one step at a time with progress, Back only after the first step, Build only on the last", () => {
    const { rerender } = render(<ProfileForm step={0} onBack={() => {}} form={INITIAL_FORM} busy={false} locating={false} onChange={() => {}} onLocate={() => {}} onSubmit={() => {}} />);
    expect(screen.getByText(/Step 1 of 4/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    expect(screen.getByRole("button", { name: "Next" })).toBeTruthy();
    expect(screen.queryByRole("checkbox", { name: "Children" })).toBeNull();
    rerender(<ProfileForm step={3} onBack={() => {}} form={INITIAL_FORM} busy={false} locating={false} onChange={() => {}} onLocate={() => {}} onSubmit={() => {}} />);
    expect(screen.getByText(/Step 4 of 4/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Back" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Build today's plan" })).toBeTruthy();
  });

  it("submitting a step asks to move on, Back goes back", async () => {
    const onSubmit = vi.fn();
    const onBack = vi.fn();
    render(<ProfileForm step={1} onBack={onBack} form={INITIAL_FORM} busy={false} locating={false} onChange={() => {}} onLocate={() => {}} onSubmit={onSubmit} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("the plan has no axe violations and the chart has a text alternative", async () => {
    const { container } = render(<PlanView plan={samplePlan()} />);
    expect(await violations(container)).toEqual([]);
    expect(screen.getByRole("img").getAttribute("aria-label")).toMatch(/Cleanest waking hour: 1 PM/);
    expect(screen.getByRole("table", { name: "Hourly PM2.5 forecast" })).toBeTruthy();
  });

  it("marks the plan language and English fallbacks for screen readers", () => {
    const { container } = render(<PlanView plan={samplePlan()} />);
    expect(container.querySelector(".plan-head")?.getAttribute("lang")).toBe("hi");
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
    render(<ProfileForm step={1} onBack={() => {}} form={INITIAL_FORM} busy={false} locating={false} onChange={onChange} onLocate={() => {}} onSubmit={() => {}} />);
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
