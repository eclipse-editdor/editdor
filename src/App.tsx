/********************************************************************************
 * Copyright (c) 2025 Contributors to the Eclipse Foundation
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
import React, {
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  useRef,
} from "react";
import { Repeat, X } from "react-feather";
import ediTDorContext from "./context/ediTDorContext";
import GlobalState from "./context/GlobalState";
import JsonEditor from "./components/Editor/JsonEditor";
import TDViewer from "./components/TDViewer/TDViewer";
import "./App.css";
import AppFooter from "./components/App/AppFooter";
import AppHeader from "./components/App/AppHeader";
import {
  Container,
  Section,
  Bar,
  type ColumnResizer,
} from "@column-resizer/react";
import { decompressSharedTd } from "./share";
import { editor } from "monaco-editor";
import ErrorDialog from "./components/Dialogs/ErrorDialog";
import DialogTemplate from "./components/Dialogs/DialogTemplate";

type ReadyMessage = {
  type: "APPLICATION_READY";
};

type LoadTdMessage = {
  type: "LOAD_TD";
  description: string;
  payload: string;
};

const GlobalStateWrapper = () => {
  return (
    <GlobalState>
      <App />
    </GlobalState>
  );
};

const BREAKPOINTS = {
  MEDIUM: 1141,
  SMALL: 850,
};
const STACKED_PANES_QUERY = "(width < 768px)";
const PANE_ORDER_KEY = "editdor.paneOrder";
const VIEWER_WIDTH_RATIO_KEY = "editdor.viewerWidthRatio";
const VIEWER_HEIGHT_RATIO_KEY = "editdor.viewerHeightRatio";

const App = () => {
  const context = useContext(ediTDorContext);

  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const tabListRef = useRef<HTMLDivElement>(null);
  const getEditorText = React.useCallback(
    () => editorRef.current?.getValue(),
    []
  );
  const [isEditorEmpty, setIsEditorEmpty] = useState<boolean>();
  const [jsonIndentation, setJsonIndentation] = useState<2 | 4>(2);
  const [customBreakpointsState, setCustomBreakpointsState] = useState(0);
  const tdViewerRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const resizerRef = useRef<ColumnResizer>(null);
  const editorSectionRef = useRef<HTMLDivElement>(null);
  const viewerSectionRef = useRef<HTMLDivElement>(null);
  const dividerRef = useRef<HTMLDivElement>(null);
  const [viewerFirst, setViewerFirst] = useState(() => {
    try {
      return localStorage.getItem(PANE_ORDER_KEY) !== "editor-first";
    } catch {
      return true;
    }
  });
  const [fileLoading, setFileLoading] = useState(false);
  const [stackedPanes, setStackedPanes] = useState(
    () => window.matchMedia?.(STACKED_PANES_QUERY)?.matches ?? false
  );
  const swapPositions = useRef<Array<{
    element: HTMLElement;
    rect: DOMRect;
  }> | null>(null);
  const [pendingTd, setPendingTd] = useState<string>("");
  const [pendingTitle, setPendingTitle] = useState<string>("");
  const [isOpen, setIsOpen] = useState(false);

  const [errorDisplay, setErrorDisplay] = useState<{
    state: boolean;
    message: string;
  }>({
    state: false,
    message: "",
  });

  const showError = (message: string) => {
    setErrorDisplay({ state: true, message });
  };

  const handleUndo = () => {
    if (editorRef.current) {
      editorRef.current.trigger("keyboard", "undo", null);
    }
  };

  const handleRedo = () => {
    if (editorRef.current) {
      editorRef.current.trigger("keyboard", "redo", null);
    }
  };

  const isLoadTdMessage = (value: unknown): value is LoadTdMessage => {
    if (typeof value !== "object" || value === null) {
      return false;
    }

    const message = value as Record<string, unknown>;

    return (
      message.type === "LOAD_TD" &&
      typeof message.description === "string" &&
      typeof message.payload === "string"
    );
  };

  useEffect(() => {
    const url = new URL(window.location.href);
    const paramsToStore = ["northbound", "southbound", "valuePath"];

    paramsToStore.forEach((param) => {
      const value = url.searchParams.get(param);
      if (value !== null) {
        let processedValue = value;
        if (
          (param === "northbound" || param === "southbound") &&
          !value.endsWith("/")
        ) {
          processedValue = value + "/";
        }

        try {
          localStorage.setItem(param, processedValue);
        } catch {
          showError("Failed to persist URL parameters to local storage.");
        }
      }
    });
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);

    const hasRelevantParam =
      url.searchParams.has("td") || url.searchParams.has("localstorage");

    if (!hasRelevantParam) {
      return;
    }

    const compressedTd = url.searchParams.get("td");
    if (compressedTd !== null) {
      const td = decompressSharedTd(compressedTd);
      if (td === undefined) {
        showError(
          "The lz compressed TD found in the URL couldn't be reconstructed."
        );
        return;
      }

      context.updateOfflineTD(JSON.stringify(td, null, 2));
    }

    if (url.searchParams.has("localstorage")) {
      const storedTd = localStorage.getItem("td");
      if (!storedTd) {
        showError("Request to read TD from local storage failed.");
        return;
      }

      try {
        const parsedTd: ThingDescription = JSON.parse(storedTd);
        context.updateOfflineTD(JSON.stringify(parsedTd, null, 2));
      } catch (error) {
        context.updateOfflineTD(storedTd);
        showError(
          `Tried to JSON parse the TD from local storage, but failed: ${error}`
        );
      }
    }
  }, []);

  useEffect(() => {
    if (!tdViewerRef.current) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        let width = entry.contentRect.width;
        if (width < BREAKPOINTS.MEDIUM && width > BREAKPOINTS.SMALL) {
          setCustomBreakpointsState(1);
        } else if (width < BREAKPOINTS.SMALL) {
          setCustomBreakpointsState(2);
        } else {
          setCustomBreakpointsState(0);
        }
      }
    });

    resizeObserver.observe(tdViewerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    const readyMessage: ReadyMessage = {
      type: "APPLICATION_READY",
    };

    const handleMessage = (event: MessageEvent) => {
      if (event.source !== window.opener) {
        return;
      }

      if (!isLoadTdMessage(event.data)) {
        return;
      }

      try {
        JSON.parse(event.data.payload);
        setPendingTitle(event.data.description);
        setPendingTd(event.data.payload);
        setIsOpen(true);
      } catch {
        showError("Received invalid JSON from the other application.");
      }
    };

    window.addEventListener("message", handleMessage);

    if (window.opener) {
      window.opener.postMessage(readyMessage, "*");
    }

    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, []);

  const onHandleEventRightButton = () => {
    context.updateOfflineTD(pendingTd);
    setPendingTd("");
    setIsOpen(false);
  };

  const onHandleEventLeftButton = () => {
    setPendingTd("");
    setIsOpen(false);
  };

  const swapPanes = React.useCallback((animate: boolean) => {
    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    )?.matches;

    swapPositions.current =
      animate && !reduceMotion
        ? [editorSectionRef, viewerSectionRef, dividerRef].flatMap(
            ({ current }) =>
              current
                ? [{ element: current, rect: current.getBoundingClientRect() }]
                : []
          )
        : [];
    setViewerFirst((first) => !first);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        PANE_ORDER_KEY,
        viewerFirst ? "viewer-first" : "editor-first"
      );
    } catch {
      return;
    }
  }, [viewerFirst]);

  useEffect(() => {
    const media = window.matchMedia?.(STACKED_PANES_QUERY);
    if (!media) return;

    const updateLayout = () => setStackedPanes(media.matches);
    media.addEventListener("change", updateLayout);
    return () => media.removeEventListener("change", updateLayout);
  }, []);

  useEffect(() => {
    const divider = dividerRef.current;
    if (!divider) return;

    let mouseDragActive = false;
    const handleMouseDown = (event: MouseEvent) => {
      mouseDragActive = event.button === 0;
    };
    const handleDragStatus = (event: Event) => {
      if (!(event as CustomEvent<{ isActive: boolean }>).detail.isActive) {
        mouseDragActive = false;
      }
    };
    const recoverRelease = () => {
      if (!mouseDragActive) return;

      mouseDragActive = false;
      document.dispatchEvent(new MouseEvent("mouseup"));
    };
    const handleMouseMove = (event: MouseEvent) => {
      if ((event.buttons & 1) === 0) recoverRelease();
    };

    divider.addEventListener("mousedown", handleMouseDown, true);
    divider.addEventListener("bar:status-change", handleDragStatus);
    document.addEventListener("mousemove", handleMouseMove, true);
    window.addEventListener("blur", recoverRelease);
    return () => {
      divider.removeEventListener("mousedown", handleMouseDown, true);
      divider.removeEventListener("bar:status-change", handleDragStatus);
      document.removeEventListener("mousemove", handleMouseMove, true);
      window.removeEventListener("blur", recoverRelease);
    };
  }, [stackedPanes]);

  const paneDimension = stackedPanes ? "height" : "width";
  const paneRatioKey = stackedPanes
    ? VIEWER_HEIGHT_RATIO_KEY
    : VIEWER_WIDTH_RATIO_KEY;

  const savePanePosition = () => {
    const viewerSize =
      viewerSectionRef.current?.getBoundingClientRect()[paneDimension];
    const editorSize =
      editorSectionRef.current?.getBoundingClientRect()[paneDimension];
    if (viewerSize === undefined || editorSize === undefined) return;

    const availableSize = viewerSize + editorSize;
    if (availableSize <= 0) return;

    try {
      localStorage.setItem(paneRatioKey, String(viewerSize / availableSize));
    } catch {
      return;
    }
  };

  useLayoutEffect(() => {
    if (swapPositions.current) return;

    const resizer = resizerRef.current;
    const containerSize =
      containerRef.current?.getBoundingClientRect()[paneDimension];
    const dividerSize =
      dividerRef.current?.getBoundingClientRect()[paneDimension];
    if (!resizer || !containerSize || dividerSize === undefined) return;

    let viewerRatio: number;
    try {
      const savedRatio = localStorage.getItem(paneRatioKey);
      if (!savedRatio?.trim()) return;
      viewerRatio = Number(savedRatio);
    } catch {
      return;
    }
    if (!(viewerRatio >= 0 && viewerRatio <= 1)) return;

    const availableSize = containerSize - dividerSize;
    if (availableSize <= 0) return;

    const sizes = resizer.getResizer();
    sizes.resizeSection(0, {
      toSize: availableSize * (viewerFirst ? viewerRatio : 1 - viewerRatio),
    });
    resizer.applyResizer(sizes);
  }, [paneDimension, paneRatioKey, viewerFirst]);

  useLayoutEffect(() => {
    if (!swapPositions.current) return;

    const resizer = resizerRef.current;
    if (resizer) {
      const firstPane = viewerFirst
        ? viewerSectionRef.current
        : editorSectionRef.current;
      const dimension = resizer.config.vertical ? "height" : "width";
      const size = firstPane?.getBoundingClientRect()[dimension];
      resizer.init(containerRef.current);
      if (size !== undefined) {
        const sizes = resizer.getResizer();
        sizes.resizeSection(0, { toSize: size });
        resizer.applyResizer(sizes);
      }
    }
    const animations = swapPositions.current.flatMap(({ element, rect }) => {
      const next = element.getBoundingClientRect();
      const offsetX = rect.left - next.left;
      const offsetY = rect.top - next.top;
      if ((!offsetX && !offsetY) || !element.animate) return [];

      return element.animate(
        [
          { transform: `translate(${offsetX}px, ${offsetY}px)` },
          { transform: "translate(0, 0)" },
        ],
        { duration: 240, easing: "cubic-bezier(0.77, 0, 0.175, 1)" }
      );
    });
    swapPositions.current = null;

    return () => animations.forEach((animation) => animation.cancel());
  }, [viewerFirst]);

  const { activeDocumentId, documentTabs, selectDocument, closeDocument } =
    context;
  useEffect(() => {
    tabListRef.current
      ?.querySelector(`#document-tab-${activeDocumentId}`)
      ?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [activeDocumentId]);

  const focusTab = (id: number) => {
    tabListRef.current
      ?.querySelector<HTMLButtonElement>(`#document-tab-${id}`)
      ?.focus();
  };
  const closeTab = (index: number) => {
    const tab = documentTabs[index];
    if (tab.isModified && !window.confirm(`Discard changes to ${tab.label}?`))
      return;
    const next =
      tab.id === activeDocumentId
        ? (documentTabs[index + 1] ?? documentTabs[index - 1])
        : documentTabs.find(({ id }) => id === activeDocumentId);
    if (next) focusTab(next.id);
    closeDocument(tab.id);
  };

  const editorPane = (
    <Section key="editor" ref={editorSectionRef} className="w-full md:w-5/12">
      <div className="flex h-full min-w-0 flex-col">
        <div
          ref={tabListRef}
          role="tablist"
          aria-label="Open documents"
          className="flex h-8 shrink-0 overflow-x-auto border-b border-[#3c3c3c] bg-[#252526]"
        >
          {documentTabs.map((tab, index) => {
            const selected = tab.id === activeDocumentId;
            return (
              <div
                key={tab.id}
                role="presentation"
                className={`flex min-w-0 max-w-44 shrink-0 items-center border-r border-[#3c3c3c] ${selected ? "border-t-2 border-t-blue-400 bg-[#1e1e1e] text-white" : "border-t-2 border-t-transparent text-gray-400"}`}
              >
                <button
                  id={`document-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-controls={`document-panel-${tab.id}`}
                  aria-selected={selected}
                  aria-label={
                    tab.isModified ? `${tab.label}, unsaved changes` : tab.label
                  }
                  tabIndex={selected ? 0 : -1}
                  title={tab.label}
                  className="flex h-full min-w-0 items-center gap-1.5 pl-2 pr-1 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-400"
                  onClick={() => selectDocument(tab.id)}
                  onKeyDown={(event) => {
                    const count = documentTabs.length;
                    let nextIndex: number;
                    switch (event.key) {
                      case "ArrowLeft":
                        nextIndex = (index + count - 1) % count;
                        break;
                      case "ArrowRight":
                        nextIndex = (index + 1) % count;
                        break;
                      case "Home":
                        nextIndex = 0;
                        break;
                      case "End":
                        nextIndex = count - 1;
                        break;
                      case "Delete":
                        event.preventDefault();
                        closeTab(index);
                        return;
                      default:
                        return;
                    }
                    event.preventDefault();
                    const nextId = documentTabs[nextIndex].id;
                    selectDocument(nextId);
                    focusTab(nextId);
                  }}
                >
                  <span className="truncate">{tab.label}</span>
                  {tab.isModified && (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-300"
                    />
                  )}
                </button>
                <button
                  type="button"
                  tabIndex={selected ? 0 : -1}
                  aria-label={`Close ${tab.label}`}
                  title={`Close ${tab.label}`}
                  className="mr-1 grid h-6 w-6 shrink-0 place-items-center rounded hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400"
                  onClick={() => closeTab(index)}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
        {documentTabs.map(
          ({ id }) =>
            id !== activeDocumentId && (
              <div
                key={id}
                id={`document-panel-${id}`}
                role="tabpanel"
                aria-labelledby={`document-tab-${id}`}
                hidden
              />
            )
        )}
        <div
          id={`document-panel-${activeDocumentId}`}
          role="tabpanel"
          aria-labelledby={`document-tab-${activeDocumentId}`}
          className="min-h-0 flex-1"
        >
          <JsonEditor
            editorRef={editorRef}
            jsonIndentation={jsonIndentation}
            onEmptyChange={setIsEditorEmpty}
          />
        </div>
      </div>
    </Section>
  );
  const viewerPane = (
    <Section
      key="viewer"
      ref={viewerSectionRef}
      minSize={stackedPanes ? undefined : 550}
      className="w-full min-w-16 md:w-7/12"
    >
      <div ref={tdViewerRef} className="h-full w-full">
        <TDViewer
          key={activeDocumentId}
          onUndo={handleUndo}
          onRedo={handleRedo}
          customBreakpoints={customBreakpointsState}
          onFileError={showError}
        />
      </div>
    </Section>
  );

  return (
    <main className="flex h-[100dvh] w-screen flex-col">
      <AppHeader
        jsonIndentation={jsonIndentation}
        onJsonIndentationChange={setJsonIndentation}
        onFileLoadingChange={setFileLoading}
        getEditorText={getEditorText}
        isEditorEmpty={isEditorEmpty}
      />

      <div
        className="relative min-h-0 flex-1"
        role="region"
        aria-label="Workspace"
        aria-busy={fileLoading}
      >
        <Container
          ref={containerRef}
          columnResizerRef={resizerRef}
          vertical={stackedPanes}
          afterResizing={savePanePosition}
          className="h-full bg-[#1e1e1e]"
        >
          {viewerFirst ? viewerPane : editorPane}
          <Bar
            ref={dividerRef}
            size={14}
            className="group z-10 grid cursor-row-resize touch-none place-items-center md:cursor-col-resize"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none h-[7.5px] w-full bg-gray-300 group-hover:bg-gray-700 md:h-full md:w-[7.5px]"
            />
            <button
              type="button"
              aria-label="Swap editor and viewer"
              title="Swap editor and viewer"
              onMouseDownCapture={(event) => event.stopPropagation()}
              onTouchStartCapture={(event) => event.stopPropagation()}
              onClick={(event) => swapPanes(event.detail !== 0)}
              className="absolute left-1/2 top-1/2 z-10 grid h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-gray-400 bg-gray-100 text-gray-950 opacity-0 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:none)]:opacity-100"
            >
              <Repeat
                size={10}
                className="rotate-90 md:rotate-0"
                aria-hidden="true"
              />
            </button>
          </Bar>
          {viewerFirst ? editorPane : viewerPane}
        </Container>
        {fileLoading && (
          <svg className="workspace-loading-outline" aria-hidden="true">
            <rect pathLength="100" />
          </svg>
        )}
      </div>
      <div className="shrink-0">
        <AppFooter></AppFooter>
      </div>
      <div id="modal-root"></div>
      <ErrorDialog
        isOpen={errorDisplay.state}
        onClose={() => setErrorDisplay({ state: false, message: "" })}
        errorMessage={errorDisplay.message}
      />
      {isOpen && (
        <DialogTemplate
          title={`The Thing Description "${pendingTitle}" was received from the other application.`}
          description={`Do you wish to open the following TD  in the editdor?`}
          onHandleEventRightButton={onHandleEventRightButton}
          rightButton="Confirm"
          onHandleEventLeftButton={onHandleEventLeftButton}
        ></DialogTemplate>
      )}
    </main>
  );
};

export default GlobalStateWrapper;
