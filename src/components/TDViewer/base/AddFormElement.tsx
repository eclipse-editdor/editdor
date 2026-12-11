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
import { Plus } from "react-feather";
import { focusRing, press } from "../viewerStyles";

interface IAddFormElementProps {
  onClick: () => void;
}

const AddFormElement: React.FC<IAddFormElementProps> = ({ onClick }) => {
  return (
    <button
      type="button"
      className={`border-tdv-line text-tdv-muted hover-fine:border-tdv-muted hover-fine:text-tdv-text flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed text-sm ${press} ${focusRing}`}
      onClick={onClick}
    >
      <Plus size={14} aria-hidden="true" />
      Add form
    </button>
  );
};

export default AddFormElement;
