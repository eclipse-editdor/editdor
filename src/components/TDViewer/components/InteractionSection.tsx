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

import React, { useContext, useEffect, useState, useMemo, useRef } from "react";
import ediTDorContext from "../../../context/ediTDorContext";
import AddActionDialog from "../../Dialogs/AddActionDialog";
import AddEventDialog from "../../Dialogs/AddEventDialog";
import { AddPropertyDialog } from "../../Dialogs/AddPropertyDialog";
import { tooltipMapper } from "../../../utils/TooltipMapper";
import Action from "./Action";
import Event from "./Event";
import Property from "./Property";
import SearchBar from "./SearchBar";
import SectionHeader from "./SectionHeader";
import EditProperties from "./EditProperties";
import BaseTable from "../base/BaseTable";
import DialogTemplate from "./../../Dialogs/DialogTemplate";
import Editor from "@monaco-editor/react";
import { readPropertyWithServient } from "../../../services/form";
import { extractIndexFromId, formatText } from "../../../utils/strings";
import {
  iconButton,
  panel,
  secondaryButton,
  segmented,
  segmentedItem,
} from "../viewerStyles";
import type {
  FormElementBase,
  ThingDescription,
} from "wot-thing-description-types";
import { getLocalStorage } from "../../../services/localStorage";
import { readAllReadablePropertyForms } from "../../../services/thingsApiService";
import { AlertTriangle, Plus, X } from "react-feather";
import { getErrorSummary } from "../../../utils/arrays";
import { copyAffordance } from "../../../utils/copyAffordance";
import type { IInteractionAffordance } from "../../../types/form";
import { ReadOnlyViewerContext } from "../viewerMode";

const SORT_ASC = "asc";
const SORT_DESC = "desc";

interface IInteractionSectionProps {
  interaction: "Properties" | "Actions" | "Events";
  customBreakpoints?: number;
}

type InteractionKey = "properties" | "actions" | "events";

interface ICopiedAffordanceTarget {
  section: InteractionKey;
  name: string;
  token: number;
}

/**
 * Renders a section for an interaction (Property, Action, Event) with a
 * search bar, a sorting icon and a button to add a new interaction.
 *
 * The parameter interaction can be one of "Properties", "Actions" or "Events".
 * @param {String} interaction
 */
const InteractionSection: React.FC<IInteractionSectionProps> = (props) => {
  const context = useContext(ediTDorContext);
  const readOnly = useContext(ReadOnlyViewerContext);
  const td: ThingDescription = readOnly
    ? context.parsedTD
    : context.isValidJSON
      ? JSON.parse(context.offlineTD)
      : {};
  const northboundConnection = useMemo(() => {
    return {
      message: context.northboundConnection?.message ?? "",
      northboundTd: context.northboundConnection?.northboundTd ?? {},
    };
  }, [context.northboundConnection]);
  /** States */
  const [filter, setFilter] = useState("");
  const [sortOrder, setSortOrder] = useState(SORT_ASC);
  const createPropertyDialog = useRef<{ openModal: () => void } | null>(null);
  const [modeView, setModeView] = useState<"table" | "list">("list");
  const [isDialogOpen, setIsDialogOpen] = useState(false); // State to control dialog visibility
  const [editorContent, setEditorContent] = useState<{
    editorState: string;
    propName: string;
    formsIndex: number;
    state: "viewProperty" | "viewPropertyElementForm" | "sendRequest";
    title: string;
  }>({
    editorState: "",
    propName: "",
    formsIndex: 0,
    state: "viewProperty",
    title: "Edit Property",
  }); // State to manage editor content
  const [editorError, setEditorError] = useState("");

  const [propertyResponseMap, setPropertyResponseMap] = useState<
    Record<string, { value: string; error: string }>
  >({});

  const [isTestingAll, setIsTestingAll] = useState(false);
  const [isPreviewAlertDismissed, setIsPreviewAlertDismissed] = useState(false);
  const previewRevision = useRef(0);
  const [copiedAffordance, setCopiedAffordance] =
    useState<ICopiedAffordanceTarget | null>(null);

  useEffect(() => {
    setPropertyResponseMap({});
    setIsTestingAll(false);
    setIsPreviewAlertDismissed(false);
    return () => {
      previewRevision.current += 1;
    };
  }, [context.offlineTD]);

  const interaction = props.interaction.toLowerCase() as InteractionKey;
  const query = filter.trim().toLowerCase();
  const total = Object.keys((td as any)[interaction] ?? {}).length;

  const isBaseModbus: boolean =
    !!td.base?.includes("modbus://") || !!td.base?.includes("modbus+tcp");

  const hasModbusProperties = (obj: ThingDescription): boolean => {
    if (!obj.properties || Object.keys(obj.properties).length === 0) {
      return false;
    }

    const isHrefModbus = (form: FormElementBase): boolean => {
      if (!form.href) {
        return false;
      } else {
        return (
          form.href.includes("modbus://") || form.href.includes("modbus+tcp://")
        );
      }
    };

    return (
      isBaseModbus ||
      Object.values(obj.properties).some((property) =>
        property.forms?.some((form) => isHrefModbus(form))
      )
    );
  };

  const summary = useMemo(
    () => getErrorSummary(propertyResponseMap),
    [propertyResponseMap]
  );

  /**
   * Returns an Object containing all interactions with keys
   * matching to the filter.
   */
  const applyFilter = (): Record<string, any> => {
    const source: any = (td as any)[interaction];
    if (!source) return {};
    const filtered: Record<string, any> = {};
    const keys = Object.keys(source);
    if (readOnly) {
      keys.sort((first, second) => {
        const order = (source[first].title ?? first).localeCompare(
          source[second].title ?? second
        );
        return sortOrder === SORT_ASC ? order : -order;
      });
    }
    keys
      .filter(
        (k) =>
          k.toLowerCase().includes(query) ||
          String(source[k]?.title ?? "")
            .toLowerCase()
            .includes(query)
      )
      .forEach((k) => {
        filtered[k] = source[k];
      });
    return filtered;
  };

  const sortKeysInObject = (kind: InteractionKey) => {
    if (readOnly) {
      setSortOrder(sortOrder === SORT_ASC ? SORT_DESC : SORT_ASC);
      return;
    }
    const source: any = (td as any)[kind];
    if (!source) return;
    const ordered: Record<string, any> = {};
    const toSort = Object.keys(source).map((x) => ({
      key: x,
      title: source[x].title,
    }));
    if (sortOrder === SORT_ASC) {
      toSort
        .sort((a, b) => {
          const nameA = a.title ? a.title : a.key;
          const nameB = b.title ? b.title : b.key;
          return nameA.localeCompare(nameB);
        })
        .forEach(function (sortedObject) {
          ordered[sortedObject.key] = source[sortedObject.key];
        });
      setSortOrder(SORT_DESC);
    } else {
      toSort
        .sort((a, b) => {
          const nameA = a.title ? a.title : a.key;
          const nameB = b.title ? b.title : b.key;
          return nameA.localeCompare(nameB);
        })
        .reverse()
        .forEach(function (sortedObject) {
          ordered[sortedObject.key] = source[sortedObject.key];
        });
      setSortOrder(SORT_ASC);
    }
    (td as any)[kind] = ordered;
    context.updateOfflineTD(JSON.stringify(td, null, 2));
  };

  const sortedIcon = () => {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path
          d={
            sortOrder === SORT_ASC
              ? "M11 5h10M11 9h7M11 13h4M3 17l3 3 3-3M6 18V4"
              : "M11 5h4M11 9h7M11 13h10M3 17l3 3 3-3M6 18V4"
          }
        />
      </svg>
    );
  };

  const handleOnClickSendRequest = async (item: {
    [key: string]: any;
  }): Promise<{ value: string; error: string }> => {
    const index = extractIndexFromId(item.id);
    const revision = previewRevision.current;

    const tdSource =
      Object.keys(northboundConnection.northboundTd).length > 0 && isBaseModbus
        ? (northboundConnection.northboundTd as ThingDescription)
        : td;

    try {
      const res = await readPropertyWithServient(
        tdSource,
        item.propName,
        { formIndex: index },
        getLocalStorage("valuePath") ?? ""
      );
      const outcome = res.err
        ? { value: "", error: res.err.message }
        : { value: res.result, error: "" };
      if (revision === previewRevision.current) {
        setPropertyResponseMap((prev) => ({ ...prev, [item.id]: outcome }));
        if (outcome.error) setIsPreviewAlertDismissed(false);
      }
      return outcome;
    } catch {
      const outcome = { value: "", error: "Read property failed" };
      if (revision === previewRevision.current) {
        setPropertyResponseMap((prev) => ({ ...prev, [item.id]: outcome }));
        setIsPreviewAlertDismissed(false);
      }
      return outcome;
    }
  };

  const getReadablePropertyRows = (keys: string[]) =>
    keys.flatMap((propName) => {
      const property = td.properties?.[propName];
      return (property?.forms ?? []).flatMap((form, index) => {
        const readable = Array.isArray(form.op)
          ? form.op.includes("readproperty")
          : form.op === "readproperty" ||
            (form.op === undefined && !property?.writeOnly);
        return readable
          ? [
              {
                ...form,
                id: `${propName} - ${index}`,
                propName,
                description: property?.description ?? "",
              },
            ]
          : [];
      });
    });

  const handleTestAllProperties = async (
    readableItems: ReturnType<typeof getReadablePropertyRows>
  ) => {
    if (interaction !== "properties" || modeView !== "table") return;
    const revision = previewRevision.current;
    setIsTestingAll(true);
    try {
      const tdSource =
        Object.keys(northboundConnection.northboundTd).length > 0 &&
        isBaseModbus
          ? (northboundConnection.northboundTd as ThingDescription)
          : td;
      const results = await readAllReadablePropertyForms(
        tdSource,
        readableItems.map((r) => ({ id: r.id, propName: r.propName })),
        getLocalStorage("valuePath") ?? ""
      );
      if (revision !== previewRevision.current) return;
      setPropertyResponseMap((prev) => {
        const next = { ...prev, ...results };
        delete next._error;
        return next;
      });
    } catch (error) {
      if (revision !== previewRevision.current) return;
      setPropertyResponseMap((prev) => ({
        ...prev,
        _error: {
          value: "",
          error:
            error instanceof Error
              ? error.message || "Unknown error"
              : "Unknown error",
        },
      }));
    } finally {
      if (revision === previewRevision.current) {
        setIsTestingAll(false);
        setIsPreviewAlertDismissed(false);
      }
    }
  };

  const handleCellClick = (
    item: { [key: string]: any },
    headerKey: string,
    value: any
  ) => {
    const index = extractIndexFromId(item.id);
    try {
      const target: any = (td as any)[interaction]?.[item.propName];
      if (target?.forms?.[index]) {
        target.forms[index][headerKey] = value;
        context.updateOfflineTD(JSON.stringify(td, null, 2));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleOnRowClick = (
    item: { [key: string]: any },
    state: "viewProperty" | "viewPropertyElementForm"
  ) => {
    const index = extractIndexFromId(item.id);
    let value: any;
    const target: any = (td as any)[interaction]?.[item.propName];
    if (state === "viewPropertyElementForm") {
      value = target?.forms?.[index];
    } else {
      value = { [item.propName]: target };
    }

    setEditorContent({
      editorState: JSON.stringify(value, null, 2),
      propName: item.propName,
      formsIndex: index,
      state: state,
      title:
        state === "viewProperty"
          ? editorContent.title
          : `Edit form number ${index + 1} of property ${item.propName}`,
    });
    setIsDialogOpen(true);
  };

  const handleDialogClose = () => {
    setEditorError("");
    setEditorContent({
      editorState: "",
      propName: "",
      formsIndex: 0,
      state: "viewProperty",
      title: "Edit Property",
    });
    setIsDialogOpen(false);
  };

  const handleDialogSubmit = () => {
    let value;
    try {
      value = JSON.parse(editorContent.editorState);
    } catch (error) {
      setEditorError(
        error instanceof SyntaxError
          ? `Invalid JSON: ${error.message}`
          : "Invalid JSON."
      );
      return;
    }
    const targetContainer: any = (td as any)[interaction];
    if (!targetContainer) return handleDialogClose();
    if (editorContent.state === "viewProperty") {
      targetContainer[editorContent.propName] = value[editorContent.propName];
    } else if (
      targetContainer[editorContent.propName]?.forms?.[editorContent.formsIndex]
    ) {
      targetContainer[editorContent.propName].forms[editorContent.formsIndex] =
        value;
    }

    context.updateOfflineTD(JSON.stringify(td, null, 2));
    handleDialogClose();
  };

  const handleCopyAffordance = (
    section: InteractionKey,
    originalName: string,
    affordance: IInteractionAffordance
  ) => {
    const { updatedTD, newName } = copyAffordance({
      parsedTD: context.parsedTD,
      section,
      originalName,
      affordance,
    });

    context.updateOfflineTD(JSON.stringify(updatedTD, null, 2));
    setCopiedAffordance({
      section,
      name: newName,
      token: Date.now(),
    });
  };

  const buildChildren = () => {
    const filteredInteractions = applyFilter();

    if (interaction === "properties") {
      if (modeView === "list") {
        return Object.keys(filteredInteractions).map((key, index) => (
          <Property
            prop={(filteredInteractions as any)[key]}
            propName={key}
            query={query}
            copiedToken={
              copiedAffordance?.section === "properties" &&
              copiedAffordance.name === key
                ? copiedAffordance.token
                : undefined
            }
            onCopy={() =>
              handleCopyAffordance(
                "properties",
                key,
                (
                  filteredInteractions as Record<string, IInteractionAffordance>
                )[key]
              )
            }
            key={key}
          />
        ));
      }

      const items = getReadablePropertyRows(Object.keys(filteredInteractions));
      const headers = [
        ...new Set([
          "propName",
          "editForm",
          "previewValue",
          ...items.flatMap((item) => Object.keys(item)),
        ]),
      ]
        .filter(
          (key) =>
            !["op", "id", "description"].includes(key) &&
            !(isBaseModbus && key === "href")
        )
        .map((key) => ({ key, text: formatText(key) }));

      return (
        <>
          <BaseTable
            headers={headers}
            items={items}
            itemsPerPage={10}
            orderBy=""
            order="asc"
            onCellClick={handleCellClick}
            onRowClick={handleOnRowClick}
            onSendRequestClick={handleOnClickSendRequest}
            baseUrl={td.base ?? ""}
            requestResults={propertyResponseMap}
            placeholder="No readable property forms"
          />
          <div className="mt-3 flex justify-start">
            <button
              type="button"
              onClick={() => handleTestAllProperties(items)}
              disabled={isTestingAll || items.length === 0}
              aria-busy={isTestingAll}
              className={`${secondaryButton} min-w-36 justify-center`}
            >
              {isTestingAll ? "Testing..." : "Preview All Values"}
            </button>
          </div>
          {!isPreviewAlertDismissed && summary.errorCount > 0 && (
            <div className="mt-4 flex items-start justify-between gap-2 rounded-lg bg-tdv-danger-soft p-3 text-sm text-tdv-text">
              <div role="alert">
                <p className="font-medium text-tdv-danger">
                  Found {summary.errorCount} error
                  {summary.errorCount > 1 ? "s" : ""}
                </p>
                <p className="mt-1">
                  First error in property name{" "}
                  <span className="font-semibold">{summary.firstError.id}</span>:{" "}
                  {summary.firstError.message}
                </p>
              </div>
              <button
                type="button"
                aria-label="Dismiss preview errors"
                title="Dismiss preview errors"
                className={iconButton}
                onClick={() => setIsPreviewAlertDismissed(true)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      );
    }
    if (td.actions && interaction === "actions") {
      return Object.keys(filteredInteractions).map((key) => (
        <Action
          action={(filteredInteractions as any)[key]}
          actionName={key}
          query={query}
          copiedToken={
            copiedAffordance?.section === "actions" &&
            copiedAffordance.name === key
              ? copiedAffordance.token
              : undefined
          }
          onCopy={() =>
            handleCopyAffordance(
              "actions",
              key,
              (filteredInteractions as Record<string, IInteractionAffordance>)[
                key
              ]
            )
          }
          key={key}
        />
      ));
    }
    if (td.events && interaction === "events") {
      return Object.keys(filteredInteractions).map((key) => (
        <Event
          event={(filteredInteractions as any)[key]}
          eventName={key}
          query={query}
          copiedToken={
            copiedAffordance?.section === "events" &&
            copiedAffordance.name === key
              ? copiedAffordance.token
              : undefined
          }
          onCopy={() =>
            handleCopyAffordance(
              "events",
              key,
              (filteredInteractions as Record<string, IInteractionAffordance>)[
                key
              ]
            )
          }
          key={key}
        />
      ));
    }
  };

  const handleOpenCreatePropertyDialog = () => {
    if (createPropertyDialog.current) {
      createPropertyDialog.current.openModal();
    }
  };

  let addInteractionDialog;
  switch (interaction) {
    case "properties":
      addInteractionDialog = <AddPropertyDialog ref={createPropertyDialog} />;
      break;
    case "actions":
      addInteractionDialog = <AddActionDialog ref={createPropertyDialog} />;
      break;
    case "events":
      addInteractionDialog = <AddEventDialog ref={createPropertyDialog} />;
      break;
    default:
  }

  const childrenContent = buildChildren();
  const isTable = interaction === "properties" && modeView === "table";

  if (readOnly && total === 0) {
    return null;
  }

  return (
    <>
      <SectionHeader
        title={props.interaction}
        tooltip={tooltipMapper[interaction]}
        id={interaction}
        count={total}
      >
        {!readOnly && interaction === "properties" && (
          <div className={segmented}>
            <button
              type="button"
              className={segmentedItem}
              aria-pressed={modeView === "list"}
              onClick={() => setModeView("list")}
            >
              List
            </button>
            <button
              type="button"
              className={segmentedItem}
              aria-pressed={modeView === "table"}
              onClick={() => setModeView("table")}
            >
              Table
            </button>
          </div>
        )}
        <SearchBar
          value={filter}
          onChange={setFilter}
          placeholder={`Search ${props.interaction}`}
          ariaLabel={`Search through all ${props.interaction}`}
        />
        <button
          type="button"
          onClick={() => sortKeysInObject(interaction)}
          aria-label={`Sort ${props.interaction}`}
          title={`Sort ${props.interaction}`}
          className={iconButton}
        >
          {sortedIcon()}
        </button>
        {!readOnly && (
          <>
            <button
              type="button"
              onClick={handleOpenCreatePropertyDialog}
              className={secondaryButton}
            >
              <Plus size={14} aria-hidden="true" />
              Add
            </button>
            {addInteractionDialog}
          </>
        )}
      </SectionHeader>

      {!readOnly && interaction === "properties" && hasModbusProperties(td) && (
        <EditProperties
          isBaseModbus={hasModbusProperties(td)}
          customBreakpoints={props.customBreakpoints ?? 0}
        />
      )}

      {childrenContent && (
        <div
          className={`${panel} ${isTable ? "p-4" : "divide-y divide-tdv-line"}`}
        >
          {childrenContent}
          {Array.isArray(childrenContent) && childrenContent.length === 0 && (
            <p className="px-4 py-6 text-center text-sm text-tdv-muted">
              {total === 0
                ? `No ${interaction} yet`
                : `No ${interaction} match “${filter.trim()}”`}
            </p>
          )}
        </div>
      )}

      {/* Dialog Template */}
      {isDialogOpen && (
        <DialogTemplate
          title={editorContent.title}
          description="Modify the content using this editor"
          onHandleEventLeftButton={handleDialogClose}
          onHandleEventRightButton={handleDialogSubmit}
          rightButton="Save"
        >
          {editorError && (
            <p
              role="alert"
              className="mb-2 break-words rounded-md bg-tdv-danger-soft p-2 text-sm text-tdv-danger"
            >
              {editorError}
            </p>
          )}
          <Editor
            height="400px"
            defaultLanguage="json"
            value={editorContent.editorState}
            onChange={(value) => {
              setEditorError("");
              setEditorContent({
                ...editorContent,
                editorState: value || "",
              });
            }}
            options={{
              minimap: { enabled: false },
              fontSize: 14,
            }}
            theme="vs-dark"
          />
        </DialogTemplate>
      )}
    </>
  );
};

export default InteractionSection;
