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
import React, { useContext, useRef } from "react";
import { ChevronRight } from "react-feather";
import { ReadOnlyViewerContext } from "../viewerMode";
import ediTDorContext from "../../../context/ediTDorContext";
import {
  buildAttributeListObject,
  separateForms,
} from "../../../utils/tdOperations";
import InfoIconWrapper from "../../base/InfoIconWrapper";
import { getFormsTooltipContent } from "../../../utils/TooltipMapper";
import { formConfigurations } from "../../../services/form";
import Form from "./Form";
import AddFormDialog from "../../Dialogs/AddFormDialog";
import AddFormElement from "../base/AddFormElement";
import AffordanceButtons from "./AffordanceButtons";
import RenderedObject from "./RenderedObject";
import type { IInteractionAffordance } from "../../../types/form";
import { useCopiedAffordanceFocus } from "../../../hooks/useCopiedAffordanceFocus";
import {
  chevron,
  chip,
  focusRing,
  getOpTone,
  summaryReset,
  toneClasses,
} from "../viewerStyles";

type AffordanceKind = "property" | "action" | "event";

export interface IAffordanceProps {
  kind: AffordanceKind;
  name: string;
  affordance: IInteractionAffordance;
  copiedToken?: number;
  query?: string;
  onCopy: () => void;
}

const sections: Record<AffordanceKind, "properties" | "actions" | "events"> = {
  property: "properties",
  action: "actions",
  event: "events",
};

const alreadyRenderedKeys = ["title", "forms", "description"];
const flags = ["readOnly", "writeOnly", "observable", "idempotent", "safe"];

const Highlight: React.FC<{ text: string; query?: string }> = ({
  text,
  query,
}) => {
  const start = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (!query || start < 0) return <>{text}</>;
  const end = start + query.length;

  return (
    <>
      {text.slice(0, start)}
      <mark className="rounded-sm bg-tdv-accent-soft text-inherit">
        {text.slice(start, end)}
      </mark>
      {text.slice(end)}
    </>
  );
};

const Affordance: React.FC<IAffordanceProps> = ({
  kind,
  name,
  affordance,
  copiedToken,
  query,
  onCopy,
}) => {
  const context = useContext(ediTDorContext);
  const readOnly = useContext(ReadOnlyViewerContext);
  const addFormDialog = useRef<{ openModal: () => void; close: () => void }>(
    null
  );
  const { containerRef, isExpanded, isHighlighted, setIsExpanded } =
    useCopiedAffordanceFocus({ copiedToken });
  const section = sections[kind];
  const forms = separateForms(structuredClone(affordance.forms));
  const propertyType =
    kind === "property" && typeof affordance.type === "string"
      ? affordance.type
      : undefined;
  const attributes = buildAttributeListObject(
    {},
    affordance,
    propertyType === undefined
      ? alreadyRenderedKeys
      : [...alreadyRenderedKeys, "type"]
  );
  const hasAttributes = Object.keys(attributes).length > 0;

  const traits = [
    affordance.type,
    affordance.unit,
    ...flags.filter((flag) => affordance[flag] === true),
  ].filter((trait): trait is string => typeof trait === "string");
  const operations = [
    ...new Set(
      forms.flatMap((form) =>
        typeof form.op === "string" && formConfigurations[form.op]
          ? [form.op]
          : []
      )
    ),
  ];

  return (
    <details
      ref={containerRef}
      id={`${kind}-${name}`}
      className={`group/row transition-[background-color,box-shadow] duration-300 ${isHighlighted ? "border-green-400 bg-green-400/10 ring-2 ring-inset ring-green-400/60" : ""}`}
      open={isExpanded}
      onToggle={(e) => setIsExpanded(e.currentTarget.open)}
    >
      <summary
        className={`flex cursor-pointer items-start gap-3 px-4 py-3 hover-fine:bg-tdv-hover ${summaryReset} ${focusRing}`}
      >
        <ChevronRight
          size={16}
          aria-hidden="true"
          className={`mt-0.5 ${chevron} group-open/row:[transform:rotate(90deg)]`}
        />
        <div className="min-w-[60%] flex-1">
          <div className="flex items-baseline gap-2">
            <h3 className="min-w-0 truncate text-sm font-medium text-tdv-text">
              <Highlight text={affordance.title ?? name} query={query} />
            </h3>
            {affordance.title && affordance.title !== name && (
              <code className="truncate font-mono text-xs text-tdv-muted">
                <Highlight text={name} query={query} />
              </code>
            )}
          </div>
          {affordance.description && (
            <p className="truncate pt-0.5 text-[0.8125rem] text-tdv-muted group-open/row:whitespace-normal">
              {affordance.description}
            </p>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-1 group-open/row:hidden">
          {traits.map((trait, index) => (
            <span key={index} className={`font-mono ${chip}`}>
              {trait}
            </span>
          ))}
          {operations.map((op) => (
            <span
              key={op}
              className={`inline-flex h-5 items-center whitespace-nowrap rounded-md px-1.5 text-xs font-medium ${toneClasses[getOpTone(op)]}`}
            >
              {formConfigurations[op].title}
            </span>
          ))}
        </div>
        {isExpanded && (
          <AffordanceButtons
            copyTitle={`Copy ${kind}`}
            deleteTitle={`Delete ${kind}`}
            onCopy={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onCopy();
            }}
            onDelete={(e) => {
              e.preventDefault();
              e.stopPropagation();
              context.removeOneOfAKindReducer(section, name);
            }}
          />
        )}
      </summary>
      <div className="pb-4 pl-11 pr-4">
        {propertyType !== undefined && (
          <dl className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <dt className="text-xs font-medium uppercase text-tdv-muted">
              Type
            </dt>
            <dd className="min-w-0 break-words font-mono text-sm font-semibold text-tdv-text">
              {propertyType}
            </dd>
          </dl>
        )}
        {hasAttributes && (
          <div className="-ml-4">
            <RenderedObject data={attributes} />
          </div>
        )}
        {(!readOnly || forms.length > 0) && (
          <div
            className={`pb-1.5 pt-3 [&>div]:items-center ${propertyType !== undefined ? "mt-3 border-t border-tdv-line" : ""}`}
          >
            <InfoIconWrapper tooltip={getFormsTooltipContent()} id={section}>
              <h4 className="text-xs font-medium uppercase tracking-wider text-tdv-muted">
                Forms
              </h4>
            </InfoIconWrapper>
          </div>
        )}
        {!readOnly && (
          <AddFormDialog
            type={kind}
            interaction={affordance}
            interactionName={name}
            ref={addFormDialog}
          />
        )}
        <div className="flex flex-col gap-1.5">
          {forms.map((form, i) => (
            <Form
              key={`${i}-${form.href}`}
              propName={name}
              form={form}
              interactionType={kind}
            />
          ))}
          {!readOnly && (
            <AddFormElement
              onClick={() => addFormDialog.current?.openModal()}
            />
          )}
        </div>
      </div>
    </details>
  );
};

export default Affordance;
