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
  it("the profile form has no axe violations and every control is labelled", async () => {
    const { container } = render(<ProfileForm form={INITIAL_FORM} busy={false} locating={false} onChange={() => {}} onLocate={() => {}} onSubmit={() => {}} />);
    expect(await violations(container)).toEqual([]);
    expect(screen.getByLabelText("City")).toBeTruthy();
    expect(screen.getByLabelText("Plan language")).toBeTruthy();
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
    expect([...container.querySelectorAll("li.fact")].every((li) => li.getAttribute("lang") === "en")).toBe(true);
  });

  it("is operable by keyboard: tab to a chip, toggle it with space", async () => {
    const onChange = vi.fn();
    render(<ProfileForm form={INITIAL_FORM} busy={false} locating={false} onChange={onChange} onLocate={() => {}} onSubmit={() => {}} />);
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
