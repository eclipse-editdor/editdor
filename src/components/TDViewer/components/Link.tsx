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
import React, { useContext } from "react";
import ediTDorContext from "../../../context/ediTDorContext";
import { Trash2, Info } from "react-feather";
import { changeBetweenTd } from "../../../utils/tdOperations";
import { ReadOnlyViewerContext } from "../viewerMode";
import {
  badge,
  focusRing,
  iconButton,
  row,
  rowAddress,
  toneClasses,
} from "../viewerStyles";

const Link: React.FC<any> = (props) => {
  const context = useContext(ediTDorContext);
  const readOnly = useContext(ReadOnlyViewerContext);
  const deleteLink = (e: any) => {
    let currentLinkedTd = context.linkedTd;
    //update the linkedTd after removing the current linked Td
    if (currentLinkedTd[e.link.href]) {
      delete currentLinkedTd[e.link.href];
      context.updateLinkedTd(currentLinkedTd);
    }
    context.removeLink(e.propName);
    context.updateIsModified(true);
  };
  const infoLink = async (e: any) => {
    let href = e.link.href;
    changeBetweenTd(context, href);
  };
  const href: unknown = props.link.href;

  return (
    <div className={row}>
      <span className={`${badge} ${toneClasses.read}`}>
        {props.link.rel ?? "-"}
      </span>

      {typeof href === "string" && /^https?:\/\//i.test(href) ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={`${rowAddress} decoration-tdv-line hover-fine:decoration-tdv-muted rounded underline underline-offset-4 ${focusRing}`}
        >
          {href}
        </a>
      ) : (
        <code className={rowAddress}>{props.link.href}</code>
      )}

      {!readOnly &&
        context.linkedTd &&
        context.linkedTd[props.link.href] &&
        (Object.keys(context.linkedTd[props.link.href]).length ||
          context.linkedTd[props.link.href]["kind"] === "file") && (
          <button
            type="button"
            aria-label="Open linked Thing Description"
            title="Open linked Thing Description"
            className={iconButton}
            onClick={() => infoLink(props)}
          >
            <Info size={15} />
          </button>
        )}

      {!readOnly && (
        <button
          type="button"
          aria-label="Delete link"
          title="Delete link"
          className={`${iconButton} hover-fine:text-tdv-danger`}
          onClick={() => deleteLink(props)}
        >
          <Trash2 size={15} />
        </button>
      )}
    </div>
  );
};

export default Link;
