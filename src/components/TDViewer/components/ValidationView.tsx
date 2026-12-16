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

import { useContext } from "react";
import ediTDorContext from "../../../context/ediTDorContext";
import { Check, RotateCcw, RotateCw, X } from "react-feather";
import { badge, secondaryButton, toneClasses } from "../viewerStyles";

type ValidationState = "pending" | "warning" | "passed" | "failed" | null;

type ValidationViewProps = {
  onUndo: () => void;
  onRedo: () => void;
};

const ValidationStatus: React.FC<{
  label: string;
  state: ValidationState;
}> = ({ label, state }) => (
  <div className="flex items-center gap-2 text-sm text-tdv-text">
    <span
      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${state === "failed" ? "bg-tdv-danger-soft text-tdv-danger" : state === "passed" ? toneClasses.invoke : "bg-tdv-chip text-tdv-muted"}`}
    >
      {state === "passed" && <Check size={10} strokeWidth={3} />}
      {state === "failed" && <X size={10} strokeWidth={3} />}
    </span>
    <h2>{label}</h2>
    {state === "pending" && (
      <span className="text-xs text-tdv-muted">Checking&hellip;</span>
    )}
    {state === null && (
      <span className="text-xs text-tdv-muted">Not checked</span>
    )}
    {state === "warning" && (
      <span className="text-xs text-tdv-muted">Warning</span>
    )}
  </div>
);

const ValidationError: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <div className="mb-1 flex items-start gap-3 rounded-lg bg-tdv-danger-soft p-2 text-sm text-tdv-text">
    <span className={`${badge} bg-tdv-danger-soft text-tdv-danger`}>Error</span>
    <div className="min-w-0 break-words py-0.5">{children}</div>
  </div>
);

const GLOBAL_ERROR_PARSING_JSON =
  "JSON validation failed: Parsed object is not valid JSON.";
const DEFAULT_ERROR_SCHEMA =
  "JSON Schema validation failed: Unknown schema validation error.";

const ValidationView: React.FC<ValidationViewProps> = ({
  onUndo: handleUndo,
  onRedo: handleRedo,
}) => {
  const { validationMessage } = useContext(ediTDorContext);
  const {
    pending,
    report,
    details,
    detailComments,
    validationErrors,
    customMessage,
  } = validationMessage;
  const jsonValidation = pending ? "pending" : (report.json ?? report.jsonld);
  const jsonSchemaValidation = pending ? "pending" : report.schema;
  const additionalValidation = pending ? "pending" : report.additional;
  const reportValidationErrors =
    additionalValidation === "failed"
      ? (Object.keys(details) as (keyof typeof details)[])
          .filter((key) => details[key] === "failed")
          .map((key) => detailComments[key])
          .filter(Boolean)
      : [];

  return (
    <div className="mb-8 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 sm:gap-x-6">
      <div
        className="flex min-w-0 flex-col gap-1.5"
        role="group"
        aria-label="Validation checks"
        aria-busy={Boolean(pending)}
      >
        {!pending && customMessage && (
          <ValidationError>{customMessage}</ValidationError>
        )}
        <ValidationStatus label="JSON Validation" state={jsonValidation} />
        {jsonValidation === "failed" && (
          <ValidationError>
            {validationErrors?.json || GLOBAL_ERROR_PARSING_JSON}
          </ValidationError>
        )}

        <ValidationStatus
          label="JSON Schema Validation"
          state={jsonSchemaValidation}
        />
        {jsonSchemaValidation === "failed" && (
          <ValidationError>
            {validationErrors?.schema || DEFAULT_ERROR_SCHEMA}
          </ValidationError>
        )}

        <ValidationStatus
          label="Additional Checks"
          state={additionalValidation}
        />
        {reportValidationErrors.length > 0 && (
          <ValidationError>{reportValidationErrors.join(", ")}</ValidationError>
        )}
      </div>

      <div className="flex shrink-0 gap-2">
        <button type="button" onClick={handleUndo} className={secondaryButton}>
          <RotateCcw size={14} aria-hidden="true" />
          Undo
        </button>
        <button type="button" onClick={handleRedo} className={secondaryButton}>
          Redo
          <RotateCw size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default ValidationView;
