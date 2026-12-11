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
import {
  act,
  render,
  screen,
  cleanup,
  fireEvent,
  waitFor,
} from "@testing-library/react";
import { useContext } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import App from "../App";
import ediTDorContext from "../context/ediTDorContext";
import { decompressSharedTd } from "../share";
import {
  THING_DESCRIPTION_LAMP_V_STRING,
  THING_DESCRIPTION_LAMP_JSON,
} from "./constants";

vi.mock("@node-wot/browser-bundle", () => ({
  Core: {
    Servient: vi.fn().mockImplementation(() => ({
      addClientFactory: vi.fn(),
      start: vi.fn().mockResolvedValue({
        consume: vi.fn(),
      }),
    })),
  },
  Http: {
    HttpClientFactory: vi.fn(),
  },
}));

vi.mock("../components/Editor/JsonEditor", () => ({
  default: () => {
    const { offlineTD, updateOfflineTD } = useContext(ediTDorContext);

    return (
      <>
        <pre data-testid="offline-td">{offlineTD}</pre>
        <textarea
          aria-label="JSON source"
          value={offlineTD}
          onChange={(event) => updateOfflineTD(event.target.value)}
        />
      </>
    );
  },
}));

vi.mock("../components/TDViewer/TDViewer", () => ({
  default: () => {
    const { parsedTD } = useContext(ediTDorContext);
    return <div>TDViewer{parsedTD.title && <h1>{parsedTD.title}</h1>}</div>;
  },
}));

vi.mock("../share", () => ({
  decompressSharedTd: vi.fn(),
}));

vi.mock("@column-resizer/react", async () => {
  const { forwardRef } = await import("react");
  const Pane = forwardRef<HTMLDivElement, React.PropsWithChildren>(
    ({ children }, ref) => <div ref={ref}>{children}</div>
  );
  return { Container: Pane, Section: Pane, Bar: Pane };
});

vi.mock("../components/Dialogs/ConvertTmDialog", async () => {
  const React = await import("react");

  const MockConvertTmDialog = React.forwardRef((_props, ref) => {
    React.useImperativeHandle(ref, () => ({
      openModal: () => undefined,
      close: () => undefined,
    }));

    return null;
  });

  return { default: MockConvertTmDialog };
});

vi.mock("../components/Dialogs/CreateTdDialog", async () => {
  const React = await import("react");

  const MockCreateTdDialog = React.forwardRef((_props, ref) => {
    React.useImperativeHandle(ref, () => ({
      openModal: () => undefined,
    }));

    return null;
  });

  return { default: MockCreateTdDialog };
});

vi.mock("../components/Dialogs/ShareDialog", async () => {
  const React = await import("react");

  const MockShareDialog = React.forwardRef((_props, ref) => {
    React.useImperativeHandle(ref, () => ({
      openModal: () => undefined,
    }));

    return null;
  });

  return { default: MockShareDialog };
});

vi.mock("../components/Dialogs/ContributeToCatalogDialog", async () => {
  const React = await import("react");

  const MockContributeToCatalogDialog = React.forwardRef((_props, ref) => {
    React.useImperativeHandle(ref, () => ({
      openModal: () => undefined,
      close: () => undefined,
    }));

    return null;
  });

  return { default: MockContributeToCatalogDialog };
});

vi.mock("../components/Dialogs/SendTDDialog", async () => {
  const React = await import("react");

  const MockSendTdDialog = React.forwardRef((_props, ref) => {
    React.useImperativeHandle(ref, () => ({
      openModal: () => undefined,
      close: () => undefined,
    }));

    return null;
  });

  return { default: MockSendTdDialog };
});

const mockedDecompressSharedTd = vi.mocked(decompressSharedTd);

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, "", "/");

  Object.defineProperty(window, "opener", {
    configurable: true,
    writable: true,
    value: null,
  });

  Object.defineProperty(window, "confirm", {
    configurable: true,
    writable: true,
    value: vi.fn(() => true),
  });

  class ResizeObserverMock {
    observe() {}
    disconnect() {}
    unobserve() {}
  }

  vi.stubGlobal("ResizeObserver", ResizeObserverMock);
  mockedDecompressSharedTd.mockReset();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  localStorage.clear();
  window.history.replaceState({}, "", "/");
});

test("swaps the mounted panes on divider activation and keyboard clicks", () => {
  render(<App />);

  const editor = screen.getByTestId("offline-td");
  const viewer = screen.getByText("TDViewer");
  const swapButton = screen.getByRole("button", {
    name: "Swap editor and viewer",
  });
  const divider = swapButton.parentElement!;

  expect(divider.previousElementSibling).toContainElement(viewer);
  expect(divider.nextElementSibling).toContainElement(editor);
  expect(localStorage.getItem("editdor.paneOrder")).toBe("viewer-first");
  fireEvent(divider, new CustomEvent("bar:click"));
  expect(divider.previousElementSibling).toContainElement(editor);
  expect(divider.nextElementSibling).toContainElement(viewer);
  expect(localStorage.getItem("editdor.paneOrder")).toBe("editor-first");

  fireEvent.click(swapButton, { detail: 0 });
  expect(divider.previousElementSibling).toContainElement(viewer);
  expect(divider.nextElementSibling).toContainElement(editor);
});

test("restores the saved pane order on mount", () => {
  localStorage.setItem("editdor.paneOrder", "editor-first");
  render(<App />);

  const divider = screen.getByRole("button", {
    name: "Swap editor and viewer",
  }).parentElement;
  expect(divider?.previousElementSibling).toContainElement(
    screen.getByTestId("offline-td")
  );
});

test("stays idle while the fallback file picker is open or canceled", async () => {
  render(<App />);
  const workspace = screen.getByRole("region", { name: "Workspace" });
  const fileInput = document.getElementById("fileInput")!;
  fireEvent.click(screen.getByRole("button", { name: /^open$/i }));
  expect(workspace).toHaveAttribute("aria-busy", "false");

  await act(async () => {
    fireEvent(fileInput, new Event("cancel"));
  });

  expect(workspace).toHaveAttribute("aria-busy", "false");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("loads native selections only after the picker closes and reports unreadable files", async () => {
  let finishRead = () => {};
  const text = new Promise<string>((resolve) => {
    finishRead = () => resolve('{"title":"Lamp"}');
  });
  const handles = [
    {
      name: "missing.json",
      getFile: vi.fn().mockRejectedValue(new Error("Unavailable")),
    },
    {
      name: "lamp.json",
      getFile: vi.fn().mockResolvedValue({
        name: "lamp.json",
        text: () => text,
      }),
    },
  ];
  let finishSelection = () => {};
  const selection = new Promise<typeof handles>((resolve) => {
    finishSelection = () => resolve(handles);
  });
  const picker = vi.fn().mockReturnValue(selection);
  vi.stubGlobal("showOpenFilePicker", picker);
  render(<App />);
  const open = screen.getByRole("button", { name: /^open$/i });
  const workspace = screen.getByRole("region", { name: "Workspace" });
  fireEvent.click(open);
  fireEvent.click(open);
  expect(picker).toHaveBeenCalledTimes(1);
  expect(workspace).toHaveAttribute("aria-busy", "false");
  await act(async () => finishSelection());
  expect(workspace).toHaveAttribute("aria-busy", "true");
  await act(async () => finishRead());

  expect(workspace).toHaveAttribute("aria-busy", "false");
  expect(
    screen.getByRole("tab", { name: "lamp.json", selected: true })
  ).toBeInTheDocument();
  expect(picker).toHaveBeenCalledWith(
    expect.objectContaining({ multiple: true })
  );
  expect(
    screen.queryByRole("tab", { name: "missing.json" })
  ).not.toBeInTheDocument();
  expect(screen.getByText("Could not read: missing.json")).toBeInTheDocument();
});

test("loads a native download only after the save picker closes", async () => {
  let finishWrite = () => {};
  const writing = new Promise<void>((resolve) => {
    finishWrite = resolve;
  });
  const write = vi.fn().mockReturnValue(writing);
  const fileHandle = {
    createWritable: async () => ({ write, close: async () => {} }),
  };
  let finishSelection = () => {};
  const selection = new Promise<typeof fileHandle>((resolve) => {
    finishSelection = () => resolve(fileHandle);
  });
  const picker = vi.fn().mockReturnValue(selection);
  vi.stubGlobal("showOpenFilePicker", vi.fn());
  vi.stubGlobal("showSaveFilePicker", picker);
  render(<App />);

  const text = '{"title":"Lamp"}';
  const workspace = screen.getByRole("region", { name: "Workspace" });
  fireEvent.change(screen.getByRole("textbox", { name: "JSON source" }), {
    target: { value: text },
  });
  fireEvent.click(screen.getByRole("button", { name: "Download" }));
  expect(picker).toHaveBeenCalledOnce();
  expect(workspace).toHaveAttribute("aria-busy", "false");
  await act(async () => finishSelection());
  expect(write).toHaveBeenCalledWith(text);
  expect(workspace).toHaveAttribute("aria-busy", "true");
  await act(async () => finishWrite());
  expect(workspace).toHaveAttribute("aria-busy", "false");
});

test("opens multiple files and keeps the editor, viewer, and drafts scoped to the selected tab", async () => {
  render(<App />);
  const lampText = '{"title":"Lamp"}';
  const sensorText = '{"title":"Sensor"}';
  const upload = (...files: File[]) => {
    fireEvent.click(screen.getByRole("button", { name: /^open$/i }));
    fireEvent.change(document.getElementById("fileInput")!, {
      target: { files },
    });
  };
  upload(
    new File([lampText], "lamp.json"),
    new File([sensorText], "sensor.jsonld")
  );

  const lamp = await screen.findByRole("tab", {
    name: "lamp.json",
    selected: true,
  });
  const sensor = screen.getByRole("tab", {
    name: "sensor.jsonld",
    selected: false,
  });
  const editor = screen.getByRole("textbox", { name: "JSON source" });
  expect(editor).toHaveValue(lampText);
  expect(screen.getByRole("heading", { name: "Lamp" })).toBeInTheDocument();
  expect(
    screen.queryByRole("tab", { name: "Untitled" })
  ).not.toBeInTheDocument();

  fireEvent.keyDown(lamp, { key: "ArrowRight" });
  expect(sensor).toHaveFocus();
  expect(sensor).toHaveAttribute("aria-selected", "true");
  expect(editor).toHaveValue(sensorText);
  expect(screen.getByRole("heading", { name: "Sensor" })).toBeInTheDocument();

  const invalidDraft = '{"title":"New sensor"';
  fireEvent.change(editor, { target: { value: invalidDraft } });
  upload(new File(['{"title":"Door"}'], "door.json"));
  await screen.findByRole("heading", { name: "Door" });
  fireEvent.click(lamp);
  expect(editor).toHaveValue(lampText);
  fireEvent.click(sensor);
  expect(editor).toHaveValue(invalidDraft);
  expect(screen.getByRole("heading", { name: "Sensor" })).toBeInTheDocument();
  expect(sensor).toHaveAccessibleName("sensor.jsonld, unsaved changes");

  vi.mocked(window.confirm).mockReturnValueOnce(false);
  fireEvent.keyDown(sensor, { key: "Delete" });
  expect(sensor).toBeInTheDocument();
  fireEvent.keyDown(sensor, { key: "Delete" });
  expect(sensor).not.toBeInTheDocument();
  expect(
    screen.getByRole("tab", { name: "door.json", selected: true })
  ).toHaveFocus();
  expect(screen.getByRole("heading", { name: "Door" })).toBeInTheDocument();
});

describe("App component URL bootstrapping logic", () => {
  test("reads northbound, southbound and value path from url params and shows them in Settings", () => {
    window.history.replaceState(
      {},
      "",
      "/?northbound=http://localhost:8080&southbound=http://localhost:9090&valuePath=/foo/bar"
    );

    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /settings/i }));

    const northboundInput = screen.getByLabelText(/target url northbound/i);
    const southboundInput = screen.getByLabelText(/target url southbound/i);
    const valuePathInput = screen.getByLabelText(/json pointer path/i);

    expect(northboundInput).toHaveValue("http://localhost:8080/");
    expect(southboundInput).toHaveValue("http://localhost:9090/");
    expect(valuePathInput).toHaveValue("/foo/bar");
  });
  test("reads northbound, southbound and value path with slashes from url params and shows them in Settings", () => {
    window.history.replaceState(
      {},
      "",
      "/?northbound=http://localhost:8080/&southbound=http://localhost:9090/&valuePath=/foo/bar"
    );

    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /settings/i }));

    const northboundInput = screen.getByLabelText(/target url northbound/i);
    const southboundInput = screen.getByLabelText(/target url southbound/i);
    const valuePathInput = screen.getByLabelText(/json pointer path/i);

    expect(northboundInput).toHaveValue("http://localhost:8080/");
    expect(southboundInput).toHaveValue("http://localhost:9090/");
    expect(valuePathInput).toHaveValue("/foo/bar");
  });

  test("loads a TD from the td query param into the editor state", async () => {
    mockedDecompressSharedTd.mockReturnValue(THING_DESCRIPTION_LAMP_JSON);

    window.history.replaceState({}, "", "/?td=compressed-value");

    render(<App />);

    await waitFor(() => {
      expect(mockedDecompressSharedTd).toHaveBeenCalledWith("compressed-value");
      expect(screen.getByTestId("offline-td")).toHaveTextContent(
        '"title": "MyLampThing"'
      );
      expect(screen.getByTestId("offline-td")).toHaveTextContent(
        '"id": "urn:uuid:0804d572-cce8-422a-bb7c-4412fcd56f06"'
      );
    });
  });

  test("loads a TD from local storage when the localstorage query param is present", async () => {
    localStorage.setItem("td", THING_DESCRIPTION_LAMP_V_STRING);

    window.history.replaceState({}, "", "/?localstorage=1");

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId("offline-td")).toHaveTextContent(
        '"title": "MyLampThing"'
      );
      expect(screen.getByTestId("offline-td")).toHaveTextContent(
        '"id": "urn:uuid:0804d572-cce8-422a-bb7c-4412fcd56f06"'
      );
    });
  });
  test("shows an error when localstorage query param exists but td is missing", async () => {
    window.history.replaceState({}, "", "/?localstorage=1");

    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByText(/request to read td from local storage failed/i)
      ).toBeInTheDocument();
    });

    expect(screen.getByTestId("offline-td")).toHaveTextContent("");
  });

  test("loads invalid JSON from local storage as raw text and shows an error", async () => {
    localStorage.setItem("td", "not-json");

    window.history.replaceState({}, "", "/?localstorage=1");

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId("offline-td")).toHaveTextContent("not-json");
      expect(
        screen.getByText(
          /tried to json parse the td from local storage, but failed/i
        )
      ).toBeInTheDocument();
    });
  });
  test("does nothing when no relevant URL params are present", async () => {
    window.history.replaceState({}, "", "/");

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId("offline-td")).toHaveTextContent("");
    });

    expect(mockedDecompressSharedTd).not.toHaveBeenCalled();
    expect(
      screen.queryByText(/couldn't be reconstructed/i)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/request to read td from local storage failed/i)
    ).not.toBeInTheDocument();
  });
  test("shows an error when the td query param cannot be decompressed", async () => {
    mockedDecompressSharedTd.mockReturnValue(undefined);

    window.history.replaceState({}, "", "/?td=broken-value");

    render(<App />);

    await waitFor(() => {
      expect(mockedDecompressSharedTd).toHaveBeenCalledWith("broken-value");
      expect(
        screen.getByText(
          /the lz compressed td found in the url couldn't be reconstructed/i
        )
      ).toBeInTheDocument();
    });

    expect(screen.getByTestId("offline-td")).toHaveTextContent("");
  });
  test("loads local storage after td when both query params are present", async () => {
    mockedDecompressSharedTd.mockReturnValue({
      title: "FromCompressedTd",
      id: "urn:compressed",
    });

    localStorage.setItem("td", THING_DESCRIPTION_LAMP_V_STRING);

    window.history.replaceState({}, "", "/?td=compressed-value&localstorage=1");

    render(<App />);

    await waitFor(() => {
      expect(mockedDecompressSharedTd).toHaveBeenCalledWith("compressed-value");
      expect(screen.getByTestId("offline-td")).toHaveTextContent(
        '"title": "MyLampThing"'
      );
      expect(screen.getByTestId("offline-td")).toHaveTextContent(
        '"id": "urn:uuid:0804d572-cce8-422a-bb7c-4412fcd56f06"'
      );
    });

    expect(screen.getByTestId("offline-td")).not.toHaveTextContent(
      '"title": "FromCompressedTd"'
    );
  });
  test("does not read local storage when td decompression fails even if localstorage is present", async () => {
    mockedDecompressSharedTd.mockReturnValue(undefined);
    localStorage.setItem("td", THING_DESCRIPTION_LAMP_V_STRING);

    window.history.replaceState({}, "", "/?td=broken-value&localstorage=1");

    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByText(
          /the lz compressed td found in the url couldn't be reconstructed/i
        )
      ).toBeInTheDocument();
    });

    expect(screen.getByTestId("offline-td")).toHaveTextContent("");
  });
  test("shows an error when persisting URL params to local storage fails", async () => {
    const setItemSpy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("storage failed");
      });

    window.history.replaceState(
      {},
      "",
      "/?northbound=http://localhost:8080&southbound=http://localhost:9090&valuePath=/foo/bar"
    );

    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByText(/failed to persist url parameters to local storage/i)
      ).toBeInTheDocument();
    });

    setItemSpy.mockRestore();
  });
});

describe("App component receive message from other application", () => {
  test("notifies the opener that editdor is ready on mount", () => {
    const openerRef = {
      postMessage: vi.fn(),
    };

    Object.defineProperty(window, "opener", {
      configurable: true,
      writable: true,
      value: openerRef,
    });

    render(<App />);

    expect(openerRef.postMessage).toHaveBeenCalledWith(
      {
        type: "APPLICATION_READY",
      },
      "*"
    );
  });
  test("loads a TD received from the other application after confirmation", async () => {
    const openerRef = {
      postMessage: vi.fn(),
    };

    Object.defineProperty(window, "opener", {
      configurable: true,
      writable: true,
      value: openerRef,
    });

    render(<App />);

    const event = new MessageEvent("message", {
      origin: "http://localhost:5175",
      data: {
        type: "LOAD_TD",
        description: "Imported TD",
        payload: THING_DESCRIPTION_LAMP_V_STRING,
      },
    });

    Object.defineProperty(event, "source", {
      configurable: true,
      value: openerRef,
    });

    await act(async () => {
      window.dispatchEvent(event);
    });

    expect(
      await screen.findByText(
        'The Thing Description "Imported TD" was received from the other application.'
      )
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /confirm/i }));

    await waitFor(() => {
      expect(screen.getByTestId("offline-td")).toHaveTextContent(
        '"title": "MyLampThing"'
      );
      expect(screen.getByTestId("offline-td")).toHaveTextContent(
        '"id": "urn:uuid:0804d572-cce8-422a-bb7c-4412fcd56f06"'
      );
    });
  });
  test("ignores LOAD_TD messages from a source other than window.opener", async () => {
    const openerRef = { postMessage: vi.fn() };

    Object.defineProperty(window, "opener", {
      configurable: true,
      writable: true,
      value: openerRef,
    });

    render(<App />);

    const event = new MessageEvent("message", {
      origin: "http://localhost:5175",
      data: {
        type: "LOAD_TD",
        description: "Imported TD",
        payload: THING_DESCRIPTION_LAMP_V_STRING,
      },
    });

    Object.defineProperty(event, "source", {
      configurable: true,
      value: {},
    });

    await act(async () => {
      window.dispatchEvent(event);
    });

    await waitFor(() => {
      expect(screen.getByTestId("offline-td")).toHaveTextContent("");
    });

    expect(
      screen.queryByText(/received from the other application/i)
    ).not.toBeInTheDocument();
  });
  test("shows an error when the other application sends invalid JSON", async () => {
    const openerRef = { postMessage: vi.fn() };

    Object.defineProperty(window, "opener", {
      configurable: true,
      writable: true,
      value: openerRef,
    });

    render(<App />);

    const event = new MessageEvent("message", {
      origin: "http://localhost:5175",
      data: {
        type: "LOAD_TD",
        description: "Broken TD",
        payload: "not-json",
      },
    });

    Object.defineProperty(event, "source", {
      configurable: true,
      value: openerRef,
    });

    await act(async () => {
      window.dispatchEvent(event);
    });

    expect(
      await screen.findByText(
        /received invalid json from the other application/i
      )
    ).toBeInTheDocument();

    expect(screen.getByTestId("offline-td")).toHaveTextContent("");
  });
  test("does not load the received TD when the user cancels", async () => {
    const openerRef = { postMessage: vi.fn() };

    Object.defineProperty(window, "opener", {
      configurable: true,
      writable: true,
      value: openerRef,
    });

    render(<App />);

    const event = new MessageEvent("message", {
      origin: "http://localhost:5175",
      data: {
        type: "LOAD_TD",
        description: "Imported TD",
        payload: THING_DESCRIPTION_LAMP_V_STRING,
      },
    });

    Object.defineProperty(event, "source", {
      configurable: true,
      value: openerRef,
    });

    await act(async () => {
      window.dispatchEvent(event);
    });

    expect(
      await screen.findByText(
        'The Thing Description "Imported TD" was received from the other application.'
      )
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));

    await waitFor(() => {
      expect(screen.getByTestId("offline-td")).toHaveTextContent("");
    });

    expect(
      screen.queryByText(/received from the other application/i)
    ).not.toBeInTheDocument();
  });
  test("ignores messages that are not valid LOAD_TD payloads", async () => {
    const openerRef = { postMessage: vi.fn() };

    Object.defineProperty(window, "opener", {
      configurable: true,
      writable: true,
      value: openerRef,
    });

    render(<App />);

    const event = new MessageEvent("message", {
      origin: "http://localhost:5175",
      data: { type: "LOAD_TD", payload: THING_DESCRIPTION_LAMP_V_STRING },
    });

    Object.defineProperty(event, "source", {
      configurable: true,
      value: openerRef,
    });

    await act(async () => {
      window.dispatchEvent(event);
    });

    await waitFor(() => {
      expect(screen.getByTestId("offline-td")).toHaveTextContent("");
    });

    expect(
      screen.queryByText(/received from the other application/i)
    ).not.toBeInTheDocument();
  });
});
