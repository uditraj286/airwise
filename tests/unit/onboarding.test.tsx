import { fireEvent, render, screen } from "@testing-library/react";
import { NumberField, parseNumber } from "@/components/onboarding/fields";
import { DEMO_PROFILE } from "@/lib/profile/schema";
import { firstProblem, freshDraft, MAX_MEMBERS, newMember } from "@/lib/profile/wizard";

describe("number fields in setup", () => {
  it("can be cleared and retyped without snapping back to a default", () => {
    const onChange = vi.fn();
    render(
      <NumberField
        id="km"
        label="One-way distance in kilometres"
        value={10}
        min={0}
        max={100}
        onChange={onChange}
      />,
    );
    const box = screen.getByLabelText("One-way distance in kilometres");
    fireEvent.change(box, { target: { value: "" } });
    expect(box).toHaveValue(null); // stays empty while typing
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(box, { target: { value: "12" } });
    expect(box).toHaveValue(12);
    expect(onChange).toHaveBeenLastCalledWith(12);
  });

  it("shows the last valid number again when left empty", () => {
    render(
      <NumberField id="d" label="Days per week" value={5} min={0} max={7} integer onChange={() => {}} />,
    );
    const box = screen.getByLabelText("Days per week");
    fireEvent.change(box, { target: { value: "" } });
    fireEvent.blur(box);
    expect(box).toHaveValue(5);
  });

  it("parses numbers, rounding whole-number fields", () => {
    expect(parseNumber("")).toBeNull();
    expect(parseNumber("  ")).toBeNull();
    expect(parseNumber("abc")).toBeNull();
    expect(parseNumber("12.5")).toBe(12.5);
    expect(parseNumber("4.6", true)).toBe(5);
  });
});

describe("wizard helpers", () => {
  it("finds the first step with a problem", () => {
    const draft = freshDraft(DEMO_PROFILE, true);
    expect(firstProblem(draft)).toEqual({
      step: "where",
      problem: expect.stringMatching(/Choose your city/),
    });
    const ready = { ...draft, locationConfirmed: true, members: [{ ...draft.members[0]!, name: "Asha" }] };
    expect(firstProblem(ready)).toBeNull();
  });

  it("creates blank members with unique ids", () => {
    expect(newMember(1).id).not.toBe(newMember(2).id);
    expect(newMember().name).toBe("");
    expect(MAX_MEMBERS).toBe(8);
  });
});
