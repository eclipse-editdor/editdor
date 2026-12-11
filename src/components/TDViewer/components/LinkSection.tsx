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

import * as joint from "jointjs";
import React, { useContext, useEffect, useRef, useState } from "react";
import ediTDorContext from "../../../context/ediTDorContext";
import { changeBetweenTd } from "../../../utils/tdOperations";
import AddLinkTdDialog from "../../Dialogs/AddLinkTdDialog";
import { getLinksTooltipContent } from "../../../utils/TooltipMapper";
import Link from "./Link";
import SectionHeader from "./SectionHeader";
import { ReadOnlyViewerContext } from "../viewerMode";
import { Plus } from "react-feather";
import { secondaryButton, segmented, segmentedItem } from "../viewerStyles";

const LinkSection: React.FC<any> = (props) => {
  const context = useContext(ediTDorContext);
  const readOnly = useContext(ReadOnlyViewerContext);

  const addLinkDialog = useRef();
  const handleOpenAddLinkDialog = () => {
    addLinkDialog.current.openModal();
  };

  const td = context.parsedTD;
  const [graphHeight, setGraphHeight] = useState(0);
  const [representationFormat, setRepresentationFormat] = useState("list");

  useEffect(() => {
    if (readOnly) return;
    if (td === undefined || !td.links || !Array.isArray(td.links)) {
      return;
    }
    let posx = 100;
    let posy = 30;

    // This graph is used to draw the thing description elements
    let graphTd = new joint.dia.Graph();

    let paperTd = new joint.dia.Paper({
      el: document.getElementById("tdGraph"),
      model: graphTd,
      height: 270 + graphHeight,
      width: 850,
      gridSize: 10,
      drawGrid: true,
      restrictTranslate: true,
    });

    // Check if the links section exists to start drawing
    //Update/refresh the content of the context.linkedTd whenever the the useEffect is triggered
    if (td === undefined || !td.links || !Array.isArray(td.links)) {
      return;
    }

    // Draw the links between Tds
    var currentTdModel = new joint.shapes.standard.Rectangle();
    currentTdModel.position(100, 10);
    currentTdModel.resize(140, 40);
    currentTdModel.attr({
      body: {
        fill: "#005A9C",
      },
      label: {
        text: td["title"],
        fill: "white",
      },
    });
    currentTdModel.set("td", {});
    currentTdModel.resize(
      currentTdModel.attributes.attrs["label"]["text"].length * 12,
      40
    );
    graphTd.addCell(currentTdModel);
    for (const [_, link] of td.links.entries()) {
      if (Object.prototype.toString.call(link) !== "[object Object]") {
        continue;
      }

      posx = posx + 70;
      posy = posy + 60;
      const href = link.href ?? "no href provided";
      const rel = link.rel ?? "";

      const targetTdModel = new joint.shapes.standard.Rectangle();
      //Draw as many rectangles as there are links in the links section
      targetTdModel.position(posx, posy);
      targetTdModel.attr({
        body: {
          fill: "#005A9C",
        },
        label: {
          text: href,
          fill: "white",
        },
      });
      targetTdModel.resize(
        targetTdModel.attributes.attrs["label"]["text"].length * 12,
        40
      );
      graphTd.addCell(targetTdModel);
      targetTdModel.set("href", href);
      var removeButton = new joint.elementTools.Remove({
        useModelGeometry: true,
        y: "0%",
        x: "100%",
        action: async function (evt, elementView, buttonView) {
          if (context.linkedTd) {
            let currentLinkedTd = context.linkedTd;
            //update the linkedTd after removing the current linked Td
            if (currentLinkedTd[elementView.model.get("href")]) {
              delete currentLinkedTd[elementView.model.get("href")];
              context.updateLinkedTd(currentLinkedTd);
            }
          }
          for (let i = 0; i < td["links"].length; i++) {
            if (href === elementView.model.get("href")) {
              context.removeLink(i);
              context.updateIsModified(true);
              break;
            }
          }
        },
      });
      var toolsView = new joint.dia.ToolsView({
        tools: [removeButton],
      });
      var elementView = targetTdModel.findView(paperTd);
      elementView.addTools(toolsView);
      if (
        context.linkedTd &&
        context.linkedTd[href] &&
        (context.linkedTd[href]["kind"] === "file" ||
          Object.keys(context.linkedTd[href]).length)
      ) {
        targetTdModel.set("td", context.linkedTd[href]);
        var infoButton = new joint.elementTools.Button({
          markup: [
            {
              tagName: "circle",
              selector: "button",
              attributes: {
                r: 7,
                fill: "#008FF5",
                cursor: "pointer",
              },
            },
            {
              tagName: "path",
              selector: "icon",
              attributes: {
                d: "M -2 4 2 4 M 0 3 0 0 M -2 -1 1 -1 M -1 -4 1 -4",
                fill: "none",
                stroke: "#FFFFFF",
                "stroke-width": 2,
                "pointer-events": "none",
              },
            },
          ],
          x: "0%",
          y: "0%",
          rotate: true,
          action: async function (evt, elementView, buttonView) {
            let href = elementView.model.get("href");
            changeBetweenTd(context, href);
          },
        });
        let toolsView = new joint.dia.ToolsView({
          tools: [removeButton, infoButton],
        });
        elementView.addTools(toolsView);
      }
      let linkShape = new joint.shapes.standard.Link({
        attrs: {
          line: {
            stroke: "#005A9C",
          },
        },
        labels: [
          {
            position: 0.6,
            attrs: {
              text: {
                text: rel,
                fill: "grey",
              },
            },
          },
        ],
      });
      linkShape.source(currentTdModel);
      linkShape.target(targetTdModel);
      linkShape.addTo(graphTd);
    }
    setGraphHeight(posy + 30);
  }, [
    graphHeight,
    readOnly,
    representationFormat,
    context,
    context.linkedTd,
    context.removeLink,
    context.updateLinkedTd,
    context.updateIsModified,
    td,
  ]);

  if (td === undefined) {
    return <></>;
  }

  let links = [];
  if (td.links && Array.isArray(td.links)) {
    for (const [index, link] of td.links.entries()) {
      if (Object.prototype.toString.call(link) !== "[object Object]") {
        continue;
      }

      links.push(<Link link={link} key={index} />);
    }
  }

  if (readOnly && links.length === 0) {
    return <></>;
  }

  return (
    <>
      <SectionHeader
        title="Links"
        tooltip={getLinksTooltipContent()}
        count={links.length}
      >
        {!readOnly && (
          <>
            <div className={segmented}>
              <button
                type="button"
                className={segmentedItem}
                aria-pressed={representationFormat === "list"}
                onClick={() => setRepresentationFormat("list")}
              >
                List
              </button>
              <button
                type="button"
                className={segmentedItem}
                aria-pressed={representationFormat === "graph"}
                onClick={() => setRepresentationFormat("graph")}
              >
                Graph
              </button>
            </div>
            <button
              type="button"
              onClick={handleOpenAddLinkDialog}
              className={secondaryButton}
            >
              <Plus size={14} aria-hidden="true" />
              Add Top Level Link
            </button>
            <AddLinkTdDialog type="link" interaction={td} ref={addLinkDialog} />
          </>
        )}
      </SectionHeader>
      {representationFormat === "graph" && (
        <div
          className="border-tdv-line bg-tdv-panel overflow-auto rounded-xl border p-4"
          id="tdGraph"
        ></div>
      )}
      {representationFormat === "list" && links.length > 0 && (
        <div className="flex flex-col gap-1.5">{links}</div>
      )}
    </>
  );
};
export default LinkSection;
