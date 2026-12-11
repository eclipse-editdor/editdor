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

import React, { useContext, useCallback } from "react";
import ediTDorContext from "../../context/ediTDorContext";
import {
  buildAttributeListObject,
  getDirectedValue,
  separateForms,
} from "../../utils/tdOperations";
import AddFormDialog from "../Dialogs/AddFormDialog";
import { getFormsTooltipContent } from "../../utils/TooltipMapper";
import Form from "./components/Form";
import InteractionSection from "./components/InteractionSection";
import RenderedObject from "./components/RenderedObject";
import SectionHeader from "./components/SectionHeader";
import ValidationView from "./components/ValidationView";
import LinkSection from "./components/LinkSection";
import { useDropzone } from "react-dropzone";
import { Plus, UploadCloud } from "react-feather";
import { ReadOnlyViewerContext } from "./viewerMode";
import { panel, secondaryButton } from "./viewerStyles";
import { readLocalFiles } from "../../services/fileTdService";
import type { FileRejection } from "react-dropzone";

import type { ThingDescription } from "wot-thing-description-types";
interface ITDViewerProps {
  onUndo?: () => void;
  onRedo?: () => void;
  customBreakpoints: number;
  onFileError?: (message: string) => void;
}

interface IAddFormDialogRef {
  openModal: () => void;
}

const TDViewer: React.FC<ITDViewerProps> = ({
  onUndo,
  onRedo,
  customBreakpoints,
  onFileError,
}) => {
  const context = useContext(ediTDorContext);
  const readOnly = useContext(ReadOnlyViewerContext);
  const td: ThingDescription = context.parsedTD;
  const alreadyRenderedKeys = [
    "id",
    "properties",
    "actions",
    "events",
    "forms",
    "description",
    "title",
    "links",
  ];

  const addFormDialog = React.useRef<IAddFormDialogRef>();
  const handleOpenAddFormDialog = () => {
    addFormDialog.current?.openModal();
  };

  const onDrop = useCallback(
    async (acceptedFiles: File[], rejections: FileRejection[]) => {
      const { files, failedNames } = await readLocalFiles(acceptedFiles);
      context.openDocuments(files);
      const errors = [
        ...failedNames.map((name: string) => `${name}: could not read file`),
        ...rejections.map(
          ({ file, errors }) =>
            `${file.name}: ${errors.map(({ message }) => message).join(", ")}`
        ),
      ];
      if (errors.length) onFileError?.(errors.join("; "));
    },
    [context, onFileError]
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: {
      "application/json": [".json"],
      "application/ld+json": [".jsonld"],
    },
    disabled: readOnly,
    noClick: true,
    noKeyboard: true,
    multiple: true,
    maxSize: 10 * 1024 * 1024, // 10MB
  });

  if (!readOnly && !context.offlineTD) {
    return (
      <div
        {...getRootProps()}
        className="flex h-full w-full items-center justify-center bg-tdv-canvas p-6 text-center antialiased"
      >
        <input {...getInputProps({ "aria-hidden": true })} />
        <button
          type="button"
          onClick={open}
          className={`flex w-full max-w-md flex-col items-center rounded-2xl border border-dashed px-8 py-12 hover:border-tdv-accent hover:bg-tdv-accent-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-tdv-accent ${isDragActive ? "border-tdv-accent bg-tdv-accent-soft" : "border-tdv-line"}`}
        >
          <UploadCloud
            size={28}
            strokeWidth={1.5}
            aria-hidden="true"
            className={isDragActive ? "text-tdv-accent" : "text-tdv-icon"}
          />
          {isDragActive ? (
            <span className="pt-4 text-base font-medium text-tdv-text">
              Drop files to open them
            </span>
          ) : (
            <>
              <span className="pt-4 text-base font-medium text-tdv-text">
                Open Thing Descriptions
              </span>
              <span className="pt-1 text-sm text-tdv-muted">
                Drop .json or .jsonld files here
              </span>
            </>
          )}
        </button>
      </div>
    );
  }

  let forms: JSX.Element[] | undefined;
  if (td.forms) {
    const formsSeparated = separateForms(td.forms);
    forms = formsSeparated.map((key, index) => {
      return (
        <Form
          form={key}
          propName={String(index)}
          interactionType="thing"
          key={index}
        />
      );
    });
  }

  const attributeListObject = buildAttributeListObject(
    td.id ? { id: td.id } : {},
    td,
    alreadyRenderedKeys
  );

  const isThingModel = [td?.["@type"]].flat().includes("tm:ThingModel");
  const hasForms = forms !== undefined && forms.length > 0;

  return (
    <div
      {...getRootProps()}
      className={`h-full w-full overflow-auto bg-tdv-canvas p-6 text-tdv-text antialiased ${isDragActive ? "outline outline-2 -outline-offset-2 outline-tdv-accent" : ""}`}
    >
      {!readOnly && <input {...getInputProps({ "aria-hidden": true })} />}
      {!readOnly && onUndo && onRedo && (
        <ValidationView onUndo={onUndo} onRedo={onRedo} />
      )}
      {td !== undefined && Object.keys(td).length > 0 && (
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-tdv-muted">
            {isThingModel ? "Thing Model" : "Thing Description"}
          </p>
          {td.title && (
            <h1 className="pt-1 text-2xl font-semibold tracking-tight text-tdv-text [text-wrap:balance]">
              {getDirectedValue(td, "title", td["@context"])}
            </h1>
          )}
          {td.description && (
            <p className="max-w-prose pt-2 text-sm text-tdv-muted [text-wrap:pretty]">
              {getDirectedValue(td, "description", td["@context"])}
            </p>
          )}
          {Object.keys(attributeListObject).length > 0 && (
            <div className={`${panel} mt-5 py-2 pl-3 pr-4`}>
              <RenderedObject data={attributeListObject} />
            </div>
          )}
        </div>
      )}

      <InteractionSection
        interaction="Properties"
        customBreakpoints={customBreakpoints}
      ></InteractionSection>
      <InteractionSection interaction="Actions"></InteractionSection>
      <InteractionSection interaction="Events"></InteractionSection>

      {(!readOnly || hasForms) && (
        <SectionHeader
          title="Forms"
          tooltip={getFormsTooltipContent()}
          id="forms"
          count={forms?.length}
        >
          {!readOnly && (
            <>
              <button
                type="button"
                onClick={handleOpenAddFormDialog}
                className={secondaryButton}
              >
                <Plus size={14} aria-hidden="true" />
                Add Top Level Form
              </button>
              <AddFormDialog
                type="thing"
                interaction={td}
                ref={addFormDialog}
              />
            </>
          )}
        </SectionHeader>
      )}
      {hasForms && <div className="flex flex-col gap-1.5">{forms}</div>}

      <LinkSection />

      <div className="h-10"></div>
    </div>
  );
};

export default TDViewer;
