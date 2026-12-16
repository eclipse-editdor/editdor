/********************************************************************************
 * Copyright (c) 2026 Contributors to the Eclipse Foundation
 *
 * See the NOTICE file(s) distributed with this work for additional
 * information regarding copyright ownership.
 *
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License v. 2.0 which is available at
 * http://www.eclipse.org/legal/epl-2.0, or the W3C Software Notice and
 *
 * SPDX-License-Identifier: EPL-2.0 OR W3C-20150513
 ********************************************************************************/
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import AppHeader from "../components/App/AppHeader";
import ediTDorContext from "../context/ediTDorContext";
import * as fileTdService from "../services/fileTdService";
import {
  THING_DESCRIPTION_LAMP_JSON,
  THING_DESCRIPTION_LAMP_V_STRING,
  createContextValue,
} from "./constants";

vi.mock("../services/fileTdService", () => ({
  readFromFiles: vi.fn(),
  saveToFile: vi.fn(),
}));

vi.mock("../components/Dialogs/ErrorDialog", () => ({
  default: ({
    isOpen,
    errorMessage,
    onClose,
  }: {
    isOpen: boolean;
    errorMessage: string;
    onClose: () => void;
  }) =>
    isOpen ? (
      <div role="alertdialog">
        <p>{errorMessage}</p>
        <button onClick={onClose}>Close</button>
      </div>
    ) : null,
}));

vi.mock("../components/Dialogs/ConvertTmDialog", async () => {
  const React = await import("react");

  const MockConvertTmDialog = React.forwardRef((_props, ref) => {
    const [opened, setOpened] = React.useState(false);

    React.useImperativeHandle(ref, () => ({
      openModal: () => setOpened(true),
      close: () => setOpened(false),
    }));

    return opened ? <div>Convert TM Dialog</div> : null;
  });

  return { default: MockConvertTmDialog };
});

vi.mock("../components/Dialogs/CreateTdDialog", async () => {
  const React = await import("react");

  const MockCreateTdDialog = React.forwardRef((_props, ref) => {
    const [opened, setOpened] = React.useState(false);

    React.useImperativeHandle(ref, () => ({
      openModal: () => setOpened(true),
    }));

    return opened ? <div>Create TD Dialog</div> : null;
  });

  return { default: MockCreateTdDialog };
});

vi.mock("../components/Dialogs/ShareDialog", async () => {
  const React = await import("react");

  const MockShareDialog = React.forwardRef((_props, ref) => {
    const [opened, setOpened] = React.useState(false);

    React.useImperativeHandle(ref, () => ({
      openModal: () => setOpened(true),
    }));

    return opened ? <div>Share Dialog</div> : null;
  });

  return { default: MockShareDialog };
});

vi.mock("../components/Dialogs/ContributeToCatalogDialog", async () => {
  const React = await import("react");

  const MockContributeDialog = React.forwardRef((_props, ref) => {
    const [opened, setOpened] = React.useState(false);

    React.useImperativeHandle(ref, () => ({
      openModal: () => setOpened(true),
      close: () => setOpened(false),
    }));

    return opened ? <div>Contribute To Catalog Dialog</div> : null;
  });

  return { default: MockContributeDialog };
});

vi.mock("../components/Dialogs/SendTDDialog", async () => {
  const React = await import("react");

  const MockSendTDDialog = React.forwardRef(
    ({ currentTdId }: { currentTdId: string }, ref) => {
      const [opened, setOpened] = React.useState(false);

      React.useImperativeHandle(ref, () => ({
        openModal: () => setOpened(true),
        close: () => setOpened(false),
      }));

      return opened ? <div>Send TD Dialog for {currentTdId}</div> : null;
    }
  );

  return { default: MockSendTDDialog };
});

const mockedReadFromFiles = vi.mocked(fileTdService.readFromFiles);
const mockedSaveToFile = vi.mocked(fileTdService.saveToFile);

const defaultJsonIndentation = 2 as const;
const noopJsonIndentationChange = () => undefined;

const renderWithContext = (
  contextOverrides: Partial<IEdiTDorContext> = {},
  getEditorText?: () => string
) => {
  const contextValue = createContextValue(contextOverrides);

  const view = render(
    <ediTDorContext.Provider value={contextValue}>
      <AppHeader
        jsonIndentation={defaultJsonIndentation}
        onJsonIndentationChange={noopJsonIndentationChange}
        onFileLoadingChange={() => undefined}
        getEditorText={getEditorText}
      />
    </ediTDorContext.Provider>
  );

  return {
    ...view,
    contextValue,
  };
};

describe("Integration test on rendering elements, actions and errors", () => {
  beforeEach(() => {
    localStorage.clear();
    mockedReadFromFiles.mockReset();
    mockedSaveToFile.mockReset();

    const modalRoot = document.createElement("div");
    modalRoot.id = "modal-root";
    document.body.appendChild(modalRoot);

    Object.defineProperty(window, "confirm", {
      configurable: true,
      writable: true,
      value: vi.fn(() => true),
    });

    Object.defineProperty(window, "open", {
      configurable: true,
      writable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    document.getElementById("modal-root")?.remove();
  });

  test.each([
    { offlineTD: "", warns: false },
    { offlineTD: " \n\t", warns: false },
    { offlineTD: "{", warns: true },
  ])(
    "requests a page-close warning: $warns for $offlineTD",
    ({ offlineTD, warns }) => {
      const { unmount } = renderWithContext({ offlineTD });
      const beforeUnload = () =>
        new Event("beforeunload", { cancelable: true });

      expect(window.dispatchEvent(beforeUnload())).toBe(!warns);

      unmount();
      expect(window.dispatchEvent(beforeUnload())).toBe(true);
    }
  );

  test("uses live editor text when it differs from the last valid document", () => {
    let editorText = "{";
    renderWithContext({ offlineTD: "{}" }, () => editorText);
    const beforeUnload = () => new Event("beforeunload", { cancelable: true });

    expect(window.dispatchEvent(beforeUnload())).toBe(false);

    editorText = "";
    expect(window.dispatchEvent(beforeUnload())).toBe(true);
  });

  test("on startup it renders the header and primary actions", () => {
    renderWithContext();

    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /logo/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /send td/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^contribute$/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^share$/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /create/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /download/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /settings/i })
    ).toBeInTheDocument();
  });

  test("when user pastes a TD it renderes the header and primary actions", () => {
    renderWithContext({
      parsedTD: THING_DESCRIPTION_LAMP_JSON,
    });
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /logo/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /send td/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^contribute$/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^share$/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /create/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /download/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /settings/i })
    ).toBeInTheDocument();
  });

  test("when user pastes a TM it renderes the header, primary actions and the To TD button", () => {
    renderWithContext({
      parsedTD: {
        ...THING_DESCRIPTION_LAMP_JSON,
        "@type": "tm:ThingModel",
      },
    });
    expect(screen.getByRole("button", { name: /to td/i })).toBeInTheDocument();
  });

  test("opens the project site when the logo button is clicked", () => {
    renderWithContext();

    fireEvent.click(screen.getByRole("button", { name: /logo/i }));

    expect(window.open).toHaveBeenCalledWith(
      "https://eclipse-editdor.github.io/editdor/",
      "_blank"
    );
  });

  test("shows the create dialog when Create is clicked", () => {
    renderWithContext();

    fireEvent.click(screen.getByRole("button", { name: /create/i }));

    expect(screen.getByText("Create TD Dialog")).toBeInTheDocument();
  });

  test("shows the share dialog when Share is clicked", () => {
    renderWithContext({ offlineTD: THING_DESCRIPTION_LAMP_V_STRING });

    fireEvent.click(screen.getByRole("button", { name: /^share$/i }));

    expect(screen.getByText("Share Dialog")).toBeInTheDocument();
  });

  test("shows the settings dialog when Settings is clicked", () => {
    localStorage.setItem("northbound", "http://localhost:8080/");
    localStorage.setItem("southbound", "http://localhost:9090/");
    localStorage.setItem("valuePath", "/foo/bar");

    renderWithContext();

    fireEvent.click(screen.getByRole("button", { name: /settings/i }));

    expect(
      screen.getByText("Change the ediTDors configuration to your needs")
    ).toBeInTheDocument();
    expect(
      screen.getByDisplayValue("http://localhost:8080/")
    ).toBeInTheDocument();
    expect(
      screen.getByDisplayValue("http://localhost:9090/")
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("/foo/bar")).toBeInTheDocument();
  });

  test.each(["", " \n\t"])(
    "disables document actions for blank text (%j)",
    (offlineTD) => {
      renderWithContext({ offlineTD, parsedTD: { "@type": "tm:ThingModel" } });

      for (const name of [
        "Send TD",
        "Contribute",
        "Share",
        "To TD",
        "Download",
      ]) {
        expect(screen.getByRole("button", { name })).toBeDisabled();
      }
      for (const name of ["Open", "Create", "Settings"]) {
        expect(screen.getByRole("button", { name })).toBeEnabled();
      }

      fireEvent.keyDown(document, { key: "s", ctrlKey: true, metaKey: true });
      expect(mockedSaveToFile).not.toHaveBeenCalled();
    }
  );

  test("shows an error when Send TD is clicked without a configured southbound URL", () => {
    renderWithContext({
      offlineTD: THING_DESCRIPTION_LAMP_V_STRING,
      parsedTD: THING_DESCRIPTION_LAMP_JSON,
    });

    fireEvent.click(screen.getByRole("button", { name: /send td/i }));

    expect(
      screen.getByText(/no southbound url available/i)
    ).toBeInTheDocument();
  });

  test("opens the Send TD dialog when TD, southbound URL, and id are available", () => {
    localStorage.setItem("southbound", "http://localhost:8080");

    renderWithContext({
      offlineTD: THING_DESCRIPTION_LAMP_V_STRING,
      parsedTD: THING_DESCRIPTION_LAMP_JSON,
    });

    fireEvent.click(screen.getByRole("button", { name: /send td/i }));

    expect(
      screen.getByText(`Send TD Dialog for ${THING_DESCRIPTION_LAMP_JSON.id}`)
    ).toBeInTheDocument();
  });

  test("shows an error when Contribute to Catalog is clicked for a non-TM document", () => {
    renderWithContext({
      offlineTD: THING_DESCRIPTION_LAMP_V_STRING,
      parsedTD: THING_DESCRIPTION_LAMP_JSON,
    });

    fireEvent.click(screen.getByRole("button", { name: /^contribute$/i }));

    expect(
      screen.getByText(/the tm must have the following pair key\/value/i)
    ).toBeInTheDocument();
  });

  test("opens the Contribute to Catalog dialog for a valid TM", () => {
    renderWithContext({
      offlineTD: THING_DESCRIPTION_LAMP_V_STRING,
      parsedTD: {
        ...THING_DESCRIPTION_LAMP_JSON,
        "@type": "tm:ThingModel",
      },
      validationMessage: {
        report: {
          json: null,
          schema: "passed",
          defaults: null,
          jsonld: null,
          additional: null,
        },
        details: {
          enumConst: null,
          propItems: null,
          security: null,
          propUniqueness: null,
          multiLangConsistency: null,
          linksRelTypeCount: null,
          readWriteOnly: null,
          uriVariableSecurity: null,
        },
        detailComments: {
          enumConst: null,
          propItems: null,
          security: null,
          propUniqueness: null,
          multiLangConsistency: null,
          linksRelTypeCount: null,
          readWriteOnly: null,
          uriVariableSecurity: null,
        },
        validationErrors: {
          json: "",
          schema: "",
        },
        customMessage: "",
      },
    });

    fireEvent.click(screen.getByRole("button", { name: /^contribute$/i }));

    expect(
      screen.getByText("Contribute To Catalog Dialog")
    ).toBeInTheDocument();
  });

  test("opens the Convert TM dialog when To TD is clicked", () => {
    const thingModel = {
      ...THING_DESCRIPTION_LAMP_JSON,
      "@type": "tm:ThingModel",
    };
    renderWithContext({
      offlineTD: JSON.stringify(thingModel),
      parsedTD: thingModel,
    });

    fireEvent.click(screen.getByRole("button", { name: /to td/i }));

    expect(screen.getByText("Convert TM Dialog")).toBeInTheDocument();
  });

  test("opens a batch without asking to discard the current document", async () => {
    const files = [
      { td: THING_DESCRIPTION_LAMP_V_STRING, fileName: "lamp.jsonld" },
      { td: '{"title":"Sensor"}', fileName: "sensor.json" },
    ];
    mockedReadFromFiles.mockResolvedValue({ files, failedNames: [] });
    const { contextValue } = renderWithContext({ isModified: true });
    fireEvent.click(screen.getByRole("button", { name: /open/i }));

    await waitFor(() =>
      expect(contextValue.openDocuments).toHaveBeenCalledWith(files)
    );
    expect(window.confirm).not.toHaveBeenCalled();
    expect(contextValue.updateOfflineTD).not.toHaveBeenCalled();
  });

  test("saves the current TD when Download is clicked", async () => {
    mockedSaveToFile.mockResolvedValue("saved-handle");

    const { contextValue } = renderWithContext({
      name: "lamp",
      offlineTD: THING_DESCRIPTION_LAMP_V_STRING,
      fileHandle: null,
    });

    fireEvent.click(screen.getByRole("button", { name: /download/i }));

    await waitFor(() => {
      expect(mockedSaveToFile).toHaveBeenCalledWith(
        "lamp",
        undefined,
        THING_DESCRIPTION_LAMP_V_STRING,
        expect.any(Function)
      );
    });

    expect(contextValue.setFileHandle).toHaveBeenCalledWith("saved-handle");
    expect(contextValue.updateIsModified).toHaveBeenCalledWith(false);
  });
});
