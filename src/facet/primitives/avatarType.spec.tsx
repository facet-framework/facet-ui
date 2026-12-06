import { render, screen } from "@testing-library/react";

import { Avatar } from "./activity";

describe("Avatar initials", () => {
  it.each([
    [24, "meta"],
    [32, "meta"],
    [48, "heading"],
    [64, "title"],
  ])("sizes an avatar of %ipx with the %s role", (size, role) => {
    render(<Avatar name="Ada Lovelace" size={size} />);
    expect(screen.getByRole("img")).toHaveStyle({ fontSize: `var(--t-text-${role}-size)` });
  });
});
