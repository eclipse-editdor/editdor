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
import React, {
  useCallback,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";
import {
  Download,
  File,
  FilePlus,
  FileText,
  Settings,
  Share,
  Link,
  Send,
} from "react-feather";
import editdorLogo from "../../assets/editdor.png";
import ediTDorContext from "../../context/ediTDorContext";
import * as fileTdService from "../../services/fileTdService";
import { isThingModel } from "../../utils/tdOperations";
import ConvertTmDialog from "../Dialogs/ConvertTmDialog";
import CreateTdDialog from "../Dialogs/CreateTdDialog";
import SettingsDialog from "../Dialogs/SettingsDialog";
import ShareDialog from "../Dialogs/ShareDialog";
import ContributeToCatalog from "../Dialogs/ContributeToCatalogDialog";
import ErrorDialog from "../Dialogs/ErrorDialog";
import Button from "../base/Button";
import SendTDDialog from "../Dialogs/SendTDDialog";
import { getLocalStorage } from "../../services/localStorage";
import type { ThingDescription } from "wot-thing-description-types";

const EMPTY_TM_MESSAGE =
  "To contribute a Thing Model, please first load a Thing Model to be validated.";
const INVALID_TYPE_MESSAGE =
  'To contribute a Thing Model, the TM must have the following pair key/value:  "@type": "tm:ThingModel"  ';
const VALIDATION_FAILED_MESSAGE =
  "The Thing Model did not pass the JSON schema validation Please make sure the Thing Model is valid according to the JSON schema before contributing it to the catalog.";

interface AppHeaderProps {
  jsonIndentation: 2 | 4;
  onJsonIndentationChange: (value: 2 | 4) => void;
  onFileLoadingChange: (loading: boolean) => void;
  getEditorText?: () => string | undefined;
  isEditorEmpty?: boolean;
}

const AppHeader: React.FC<AppHeaderProps> = ({
  jsonIndentation,
  onJsonIndentationChange,
  onFileLoadingChange,
  getEditorText,
  isEditorEmpty,
}) => {
  const context = useContext(ediTDorContext);
  const td: ThingDescription = context.parsedTD;
  const offlineTD = context.offlineTD;
  const documentActionsDisabled = isEditorEmpty ?? !offlineTD?.trim();
  /** States*/
  const fileOperationPending = useRef(false);
  const [errorDisplay, setErrorDisplay] = useState<{
    state: boolean;
    message: string;
  }>({
    state: false,
    message: "",
  });
  /** Refs */
  const convertTmDialog = useRef<{
    openModal: () => void;
    close: () => void;
  }>(null);
  const shareDialog = useRef<{ openModal: () => void }>(null);
  const createTdDialog = useRef<{ openModal: () => void }>(null);
  const settingsDialog = useRef<{
    openModal: () => void;
    close: () => void;
  }>(null);
  const contributeToCatalog = useRef<{
    openModal: () => void;
    close: () => void;
  }>(null);
  const sendTdDialog = useRef<{
    openModal: () => void;
    close: () => void;
  }>(null);

  /** Callbacks */
  const openFile = useCallback(async () => {
    if (fileOperationPending.current) {
      return;
    }

    fileOperationPending.current = true;
    try {
      const { files, failedNames } = await fileTdService.readFromFiles(() =>
        onFileLoadingChange(true)
      );
      context.openDocuments(files);
      if (failedNames.length) {
        setErrorDisplay({
          state: true,
          message: `Could not read: ${failedNames.join(", ")}`,
        });
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;

      const msg = "Opening files failed.";
      console.error(msg, error);
      setErrorDisplay({
        state: true,
        message: msg,
      });
    } finally {
      fileOperationPending.current = false;
      onFileLoadingChange(false);
    }
  }, [context, onFileLoadingChange]);

  const createNewFile = useCallback(async () => {
    if (documentActionsDisabled || fileOperationPending.current) return;

    fileOperationPending.current = true;
    try {
      const fileHandle = await fileTdService.saveToFile(
        context.name,
        undefined,
        getEditorText?.() ?? context.offlineTD,
        () => onFileLoadingChange(true)
      );
      if (fileHandle === undefined) return;
      context.setFileHandle(fileHandle ?? context.fileHandle);
      context.updateIsModified(false);
    } catch (error) {
      console.debug(error);
      setErrorDisplay({
        state: true,
        message:
          "Didn't save TD. The action was either canceled or ran into an error.",
      });
    } finally {
      fileOperationPending.current = false;
      onFileLoadingChange(false);
    }
  }, [context, documentActionsDisabled, getEditorText, onFileLoadingChange]);

  useEffect(() => {
    const shortcutHandler = (e: KeyboardEvent) => {
      if (
        (window.navigator.platform.match("Mac") ? e.metaKey : e.ctrlKey) &&
        e.key === "s"
      ) {
        e.preventDefault();
        e.stopPropagation();
        createNewFile();
      }
      if (
        (window.navigator.platform.match("Mac") ? e.metaKey : e.ctrlKey) &&
        e.key === "o"
      ) {
        e.preventDefault();
        e.stopPropagation();
        openFile();
      }
      if (
        (window.navigator.platform.match("Mac") ? e.metaKey : e.ctrlKey) &&
        e.key === "n"
      ) {
        e.preventDefault();
        e.stopPropagation();
        handleOpenCreateTdDialog();
      }
    };

    // Adding Eventlistener for shortcuts
    document.addEventListener("keydown", shortcutHandler, false);
    return () => {
      //Remove Eventlistener for shortcuts before unmounting component
      document.removeEventListener("keydown", shortcutHandler, false);
    };
  }, [openFile, createNewFile]);

  useEffect(() => {
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!context.hasOpenContent && !(getEditorText?.() ?? offlineTD)?.trim())
        return;

      event.preventDefault();
      event.returnValue = true;
    };

    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [context.hasOpenContent, getEditorText, offlineTD]);

  const handleOpenConvertTmDialog = () => {
    convertTmDialog.current?.openModal();
  };

  const handleOpenShareDialog = () => {
    shareDialog.current?.openModal();
  };

  const handleOpenCreateTdDialog = () => {
    createTdDialog.current?.openModal();
  };

  const handleOpenSettingsDialog = () => {
    settingsDialog.current?.openModal();
  };

  const handleOpenContributeToCatalog = (): void => {
    if (!context.offlineTD) {
      setErrorDisplay({
        state: true,
        message: EMPTY_TM_MESSAGE,
      });
    } else if (!context.parsedTD["@type"]) {
      setErrorDisplay({
        state: true,
        message: INVALID_TYPE_MESSAGE,
      });
    } else if (context.validationMessage?.report.schema === "failed") {
      setErrorDisplay({
        state: true,
        message: VALIDATION_FAILED_MESSAGE,
      });
    } else {
      contributeToCatalog.current?.openModal();
    }
  };

  const handleSendTD = async () => {
    if (!context.offlineTD || Object.keys(context.offlineTD).length === 0) {
      setErrorDisplay({
        state: true,
        message:
          "No Thing Description available to send. Please load a valid TD.",
      });
    } else if (context.validationMessage?.report.schema === "failed") {
      setErrorDisplay({
        state: true,
        message: VALIDATION_FAILED_MESSAGE,
      });
    } else if (!getLocalStorage("southbound")) {
      setErrorDisplay({
        state: true,
        message:
          "No Southbound URL available. Please configure the Southbound URL on settings",
      });
    } else if (!td.id) {
      setErrorDisplay({
        state: true,
        message:
          "No identifier available on Thing description. Please add an identifier to the TD.",
      });
    } else {
      sendTdDialog.current?.openModal();
    }
  };

  // Condition necessary to improve the typescript checks as id is optional
  // in the current version of wot-thing-description-types
  const currentTdId = td.id ?? "";

  return (
    <>
      <header className="flex h-16 shrink-0 items-center justify-between gap-2 bg-blue-500 px-2 shadow-md md:px-6">
        <div className="flex shrink-0 items-center">
          <button
            className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            onClick={() =>
              window.open(
                "https://eclipse-editdor.github.io/editdor/",
                "_blank"
              )
            }
          >
            <img className="w-24 md:w-36" src={editdorLogo} alt="LOGO" />
          </button>
        </div>

        <div className="flex h-full min-w-0 items-center gap-1 overflow-x-auto whitespace-nowrap [scrollbar-width:thin] [&>*]:shrink-0">
          <Button onClick={openFile}>
            <File />
            <div className="text-xs">Open</div>
          </Button>

          <Button onClick={handleSendTD} disabled={documentActionsDisabled}>
            <Send />
            <div className="text-xs">Send TD</div>
          </Button>

          <Button
            onClick={handleOpenContributeToCatalog}
            disabled={documentActionsDisabled}
          >
            <Share />
            <div className="text-xs">Contribute</div>
          </Button>

          <Button
            onClick={handleOpenShareDialog}
            disabled={documentActionsDisabled}
          >
            <Link />
            <div className="text-xs">Share</div>
          </Button>

          <div className="mx-2 h-8 w-px bg-white/30" aria-hidden="true" />

          <Button onClick={handleOpenCreateTdDialog}>
            <FilePlus />
            <div className="text-xs">Create</div>
          </Button>

          {isThingModel(context.parsedTD) && (
            <Button
              onClick={handleOpenConvertTmDialog}
              disabled={documentActionsDisabled}
            >
              <FileText />
              <div className="text-xs">To TD</div>
            </Button>
          )}

          <Button onClick={createNewFile} disabled={documentActionsDisabled}>
            <Download />
            <div className="text-xs">Download</div>
          </Button>

          <div className="mx-2 h-8 w-px bg-white/30" aria-hidden="true" />

          <Button onClick={handleOpenSettingsDialog}>
            <Settings />
            <div className="text-xs">Settings</div>
          </Button>
        </div>
      </header>
      <SendTDDialog ref={sendTdDialog} currentTdId={currentTdId} />
      <ConvertTmDialog ref={convertTmDialog} />
      <ShareDialog ref={shareDialog} />
      <CreateTdDialog ref={createTdDialog} />
      <SettingsDialog
        ref={settingsDialog}
        jsonIndentation={jsonIndentation}
        onJsonIndentationChange={onJsonIndentationChange}
      />
      <ContributeToCatalog ref={contributeToCatalog} />
      <ErrorDialog
        isOpen={errorDisplay.state}
        onClose={() => setErrorDisplay({ state: false, message: "" })}
        errorMessage={errorDisplay.message}
      />

      <input
        className="h-0"
        type="file"
        id="fileInput"
        accept=".json,.jsonld"
        multiple
        style={{ display: "none" }}
      />
      <a className="h-0" id="aDownload" href="/" style={{ display: "none" }} />
    </>
  );
};

export default AppHeader;
