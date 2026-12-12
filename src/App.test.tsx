import { act, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "@/App";

// jsdom has no layout, so focus-trap cannot find tabbable nodes. Real focus trapping is covered by Playwright.
vi.mock("focus-trap-react", () => ({
  FocusTrap: ({ children }: { children: ReactNode }) => children,
}));

describe("App", () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="modal"></div>';
    window.history.pushState({}, "", "/");
  });

  it("renders the home screen", () => {
    render(<App />);
    expect(screen.getByText("Daily Challenge")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New Game" })).toBeInTheDocument();
  });

  it("opens the difficulty picker and starts a game", async () => {
    render(<App />);
    act(() => screen.getByRole("button", { name: "New Game" }).click());
    const modal = document.getElementById("modal") as HTMLElement;
    expect(within(modal).getByRole("heading", { name: "New Game" })).toBeInTheDocument();
    act(() => within(modal).getByRole("button", { name: "Medium" }).click());
    await waitFor(() => expect(window.location.pathname).toBe("/game"));
    expect(await screen.findByText("Difficulty: Medium")).toBeInTheDocument();
    expect(document.querySelectorAll(".board__cells .cell")).toHaveLength(81);
  });
});
