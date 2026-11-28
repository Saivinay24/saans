/**
 * The details form for assistive tech and keyboards: axe-clean, every control labelled, collapsible questions,
 * a clear message instead of a silent failure, and chips that toggle with the space bar.
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { INITIAL_FORM } from "@/components/formState";
import { violations } from "../helpers/axe";
import { must } from "../helpers/must";

afterEach(cleanup);

const form = (props: Partial<Parameters<typeof ProfileForm>[0]> = {}) => (
  <ProfileForm
    form={INITIAL_FORM}
    busy={false}
    locating={false}
    hasPlan={false}
    onChange={() => {}}
    onLocate={() => {}}
    onSubmit={() => {}}
    {...props}
  />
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
  const bars = [...container.querySelectorAll<HTMLDetailsElement>("details.question")];
  expect(bars).toHaveLength(4);
  expect(bars.map((d) => d.open)).toEqual([true, false, false, false]);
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
  const first = must(container.querySelector<HTMLDetailsElement>("details"), "first question");
  first.open = false;
  await userEvent.setup().click(screen.getByRole("button", { name: "Build today's plan" }));
  expect(onSubmit).not.toHaveBeenCalled();
  expect(first.open).toBe(true);
  expect(screen.getByRole("alert").textContent).toBe("Type your city or use your location.");
});

it("is operable by keyboard: tab to a chip, toggle it with space", async () => {
  const onChange = vi.fn();
  render(form({ onChange }));
  const user = userEvent.setup();
  screen.getByRole("checkbox", { name: "Someone over 60" }).focus();
  await user.keyboard(" ");
  expect(onChange).toHaveBeenCalledWith({ elderly: true });
});
