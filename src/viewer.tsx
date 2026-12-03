import ediTDorContext, { defaultContext } from "./context/ediTDorContext";
import EditorTDViewer from "./components/TDViewer/TDViewer";
import { ReadOnlyViewerContext } from "./components/TDViewer/viewerMode";
import type { ThingDescription } from "wot-thing-description-types";
import type { ThingModel } from "wot-thing-model-types";

export interface TDViewerProps {
  td: ThingDescription | ThingModel;
  className?: string;
}

export function TDViewer({ td, className }: TDViewerProps) {
  return (
    <div
      className={
        className ? `editdor-td-viewer ${className}` : "editdor-td-viewer"
      }
    >
      <ReadOnlyViewerContext.Provider value={true}>
        <ediTDorContext.Provider
          value={{ ...defaultContext, parsedTD: td as ThingDescription }}
        >
          <EditorTDViewer customBreakpoints={0} />
        </ediTDorContext.Provider>
      </ReadOnlyViewerContext.Provider>
    </div>
  );
}
