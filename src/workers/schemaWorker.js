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
import {
  extractSchemaUrisFromContext,
  extractSchemaUriFromBase,
  fetchSchemas,
  updateSchemaCache,
} from "./workerFunctions";

import { isThingModel } from "../utils/tdOperations";

const tdSchema =
  "https://raw.githubusercontent.com/w3c/wot-resources/refs/heads/main/td/v1.1/validation/td-json-schema-validation.json";
const tmSchema =
  "https://raw.githubusercontent.com/w3c/wot-resources/refs/heads/main/td/v1.1/validation/tm-json-schema-validation.json";

self.onmessage = async (message) => {
  const { id, text } = message.data;
  if (typeof text !== "string") return;

  let td = {};
  try {
    td = JSON.parse(text);
  } catch (e) {
    console.debug(`ran into error while parsing TD: ${e}`);
    return;
  }

  if (!td || typeof td !== "object" || Array.isArray(td)) {
    return;
  }

  let basicSchema = !isThingModel(td) ? tdSchema : tmSchema;
  let contextSchemaUris = extractSchemaUrisFromContext(td["@context"]);
  let baseSchemaUris = extractSchemaUriFromBase(td);

  let newSchemas = [basicSchema, ...contextSchemaUris, ...baseSchemaUris];
  if (isThingModel) {
    newSchemas = newSchemas.filter(
      (schema) => schema !== "https://www.w3.org/2019/wot/td/v1"
    );
  }

  let schemaMap = await fetchSchemas(newSchemas);
  updateSchemaCache(schemaMap);

  postMessage({ id, result: schemaMap });
  console.debug("schema worker sent response...");
};
