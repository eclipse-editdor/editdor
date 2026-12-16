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
import React, { useContext } from "react";
import { Trash2 } from "react-feather";
import ediTDorContext from "../../../context/ediTDorContext";
import type { IFormProps } from "../../../types/form";
import { ReadOnlyViewerContext } from "../viewerMode";
import {
  badge,
  iconButton,
  row,
  rowAddress,
  toneClasses,
} from "../viewerStyles";

interface IUndefinedFormProps {
  level: string;
  form: IFormProps;
}

const UndefinedForm: React.FC<IUndefinedFormProps> = ({ level, form }) => {
  const context = useContext(ediTDorContext);
  const readOnly = useContext(ReadOnlyViewerContext);

  return (
    <div className={row}>
      <span className={`${badge} ${toneClasses.neutral}`}>Undefined</span>
      <code className={rowAddress}>{form.href}</code>
      {!readOnly && (
        <button
          type="button"
          aria-label="Delete form"
          title="Delete form"
          className={`${iconButton} hover-fine:text-tdv-danger`}
          onClick={() =>
            context.removeForm(level, form.propName, form, form.actualIndex)
          }
        >
          <Trash2 size={15} />
        </button>
      )}
    </div>
  );
};

export default UndefinedForm;
