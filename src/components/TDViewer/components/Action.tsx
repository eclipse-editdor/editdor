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
import React from "react";
import Affordance from "./Affordance";
import type { IInteractionAffordance } from "../../../types/form";

interface IAction {
  action: IInteractionAffordance;
  actionName: string;
  copiedToken?: number;
  query?: string;
  onCopy: () => void;
}

const Action: React.FC<IAction> = ({ action, actionName, ...rest }) => {
  return (
    <Affordance kind="action" name={actionName} affordance={action} {...rest} />
  );
};

export default Action;
