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
import React, { useContext, useState } from "react";
import { ChevronUp, Play, Trash2 } from "react-feather";
import ediTDorContext from "../../../context/ediTDorContext";
import { formConfigurations } from "../../../services/form";
import type { ServientCallback, IFormProps, OpKeys } from "../../../types/form";
import { getLocalStorage } from "../../../services/localStorage";
import { ReadOnlyViewerContext } from "../viewerMode";
import {
  badge,
  focusRing,
  getOpTone,
  iconButton,
  press,
  rowAddress,
  toneClasses,
} from "../viewerStyles";

interface IFormDetailsProps {
  operationType: OpKeys;
  form: IFormProps;
  interactionFunction: ServientCallback | null;
  usesNorthboundConnection: boolean;
}

const FormDetails: React.FC<IFormDetailsProps> = ({
  operationType,
  form,
  interactionFunction,
  usesNorthboundConnection,
}) => {
  const context = useContext(ediTDorContext);
  const readOnly = useContext(ReadOnlyViewerContext);
  const [writeContent, setWriteContent] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [val, setVal] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const fc = formConfigurations[operationType];
  const canInteract = !readOnly && interactionFunction;
  const showWriteInput = !readOnly && form.op === "writeproperty";

  if (!fc) {
    return <></>;
  }

  const badgeClasses = `${badge} ${toneClasses[getOpTone(operationType)]}`;
  const responseClasses =
    "overflow-auto border-t border-tdv-line px-3 py-2 font-mono text-xs";

  const handleCallInteractionFunction = async () => {
    if (!interactionFunction) {
      return;
    }

    setIsLoading(true);

    try {
      let res;
      const servientCallback = interactionFunction as ServientCallback;
      const valuePath = getLocalStorage("valuePath");

      if (usesNorthboundConnection) {
        res = await servientCallback(
          context.northboundConnection.northboundTd,
          form.propName,
          writeContent,
          valuePath
        );
      } else {
        res = await servientCallback(
          context.parsedTD,
          form.propName,
          writeContent,
          ""
        );
      }

      if (res.err !== null) {
        setErr(res.err.message);
        setVal(null);
      } else {
        setErr(null);
        setVal(res.result);
      }
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Unknown error occurred");
      setVal(null);
    } finally {
      setIsLoading(false);
      setWriteContent("");
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleCallInteractionFunction();
  };

  return (
    <div className="border-tdv-line bg-tdv-panel overflow-hidden rounded-lg border">
      <div className="flex min-h-10 items-center gap-3 py-1.5 pl-2 pr-1.5">
        {canInteract ? (
          <button
            type="button"
            title="Send request"
            className={`${badgeClasses} hover-fine:[filter:brightness(1.25)] ${press} ${focusRing}`}
            onClick={handleCallInteractionFunction}
          >
            <Play size={9} fill="currentColor" aria-hidden="true" />
            {fc.title}
          </button>
        ) : (
          <span className={badgeClasses}>{fc.title}</span>
        )}

        <code className={rowAddress}>{form.href}</code>

        {form.contentType && (
          <span className="text-tdv-muted max-w-[40%] shrink-0 truncate text-xs">
            {form.contentType}
          </span>
        )}

        {(err !== null || val !== null) && (
          <button
            type="button"
            aria-label="Hide response"
            title="Hide response"
            className={iconButton}
            onClick={() => {
              setErr(null);
              setVal(null);
            }}
          >
            <ChevronUp size={15} />
          </button>
        )}
        {!readOnly && (
          <button
            type="button"
            aria-label="Delete form"
            title="Delete form"
            className={`${iconButton} hover-fine:text-tdv-danger`}
            onClick={() =>
              context.removeForm(
                fc.level,
                form.propName,
                form,
                form.actualIndex
              )
            }
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>

      {showWriteInput && (
        <form onSubmit={handleFormSubmit} className="border-tdv-line border-t">
          <input
            type="text"
            placeholder="Input a value and hit write..."
            value={writeContent}
            onChange={(e) => setWriteContent(e.target.value)}
            className="text-tdv-text placeholder:text-tdv-input-placeholder w-full bg-transparent px-3 py-2 font-mono text-sm focus:outline-none"
          />
        </form>
      )}

      {/* error or value that the interaction function returned */}
      {isLoading !== false && (
        <pre className={`${responseClasses} text-tdv-muted`}>
          Waiting for a response...
        </pre>
      )}
      {err !== null && (
        <pre className={`${responseClasses} text-tdv-danger`}>Error: {err}</pre>
      )}
      {val !== null && (
        <pre className={`${responseClasses} text-tdv-text`}>{val}</pre>
      )}
    </div>
  );
};
export default FormDetails;
