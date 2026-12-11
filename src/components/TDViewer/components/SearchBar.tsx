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
import { Search } from "react-feather";

interface ISearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
}

const SearchBar: React.FC<ISearchBarProps> = (props) => {
  return (
    <div className="relative min-w-0">
      <div
        aria-hidden="true"
        className="text-tdv-input-icon pointer-events-none absolute inset-y-0 left-2.5 flex items-center"
      >
        <Search size={14} />
      </div>
      {/* 16px on small screens keeps iOS from zooming the page on focus */}
      <input
        type="search"
        autoComplete="off"
        className="border-tdv-input-border bg-tdv-input text-tdv-input-text placeholder:text-tdv-input-placeholder focus-visible:outline-tdv-focus h-8 w-52 max-w-full rounded-lg border pl-8 pr-2.5 text-base focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-1 md:text-sm"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder={props.placeholder}
        aria-label={props.ariaLabel}
      />
    </div>
  );
};
export default SearchBar;
