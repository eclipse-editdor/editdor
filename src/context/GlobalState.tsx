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
import React, { ReactNode, useReducer } from "react";

import EdiTDorContext, { defaultContext } from "./ediTDorContext";
import { editdorReducer } from "./editorReducers";

export const UPDATE_OFFLINE_TD = "UPDATE_OFFLINE_TD";
export const UPDATE_IS_MODIFIED = "UPDATE_IS_MODIFIED";
export const SET_FILE_HANDLE = "SET_FILE_HANDLE";
export const REMOVE_FORM_FROM_TD = "REMOVE_FORM_FROM_TD";
export const REMOVE_LINK_FROM_TD = "REMOVE_LINK_FROM_TD";
export const ADD_FORM_TO_TD = "ADD_FORM_TO_TD";
export const REMOVE_ONE_OF_A_KIND_FROM_TD = "REMOVE_ONE_OF_A_KIND_FROM_TD";
export const ADD_LINKED_TD = "ADD_LINKED_TD";
export const UPDATE_LINKED_TD = "UPDATE_LINKED_TD";
export const UPDATE_VALIDATION_MESSAGE = "UPDATE_VALIDATION_MESSAGE";
export const UPDATE_NORTHBOUND_CONNECTION = "UPDATE_NORTHBOUND_CONNECTION";
export const UPDATE_CONTRIBUTE_CATALOG = "UPDATE_CONTRIBUTE_CATALOG";
export const UPDATE_BACKGROUND_TM = "UPDATE_BACKGROUND_TM";

interface IGlobalStateProps {
  children: ReactNode;
}

const initialDocument: EditorState = {
  offlineTD: "",
  isModified: false,
  isValidJSON: false,
  parsedTD: {},
  name: "",
  validationMessage: {
    report: {
      json: null,
      schema: null,
      defaults: null,
      jsonld: null,
      additional: null,
    },
    details: {
      enumConst: null,
      propItems: null,
      security: null,
      propUniqueness: null,
      multiLangConsistency: null,
      linksRelTypeCount: null,
      readWriteOnly: null,
      uriVariableSecurity: null,
    },
    detailComments: {
      enumConst: null,
      propItems: null,
      security: null,
      propUniqueness: null,
      multiLangConsistency: null,
      linksRelTypeCount: null,
      readWriteOnly: null,
      uriVariableSecurity: null,
    },
    validationErrors: {
      json: "",
      schema: "",
    },
    customMessage: "",
  },
  fileHandle: null,
  linkedTd: undefined,
  northboundConnection: {
    message: "",
    northboundTd: {},
  },
  contributeCatalog: {
    model: "",
    author: "",
    manufacturer: "",
    license: "",
    copyrightYear: "",
    holder: "",
    tmCatalogEndpoint: "",
    nameRepository: "",
    dynamicValues: {},
  },
};

interface WorkspaceDocument {
  id: number;
  label?: string;
  state: EditorState;
}

interface WorkspaceState {
  documents: WorkspaceDocument[];
  activeId: number;
  nextId: number;
}

type WorkspaceAction =
  | { type: "open"; files: OpenDocument[] }
  | { type: "select" | "close"; id: number }
  | { type: "edit"; id: number; action: Action };

const initialWorkspace: WorkspaceState = {
  documents: [{ id: 0, state: initialDocument }],
  activeId: 0,
  nextId: 1,
};

const pendingValidation = (text: string): IValidationMessage =>
  text.trim()
    ? { ...defaultContext.validationMessage, pending: true }
    : defaultContext.validationMessage;

const workspaceReducer = (
  state: WorkspaceState,
  action: WorkspaceAction
): WorkspaceState => {
  switch (action.type) {
    case "open": {
      if (!action.files.length) return state;
      const opened = action.files.map((file, index) => {
        const document = editdorReducer(initialDocument, {
          type: UPDATE_OFFLINE_TD,
          offlineTD: file.td,
        });
        return {
          id: state.nextId + index,
          label: file.fileName,
          state: {
            ...document,
            isModified: false,
            name: file.fileName,
            fileHandle: file.fileHandle ?? file.fileName,
            linkedTd: undefined,
            validationMessage: pendingValidation(file.td),
          },
        };
      });
      return {
        documents: [
          ...state.documents.filter(
            ({ label, state }) => label || state.offlineTD || state.isModified
          ),
          ...opened,
        ],
        activeId: state.nextId,
        nextId: state.nextId + opened.length,
      };
    }
    case "select":
      return state.documents.some(({ id }) => id === action.id)
        ? { ...state, activeId: action.id }
        : state;
    case "close": {
      const index = state.documents.findIndex(({ id }) => id === action.id);
      if (index === -1) return state;
      const documents = state.documents.filter(({ id }) => id !== action.id);
      if (!documents.length) {
        return {
          documents: [{ id: state.nextId, state: initialDocument }],
          activeId: state.nextId,
          nextId: state.nextId + 1,
        };
      }
      return {
        ...state,
        documents,
        activeId:
          state.activeId === action.id
            ? documents[Math.min(index, documents.length - 1)].id
            : state.activeId,
      };
    }
    case "edit": {
      const document = state.documents.find(({ id }) => id === action.id);
      if (!document) return state;
      const updated = editdorReducer(document.state, action.action);
      const nextDocument =
        updated.offlineTD !== document.state.offlineTD
          ? {
              ...updated,
              isModified: true,
              validationMessage: pendingValidation(updated.offlineTD),
            }
          : updated;
      return updated === document.state
        ? state
        : {
            ...state,
            documents: state.documents.map((entry) =>
              entry === document ? { ...entry, state: nextDocument } : entry
            ),
          };
    }
  }
};

const GlobalState: React.FC<IGlobalStateProps> = ({ children }) => {
  const [workspace, dispatchWorkspace] = useReducer(
    workspaceReducer,
    initialWorkspace
  );
  const { activeId, documents } = workspace;
  const editdorState = documents.find(({ id }) => id === activeId)!.state;
  const dispatch = (action: Action) =>
    dispatchWorkspace({ type: "edit", id: activeId, action });

  const updateOfflineTD = (offlineTD: string) => {
    dispatch({ type: UPDATE_OFFLINE_TD, offlineTD: offlineTD });
  };

  const updateIsModified = (isModified: boolean) => {
    dispatch({ type: UPDATE_IS_MODIFIED, isModified: isModified });
  };

  const setFileHandle = (fileHandle: EditorState["fileHandle"]) => {
    dispatch({ type: SET_FILE_HANDLE, fileHandle: fileHandle });
  };

  const removeLink = (link: any) => {
    dispatch({ type: REMOVE_LINK_FROM_TD, link: link });
  };

  const addForm = (
    level: "thing" | "properties" | "actions" | "events" | string,
    interactionName: string,
    form: Record<string, any>
  ) => {
    dispatch({
      type: ADD_FORM_TO_TD,
      level: level,
      interactionName: interactionName,
      form: form,
    });
  };

  const removeForm = (
    level: "thing" | "properties" | "actions" | "events" | string,
    interactionName: string,
    toBeDeletedForm: { href: string; op: string },
    index: number
  ) => {
    dispatch({
      type: REMOVE_FORM_FROM_TD,
      level: level,
      interactionName: interactionName,
      toBeDeletedForm: toBeDeletedForm,
      index: index,
    });
  };

  const removeOneOfAKindReducer = (
    kind: "thing" | "properties" | "actions" | "events" | string,
    oneOfAKindName: string
  ) => {
    dispatch({ type: REMOVE_ONE_OF_A_KIND_FROM_TD, kind, oneOfAKindName });
  };

  const addLinkedTd = (linkedTd: Record<string, any>) => {
    dispatch({ type: ADD_LINKED_TD, linkedTd: linkedTd });
  };

  const updateLinkedTd = (linkedTd: Record<string, any>) => {
    dispatch({ type: UPDATE_LINKED_TD, linkedTd: linkedTd });
  };

  const updateValidationMessage = (validationMessage: IValidationMessage) => {
    dispatch({
      type: UPDATE_VALIDATION_MESSAGE,
      validationMessage: validationMessage,
    });
  };

  const updateNorthboundConnection = (
    northboundConnection: INorthboundConnection
  ) => {
    dispatch({
      type: UPDATE_NORTHBOUND_CONNECTION,
      northboundConnection,
    });
  };

  const updateContributeCatalog = (contributeCatalog: IContributeCatalog) => {
    dispatch({
      type: UPDATE_CONTRIBUTE_CATALOG,
      contributeCatalog: contributeCatalog,
    });
  };

  return (
    <EdiTDorContext.Provider
      value={{
        activeDocumentId: activeId,
        documentTabs: documents.map(({ id, label, state }) => ({
          id,
          label:
            label ??
            (state.name ||
              (typeof state.parsedTD?.title === "string" &&
                state.parsedTD.title) ||
              "Untitled"),
          isModified: state.isModified,
        })),
        hasOpenContent: documents.some(
          ({ state }) => state.isModified || Boolean(state.offlineTD.trim())
        ),
        openDocuments: (files) => dispatchWorkspace({ type: "open", files }),
        selectDocument: (id) => dispatchWorkspace({ type: "select", id }),
        closeDocument: (id) => dispatchWorkspace({ type: "close", id }),
        offlineTD: editdorState.offlineTD,
        isModified: editdorState.isModified,
        isValidJSON: editdorState.isValidJSON,
        parsedTD: editdorState.parsedTD,
        name: editdorState.name,
        fileHandle: editdorState.fileHandle,
        linkedTd: editdorState.linkedTd,
        validationMessage: editdorState.validationMessage,
        northboundConnection: editdorState.northboundConnection,
        contributeCatalog: editdorState.contributeCatalog,
        updateOfflineTD,
        updateIsModified,
        setFileHandle,
        removeLink,
        addForm,
        removeForm,
        removeOneOfAKindReducer,
        addLinkedTd,
        updateLinkedTd,
        updateValidationMessage,
        updateNorthboundConnection,
        updateContributeCatalog,
      }}
    >
      {children}
    </EdiTDorContext.Provider>
  );
};

export default GlobalState;
