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
import React from "react";
import { Copy, Trash2 } from "react-feather";
import { ReadOnlyViewerContext } from "../viewerMode";
import { iconButton } from "../viewerStyles";

interface IProps {
  onCopy: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
  copyTitle: string;
  deleteTitle: string;
}

const AffordanceButtons: React.FC<IProps> = ({
  onCopy,
  onDelete,
  copyTitle,
  deleteTitle,
}) => {
  if (React.useContext(ReadOnlyViewerContext)) return null;

  return (
    <div className="-my-1.5 -mr-2 flex shrink-0 gap-0.5">
      <button
        type="button"
        aria-label={copyTitle}
        className={iconButton}
        title={copyTitle}
        onClick={onCopy}
      >
        <Copy size={15} />
      </button>

      <button
        type="button"
        aria-label={deleteTitle}
        className={`${iconButton} hover-fine:text-tdv-danger`}
        title={deleteTitle}
        onClick={onDelete}
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
};

export default AffordanceButtons;
