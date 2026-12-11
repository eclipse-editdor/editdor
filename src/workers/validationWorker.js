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
import { tdValidator, tmValidator } from "../external/TdPlayground";
import { isThingModel } from "../utils/tdOperations";

self.onmessage = async (message) => {
  console.debug("validation worker received message...");
  const { id, text: tdStr } = message.data;

  try {
    let td;
    try {
      td = JSON.parse(tdStr);
    } catch {
      // The TD validator returns the JSON error in its report.
    }

    let result = undefined;
    if (td && isThingModel(td)) {
      result = await tmValidator(tdStr, console.debug, {});
    } else {
      result = await tdValidator(tdStr, console.debug, {});
    }
    postMessage({ id, result });
  } catch (e) {
    console.debug(e);
    postMessage({ id });
  }

  console.debug("validation worker sent response...");
};
