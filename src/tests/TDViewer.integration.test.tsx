import { fireEvent, render, screen, within } from "@testing-library/react";
import { useContext } from "react";
import { describe, expect, it } from "vitest";
import { TDViewer, type TDViewerProps } from "../viewer";
import ValidationView from "../components/TDViewer/components/ValidationView";
import ediTDorContext, { defaultContext } from "../context/ediTDorContext";
import GlobalState from "../context/GlobalState";
import { tdValidator } from "../external/TdPlayground";

const description = {
  "@context": "https://www.w3.org/2022/wot/td/v1.1",
  title: "Greenhouse",
  description: "Climate control",
  securityDefinitions: { nosec_sc: { scheme: "nosec" } },
  security: "nosec_sc",
  base: "modbus+tcp://greenhouse",
  forms: [{ href: "/all", op: "readallproperties" }],
  links: [{ href: "https://example.com/manual", rel: "describedby" }],
  properties: {
    temperature: {
      forms: [{ href: "/temperature", op: ["readproperty", "writeproperty"] }],
    },
    humidity: { forms: [{ href: "/humidity" }] },
  },
  actions: { reset: { forms: [{ href: "/reset", op: "invokeaction" }] } },
  events: { alarm: { forms: [{ href: "/alarm", op: "subscribeevent" }] } },
} satisfies TDViewerProps["td"];

describe("public TDViewer", () => {
  it("adds the host class to the viewer root without removing its style scope", () => {
    const { container } = render(
      <TDViewer td={description} className="catalog-viewer compact" />
    );

    expect(container.firstElementChild).toHaveClass(
      "editdor-td-viewer",
      "catalog-viewer",
      "compact"
    );
  });

  it("renders forms, links, and affordances without editing or request controls", () => {
    const { container } = render(<TDViewer td={description} />);

    expect(screen.getByText(/Greenhouse/)).toBeVisible();
    expect(screen.getByText(/Climate control/)).toBeVisible();
    container.querySelectorAll("details").forEach((details) => {
      details.open = true;
    });

    for (const href of [
      "/all",
      "/temperature",
      "/humidity",
      "/reset",
      "/alarm",
      "https://example.com/manual",
    ]) {
      expect(screen.getAllByText(href)[0]).toBeVisible();
    }

    const navigationButtons = [
      screen.getByRole("button", { name: "Sort Properties" }),
      screen.getByRole("button", { name: "Sort Actions" }),
      screen.getByRole("button", { name: "Sort Events" }),
    ];
    for (const button of within(container).getAllByRole("button")) {
      expect(
        navigationButtons.includes(button) ||
          button.hasAttribute("aria-expanded")
      ).toBe(true);
    }
    expect(
      screen.queryByPlaceholderText(/input a value/i)
    ).not.toBeInTheDocument();

    fireEvent.click(navigationButtons[0]);
    expect(
      screen
        .getAllByRole("heading", { level: 3 })
        .slice(0, 2)
        .map((heading) => heading.textContent)
    ).toEqual(["temperature", "humidity"]);
    expect(Object.keys(description.properties)).toEqual([
      "temperature",
      "humidity",
    ]);
  });

  it("renders a Thing Model without forms or editor state", () => {
    const model = {
      "@context": ["https://www.w3.org/2022/wot/td/v1.1"],
      "@type": "tm:ThingModel",
      title: "Greenhouse model",
      properties: { humidity: { type: "number" } },
    } satisfies TDViewerProps["td"];

    render(<TDViewer td={model} />);

    expect(screen.getByText(/Greenhouse model/)).toBeVisible();
    expect(screen.getByRole("heading", { name: "humidity" })).toBeVisible();
  });
});

it("shows all checks as pending until validation reports a result", async () => {
  const ValidationHarness = () => {
    const context = useContext(ediTDorContext);
    return (
      <>
        <textarea
          aria-label="JSON source"
          onChange={(event) => context.updateOfflineTD(event.target.value)}
        />
        <button
          type="button"
          onClick={async () => {
            const result = await tdValidator(context.offlineTD, () => {}, {});
            context.updateValidationMessage({
              ...defaultContext.validationMessage,
              ...result,
            });
          }}
        >
          Finish validation
        </button>
        <ValidationView onUndo={() => {}} onRedo={() => {}} />
      </>
    );
  };

  render(
    <GlobalState>
      <ValidationHarness />
    </GlobalState>
  );
  const editor = screen.getByRole("textbox", { name: "JSON source" });
  const checks = screen.getByRole("group", { name: "Validation checks" });
  fireEvent.change(editor, { target: { value: '{"title":' } });

  expect(checks).toHaveAttribute("aria-busy", "true");
  expect(within(checks).getAllByText(/^Checking/)).toHaveLength(3);
  expect(within(checks).queryByText("Error")).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Finish validation" }));
  expect(await within(checks).findByText("Error")).toBeVisible();
  expect(checks).toHaveAttribute("aria-busy", "false");
  expect(within(checks).getAllByText("Not checked")).toHaveLength(2);

  fireEvent.change(editor, { target: { value: JSON.stringify(description) } });
  expect(within(checks).getAllByText(/^Checking/)).toHaveLength(3);
  expect(within(checks).queryByText("Error")).not.toBeInTheDocument();
});
