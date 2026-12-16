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
import React from "react";
import InfoIconWrapper from "../../base/InfoIconWrapper";
import { chip, sectionTitle } from "../viewerStyles";

interface ISectionHeaderProps {
  title: string;
  tooltip: { html: string; href: string };
  id?: string;
  count?: number;
  children?: React.ReactNode;
}

const SectionHeader: React.FC<ISectionHeaderProps> = ({
  title,
  tooltip,
  id,
  count,
  children,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pb-3 pt-10">
      <div className="flex-grow [&>div]:items-center">
        <InfoIconWrapper tooltip={tooltip} id={id}>
          <div className="flex items-center gap-2 pr-1">
            <h2 className={sectionTitle}>{title}</h2>
            {count !== undefined && count > 0 && (
              <span className={chip}>{count}</span>
            )}
          </div>
        </InfoIconWrapper>
      </div>
      {children && (
        <div className="flex max-w-full flex-wrap items-center gap-2">
          {children}
        </div>
      )}
    </div>
  );
};

export default SectionHeader;
