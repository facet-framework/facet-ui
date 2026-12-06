import { render, screen } from "@testing-library/react";
import { AppShell } from "./Shell";
it("renders application slots and applies modal isolation", () => {
  const { rerender } = render(
    <AppShell
      top="Header"
      nav="Navigation"
      chat="Messages"
      overlay="Dialog"
      modal
      reducedMotion
      theme={{ theme: "facet", mode: "light" }}
    >
      Content
    </AppShell>,
  );
  expect(screen.getByRole("main", { hidden: true })).toHaveAttribute("inert");
  expect(screen.getByTestId("app-shell")).toHaveAttribute("data-t-mode", "light");
  rerender(
    <AppShell top="Header" mobile tabbar="Tabs" focus>
      Content
    </AppShell>,
  );
  expect(screen.getByText("Tabs")).toBeInTheDocument();
  expect(screen.getByRole("main")).not.toHaveAttribute("inert");
  expect(screen.getByTestId("app-shell")).toHaveAttribute("data-focus", "on");
});

it("writes theme and mode, and no contrast or density axis", () => {
  render(
    <AppShell top="Header" theme={{ theme: "facet", mode: "dark" }}>
      Content
    </AppShell>,
  );
  const shell = screen.getByTestId("app-shell");
  expect(shell).toHaveAttribute("data-t-theme", "facet");
  expect(shell).toHaveAttribute("data-t-mode", "dark");
  expect(shell).not.toHaveAttribute("data-t-contrast");
  expect(shell).not.toHaveAttribute("data-density");
});
