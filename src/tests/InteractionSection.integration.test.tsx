import React from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import InteractionSection from "../components/TDViewer/components/InteractionSection";
import ediTDorContext from "../context/ediTDorContext";
import { editdorReducer } from "../context/editorReducers";
import {
  THING_DESCRIPTION_LAMP_JSON,
  THING_DESCRIPTION_LAMP_V_STRING,
  createContextValue,
} from "./constants";

const { readProperty } = vi.hoisted(() => ({
  readProperty: vi.fn().mockResolvedValue({ value: async () => 42 }),
}));

vi.mock("@node-wot/browser-bundle", () => ({
  Core: {
    Servient: vi.fn().mockImplementation(() => ({
      addClientFactory: vi.fn(),
      start: vi.fn().mockResolvedValue({
        consume: vi.fn().mockResolvedValue({ readProperty }),
      }),
    })),
  },
  Http: {
    HttpClientFactory: vi.fn(),
    HttpsClientFactory: vi.fn(),
  },
}));

vi.mock("@monaco-editor/react", () => ({
  default: ({
    value,
    onChange,
  }: {
    value: string;
    onChange: (value: string) => void;
  }) => (
    <textarea
      aria-label="JSON draft"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}));

vi.mock("../components/Dialogs/AddActionDialog", async () => {
  const React = await import("react");

  const MockAddActionDialog = React.forwardRef((_props, ref) => {
    React.useImperativeHandle(ref, () => ({ openModal: () => undefined }));
    return null;
  });

  return { default: MockAddActionDialog };
});

vi.mock("../components/Dialogs/AddEventDialog", async () => {
  const React = await import("react");

  const MockAddEventDialog = React.forwardRef((_props, ref) => {
    React.useImperativeHandle(ref, () => ({ openModal: () => undefined }));
    return null;
  });

  return { default: MockAddEventDialog };
});

vi.mock("../components/Dialogs/AddPropertyDialog", async () => {
  const React = await import("react");

  const MockAddPropertyDialog = React.forwardRef((_props, ref) => {
    React.useImperativeHandle(ref, () => ({ openModal: () => undefined }));
    return null;
  });

  return { AddPropertyDialog: MockAddPropertyDialog };
});

vi.mock("../components/Dialogs/AddFormDialog", async () => {
  const React = await import("react");

  const MockAddFormDialog = React.forwardRef((_props, ref) => {
    React.useImperativeHandle(ref, () => ({
      openModal: () => undefined,
      close: () => undefined,
    }));
    return null;
  });

  return { default: MockAddFormDialog };
});

vi.mock("../components/TDViewer/components/EditProperties", () => ({
  default: () => null,
}));

const createInitialEditorState = (): EditorState => {
  const value = createContextValue({
    offlineTD: THING_DESCRIPTION_LAMP_V_STRING,
    parsedTD: structuredClone(THING_DESCRIPTION_LAMP_JSON),
    isValidJSON: true,
    name: THING_DESCRIPTION_LAMP_JSON.title,
  });

  return {
    offlineTD: value.offlineTD,
    isValidJSON: value.isValidJSON,
    parsedTD: value.parsedTD,
    isModified: value.isModified,
    name: value.name,
    fileHandle: value.fileHandle,
    linkedTd: value.linkedTd,
    validationMessage: value.validationMessage,
    northboundConnection: value.northboundConnection,
    contributeCatalog: value.contributeCatalog,
  };
};

const TestContextProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, dispatch] = React.useReducer(
    editdorReducer,
    undefined,
    createInitialEditorState
  );

  const contextValue = createContextValue({
    offlineTD: state.offlineTD,
    isValidJSON: state.isValidJSON,
    parsedTD: state.parsedTD,
    isModified: state.isModified,
    name: state.name,
    fileHandle: state.fileHandle,
    linkedTd: state.linkedTd,
    validationMessage: state.validationMessage,
    northboundConnection: state.northboundConnection,
    contributeCatalog: state.contributeCatalog,
    updateOfflineTD: (offlineTD: string) => {
      dispatch({ type: "UPDATE_OFFLINE_TD", offlineTD });
    },
    removeOneOfAKindReducer: (
      kind: "properties" | "actions" | "events" | string,
      oneOfAKindName: string
    ) => {
      dispatch({ type: "REMOVE_ONE_OF_A_KIND_FROM_TD", kind, oneOfAKindName });
    },
  });

  return (
    <ediTDorContext.Provider value={contextValue}>
      {children}
    </ediTDorContext.Provider>
  );
};

const OfflineTdProbe: React.FC = () => {
  const { offlineTD } = React.useContext(ediTDorContext);

  return <pre data-testid="offline-td">{offlineTD}</pre>;
};

const getOfflineTdJson = () => {
  const offlineTd = screen.getByTestId("offline-td").textContent ?? "{}";

  return JSON.parse(offlineTd);
};

describe("InteractionSection affordance flows", () => {
  beforeEach(() => {
    readProperty.mockClear();
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: vi.fn(),
    });
  });

  test("shows implicit read forms with structured fields and previews them by original index", async () => {
    const td = {
      ...THING_DESCRIPTION_LAMP_JSON,
      properties: {
        status: {
          forms: [
            { href: "/write", op: "writeproperty" },
            { href: "/read", response: { contentType: "application/json" } },
          ],
        },
        command: { writeOnly: true, forms: [{ href: "/command" }] },
      },
    };
    const context = createContextValue({ offlineTD: JSON.stringify(td) });
    render(
      <ediTDorContext.Provider value={context}>
        <InteractionSection interaction="Properties" />
      </ediTDorContext.Provider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Table" }));
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(2);
    expect(within(table).getByDisplayValue("/read")).toBeVisible();
    expect(
      within(table).getByText('{"contentType":"application/json"}')
    ).toBeVisible();

    const previewAll = screen.getByRole("button", {
      name: "Preview All Values",
    });
    expect(table.compareDocumentPosition(previewAll)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
    fireEvent.click(previewAll);
    expect(await within(table).findByText("42")).toBeVisible();
    expect(readProperty).toHaveBeenCalledExactlyOnceWith("status", {
      formIndex: 1,
    });

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "command" },
    });
    expect(within(table).getByText("No readable property forms")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Preview All Values" })
    ).toBeDisabled();
  });

  test("dismisses preview errors and clears them when the TD changes", async () => {
    const renderProperties = (offlineTD: string) => (
      <ediTDorContext.Provider value={createContextValue({ offlineTD })}>
        <InteractionSection interaction="Properties" />
      </ediTDorContext.Provider>
    );
    const { rerender } = render(
      renderProperties(THING_DESCRIPTION_LAMP_V_STRING)
    );

    fireEvent.click(screen.getByRole("button", { name: "Table" }));
    const previewAll = screen.getByRole("button", {
      name: "Preview All Values",
    });
    readProperty.mockRejectedValueOnce(new Error("Preview unavailable"));
    fireEvent.click(previewAll);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Read property failed"
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Dismiss preview errors" })
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    readProperty.mockRejectedValueOnce(new Error("Preview still unavailable"));
    fireEvent.click(previewAll);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Read property failed"
    );

    rerender(
      renderProperties(
        JSON.stringify({
          ...THING_DESCRIPTION_LAMP_JSON,
          title: "Updated lamp",
        })
      )
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(previewAll).toBeEnabled();
  });

  test("ignores a preview error that arrives after the TD changes", async () => {
    let rejectRead: (error: Error) => void = () => undefined;
    readProperty.mockReturnValueOnce(
      new Promise((_, reject) => {
        rejectRead = reject;
      })
    );
    const renderProperties = (title: string) => (
      <ediTDorContext.Provider
        value={createContextValue({
          offlineTD: JSON.stringify({ ...THING_DESCRIPTION_LAMP_JSON, title }),
        })}
      >
        <InteractionSection interaction="Properties" />
      </ediTDorContext.Provider>
    );
    const { rerender } = render(renderProperties("Original lamp"));

    fireEvent.click(screen.getByRole("button", { name: "Table" }));
    fireEvent.click(screen.getByRole("button", { name: "Preview All Values" }));
    await waitFor(() => expect(readProperty).toHaveBeenCalled());

    rerender(renderProperties("Updated lamp"));
    expect(
      screen.getByRole("button", { name: "Preview All Values" })
    ).toBeEnabled();
    await act(async () => rejectRead(new Error("Old preview unavailable")));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("shows the expanded property type above its forms and Add form", async () => {
    render(
      <TestContextProvider>
        <InteractionSection interaction="Properties" />
      </TestContextProvider>
    );

    fireEvent.click(screen.getByText("status"));
    const type = screen.getByText("string", { selector: "dd" });
    const formsHeading = screen.getByRole("heading", { name: "Forms" });
    const form = screen.getByText("https://mylamp.example.com/status");
    const addForm = await screen.findByRole("button", { name: "Add form" });
    expect(type.compareDocumentPosition(formsHeading)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
    expect(form.compareDocumentPosition(addForm)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });

  test("shows a form save error and saves after the JSON is corrected", () => {
    render(
      <TestContextProvider>
        <InteractionSection interaction="Properties" />
        <OfflineTdProbe />
      </TestContextProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Table" }));
    const editControl = screen
      .getByRole("table")
      .querySelector('[data-tooltip-id="edit"]');
    expect(editControl).not.toBeNull();
    if (!editControl) return;
    fireEvent.click(editControl);

    const draft = screen.getByRole("textbox", { name: "JSON draft" });
    const save = screen.getByRole("button", { name: "Save" });
    fireEvent.change(draft, { target: { value: '{"href":' } });
    fireEvent.click(save);

    expect(screen.getByRole("alert")).toHaveTextContent(/^Invalid JSON:/);
    expect(draft).toHaveValue('{"href":');
    expect(getOfflineTdJson()).toEqual(THING_DESCRIPTION_LAMP_JSON);

    fireEvent.change(draft, { target: { value: '{"href":"/updated"}' } });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.click(save);

    expect(
      screen.queryByRole("textbox", { name: "JSON draft" })
    ).not.toBeInTheDocument();
    expect(getOfflineTdJson().properties.status.forms[0].href).toBe("/updated");
  });

  test("copies a property, opens the new affordance, and highlights it", async () => {
    render(
      <TestContextProvider>
        <InteractionSection interaction="Properties" />
        <OfflineTdProbe />
      </TestContextProvider>
    );

    fireEvent.click(screen.getByText("status"));
    const copyButton = await screen.findByRole("button", {
      name: /copy property/i,
    });
    fireEvent.click(copyButton);

    await waitFor(() => {
      const td = getOfflineTdJson();

      expect(td.properties).toHaveProperty("status");
      expect(td.properties).toHaveProperty("status_copy");
      expect(td.actions).toHaveProperty("toggle");
      expect(td.events).toHaveProperty("overheating");
    });

    await waitFor(() => {
      expect(screen.getByText("status_copy")).toBeInTheDocument();
    });

    const copiedAffordance = document.getElementById("property-status_copy");

    expect(copiedAffordance).toHaveAttribute("open");
    expect(copiedAffordance).toHaveClass("border-green-400");
    expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalled();
  });

  test("copies an action, opens the new affordance, and updates parsed offlineTd", async () => {
    render(
      <TestContextProvider>
        <InteractionSection interaction="Actions" />
        <OfflineTdProbe />
      </TestContextProvider>
    );

    fireEvent.click(screen.getByText("toggle"));

    fireEvent.click(
      await screen.findByRole("button", { name: /copy action/i })
    );

    await waitFor(() => {
      const td = getOfflineTdJson();

      expect(td.actions).toHaveProperty("toggle");
      expect(td.actions).toHaveProperty("toggle_copy");
      expect(td.properties).toHaveProperty("status");
    });

    await waitFor(() => {
      expect(screen.getByText("toggle_copy")).toBeInTheDocument();
    });

    const copiedAffordance = document.getElementById("action-toggle_copy");

    expect(copiedAffordance).toHaveAttribute("open");
    expect(copiedAffordance).toHaveClass("border-green-400");
  });

  test("hides and shows the copy affordance button with property expansion state", async () => {
    render(
      <TestContextProvider>
        <InteractionSection interaction="Properties" />
      </TestContextProvider>
    );

    expect(
      screen.queryByRole("button", { name: /copy property/i })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByText("status"));

    expect(
      await screen.findByRole("button", { name: /copy property/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("status"));

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: /copy property/i })
      ).not.toBeInTheDocument();
    });
  });

  test("hides and shows the delete affordance button with property expansion state", async () => {
    render(
      <TestContextProvider>
        <InteractionSection interaction="Properties" />
      </TestContextProvider>
    );

    expect(
      screen.queryByRole("button", { name: /delete property/i })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByText("status"));

    expect(
      await screen.findByRole("button", { name: /delete property/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("status"));

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: /delete property/i })
      ).not.toBeInTheDocument();
    });
  });

  test("deletes a property and updates offlineTd", async () => {
    render(
      <TestContextProvider>
        <InteractionSection interaction="Properties" />
        <OfflineTdProbe />
      </TestContextProvider>
    );

    fireEvent.click(screen.getByText("status"));
    fireEvent.click(
      await screen.findByRole("button", { name: /delete property/i })
    );

    await waitFor(() => {
      const td = getOfflineTdJson();

      expect(td.properties).not.toHaveProperty("status");
      expect(td.actions).toHaveProperty("toggle");
      expect(td.events).toHaveProperty("overheating");
    });

    await waitFor(() => {
      expect(screen.queryByText("status")).not.toBeInTheDocument();
    });
  });
});
