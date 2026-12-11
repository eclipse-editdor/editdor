/********************************************************************************
 * Copyright (c) 2018 Contributors to the Eclipse Foundation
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
import ediTDorContext from "../../../context/ediTDorContext";
import { ChevronRight } from "react-feather";
import { getDirectedValue } from "../../../utils/tdOperations";
import { chevron, chevronOpen, chip, focusRing } from "../viewerStyles";

const keyClass = "font-mono text-xs text-tdv-muted";
const keyColumn = "w-28 shrink-0 pl-4 sm:w-40";
const valueClass = "min-w-0 text-sm text-tdv-text [overflow-wrap:anywhere]";

const isPrimitive = (value: unknown): boolean =>
  value === null || typeof value !== "object";

interface IRenderedObjectProps {
  data: object;
}

interface IEntryProps {
  name: string;
  value: unknown;
  source: object;
}

const NestedEntry: React.FC<IEntryProps & { value: object }> = ({
  name,
  value,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const size = Object.keys(value).length;

  return (
    <div>
      <dt>
        <button
          type="button"
          className={`hover-fine:text-tdv-text flex items-center gap-1 rounded py-1 ${keyClass} ${focusRing}`}
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
        >
          <ChevronRight
            size={12}
            aria-hidden="true"
            className={`${chevron} ${isOpen ? chevronOpen : ""}`}
          />
          {name}
          <span className="text-tdv-icon">
            {Array.isArray(value) ? `[${size}]` : `{${size}}`}
          </span>
        </button>
      </dt>
      {isOpen && (
        <dd className="border-tdv-line ml-[5px] border-l pl-3">
          <RenderedObject data={value} />
        </dd>
      )}
    </div>
  );
};

const Entry: React.FC<IEntryProps> = ({ name, value, source }) => {
  const context = useContext(ediTDorContext);

  if (typeof value === "object" && value !== null) {
    const items = Object.values(value);
    if (items.length > 0 && !(Array.isArray(value) && items.every(isPrimitive)))
      return <NestedEntry name={name} value={value} source={source} />;

    return (
      <div className="flex items-baseline gap-4 py-1">
        <dt className={`${keyColumn} ${keyClass}`}>{name}</dt>
        <dd className={`flex flex-wrap gap-1 ${valueClass}`}>
          {items.length === 0 && (
            <span className={keyClass}>
              {Array.isArray(value) ? "[]" : "{}"}
            </span>
          )}
          {items.map((item, index) => (
            <span key={index} className={`font-mono ${chip}`}>
              {String(item)}
            </span>
          ))}
        </dd>
      </div>
    );
  }

  const atContext =
    context.linkedTd?.[Object.keys(context.linkedTd)[0]]?.["@context"] ??
    context.parsedTD["@context"];

  return (
    <div className="flex items-baseline gap-4 py-1">
      <dt className={`${keyColumn} ${keyClass}`}>{name}</dt>
      <dd className={valueClass}>
        {typeof value === "string" ? (
          getDirectedValue(source, name, atContext)
        ) : (
          <span className="font-mono text-[0.8125rem]">{String(value)}</span>
        )}
      </dd>
    </div>
  );
};

const RenderedObject: React.FC<IRenderedObjectProps> = ({ data }) => {
  return (
    <dl>
      {Object.entries(data).map(([name, value]) => (
        <Entry key={name} name={name} value={value} source={data} />
      ))}
    </dl>
  );
};

export default RenderedObject;
