// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { LoginView } from "./LoginView";

const action = async () => {};

describe("LoginView", () => {
  it("zeigt die Passwortmaske ohne Fehler", () => {
    render(<LoginView action={action} next="/" failed={false} configured />);
    const input = screen.getByLabelText("Passwort");
    expect(input).toBeRequired();
    expect(input).toHaveAttribute("autocomplete", "current-password");
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(screen.getByRole("button", { name: "Entsperren" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("markiert eine falsche Eingabe barrierefrei", () => {
    render(<LoginView action={action} next="/woche" failed configured />);
    const input = screen.getByLabelText("Passwort");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(/Das Passwort stimmt nicht/);
  });
});
