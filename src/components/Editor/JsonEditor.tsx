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
import Editor, { OnChange } from "@monaco-editor/react";
import React, {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useMemo,
} from "react";
import ediTDorContext, { defaultContext } from "../../context/ediTDorContext";
import { changeBetweenTd } from "../../utils/tdOperations";
import type { editor } from "monaco-editor";

type SchemaMapMessage = Map<string, Record<string, unknown>>;

type JsonEditorProps = {
  editorRef?: React.MutableRefObject<editor.IStandaloneCodeEditor | null>;
  jsonIndentation: 2 | 4;
  onEmptyChange?: (isEmpty: boolean) => void;
};
const documentPath = (id: number) => `inmemory://editdor/document-${id}.json`;

const JsonEditor: React.FC<JsonEditorProps> = ({
  editorRef,
  jsonIndentation,
  onEmptyChange,
}) => {
  const context = useContext(ediTDorContext);
  const { activeDocumentId, offlineTD } = context;
  const [monacoApi, setMonacoApi] = useState<typeof import("monaco-editor")>();
  const editorInstance = useRef<editor.IStandaloneCodeEditor | null>(null);
  const workers = useRef<{ validation: Worker; schema: Worker }>();
  const requestId = useRef(0);
  const models = useRef(new Set<number>());

  useEffect(() => {
    const validation = new Worker(
      new URL("../../workers/validationWorker.js", import.meta.url),
      { type: "module" }
    );
    const schema = new Worker(
      new URL("../../workers/schemaWorker.js", import.meta.url),
      { type: "module" }
    );
    workers.current = { validation, schema };
    return () => {
      validation.terminate();
      schema.terminate();
      workers.current = undefined;
    };
  }, []);

  useEffect(() => {
    if (!monacoApi) return;
    const openIds = new Set(context.documentTabs.map(({ id }) => id));
    for (const id of models.current) {
      if (openIds.has(id)) continue;
      monacoApi.editor
        .getModel(monacoApi.Uri.parse(documentPath(id)))
        ?.dispose();
    }
    openIds.add(activeDocumentId);
    models.current = openIds;
  }, [activeDocumentId, context.documentTabs, monacoApi]);

  useEffect(
    () => () => {
      if (!monacoApi) return;
      for (const id of models.current) {
        monacoApi.editor
          .getModel(monacoApi.Uri.parse(documentPath(id)))
          ?.dispose();
      }
    },
    [monacoApi]
  );

  useEffect(() => {
    const currentWorkers = workers.current;
    if (!monacoApi || !currentWorkers || !offlineTD.trim()) return;

    const id = ++requestId.current;
    const reportValidationUnavailable = () => {
      context.updateValidationMessage({
        ...defaultContext.validationMessage,
        customMessage: "Validation could not complete.",
      });
    };
    currentWorkers.validation.onmessage = (
      event: MessageEvent<{ id: number; result?: IValidationMessage }>
    ) => {
      if (event.data.id !== id) return;
      if (event.data.result?.report) {
        context.updateValidationMessage(event.data.result);
      } else {
        reportValidationUnavailable();
      }
    };
    currentWorkers.validation.onerror = reportValidationUnavailable;
    currentWorkers.schema.onmessage = (
      event: MessageEvent<{ id: number; result: SchemaMapMessage }>
    ) => {
      if (event.data.id !== id) return;
      monacoApi.languages.json.jsonDefaults.setDiagnosticsOptions({
        validate: true,
        enableSchemaRequest: true,
        schemas: Array.from(event.data.result, ([uri, schema]) => ({
          fileMatch: [documentPath(activeDocumentId)],
          uri,
          schema,
        })),
      });
    };
    const timeout = setTimeout(() => {
      currentWorkers.validation.postMessage({ id, text: offlineTD });
      currentWorkers.schema.postMessage({ id, text: offlineTD });
    }, 500);
    return () => {
      clearTimeout(timeout);
      currentWorkers.validation.onmessage = null;
      currentWorkers.validation.onerror = null;
      currentWorkers.schema.onmessage = null;
    };
  }, [activeDocumentId, offlineTD, monacoApi]);

  const editorDidMount = (
    editor: editor.IStandaloneCodeEditor,
    monaco: typeof import("monaco-editor")
  ) => {
    editorInstance.current = editor;
    if (editorRef) {
      editorRef.current = editor;
    }
    onEmptyChange?.(!editor.getValue().trim());
    setMonacoApi(monaco);
  };

  const onChange: OnChange = (editorText: string | undefined) => {
    const text = editorText ?? "";
    if (text !== offlineTD) context.updateOfflineTD(text);
  };

  useEffect(() => {
    onEmptyChange?.(!offlineTD.trim());
  }, [offlineTD, onEmptyChange]);

  const linkedOptions = Object.entries(context.linkedTd ?? {}).filter(
    ([, value]) =>
      value?.kind === "file" || (value && Object.keys(value).length > 0)
  );

  useEffect(() => {
    const currentEditor = editorInstance.current;
    if (!currentEditor) {
      return;
    }

    const currentValue = currentEditor.getValue();
    if (!currentValue) {
      return;
    }

    try {
      const parsed = JSON.parse(currentValue);
      const formatted = JSON.stringify(parsed, null, jsonIndentation);

      if (formatted === currentValue) {
        return;
      }

      const viewState = currentEditor.saveViewState();
      context.updateOfflineTD(formatted);

      if (viewState) {
        setTimeout(() => {
          if (
            currentEditor.getModel()?.uri.toString() ===
            documentPath(activeDocumentId)
          ) {
            currentEditor.restoreViewState(viewState);
          }
        }, 0);
      }
    } catch {}
  }, [jsonIndentation]);

  const changeLinkedTd = async () => {
    let href = (document.getElementById("linkedTd") as HTMLSelectElement).value;
    changeBetweenTd(context, href);
  };

  const beforeMount = (monaco: typeof import("monaco-editor")) => {
    monaco.languages.json.jsonDefaults.setDiagnosticsOptions({
      validate: true,
      enableSchemaRequest: true,
      schemas: [],
    });
  };

  const editorOptions = useMemo(
    () => ({
      selectOnLineNumbers: true,
      automaticLayout: true,
      minimap: { size: "fit" as const },
      lineDecorationsWidth: 20,
      tabSize: jsonIndentation,
      insertSpaces: true,
      detectIndentation: false,
    }),
    [jsonIndentation]
  );

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      {offlineTD && linkedOptions.length > 0 && (
        <div className="flex min-h-8 shrink-0 items-center border-b border-[#333333] bg-[#1e1e1e] px-4">
          <select
            key={activeDocumentId}
            name="linkedTd"
            id="linkedTd"
            aria-label="Select Thing Description"
            className="w-1/2 max-w-md cursor-pointer truncate rounded-md border border-[#3c3c3c] bg-[#252526] px-3 py-1.5 text-sm font-medium text-white transition-colors hover:border-[#5a5a5a] focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            onChange={() => changeLinkedTd()}
          >
            {linkedOptions.map(([href]) => (
              <option value={href} key={href}>
                {href}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="min-h-0 w-full flex-1">
        <Editor
          loading={null}
          options={editorOptions}
          theme={"vs-" + "dark"}
          language="json"
          path={documentPath(activeDocumentId)}
          value={offlineTD}
          keepCurrentModel
          beforeMount={beforeMount}
          onMount={editorDidMount}
          onChange={onChange}
        />
      </div>
    </div>
  );
};

export default JsonEditor;
