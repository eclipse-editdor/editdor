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

const SearchBar: React.FC<any> = (props) => {
  return (
    <div className="td-viewer-search relative text-gray-600">
      <input
        type="search"
        autoComplete="on"
        className="caret-gray h-9 place-self-center rounded-lg bg-gray-600 px-5 pr-10 text-sm text-white focus:outline-none"
        onKeyUp={props.onKeyUp}
        placeholder={props.placeholder}
        aria-label={props.ariaLabel}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 mr-4 mt-1"
      >
        <Search color="#2c2c2e"></Search>
      </div>
    </div>
  );
};
export default SearchBar;
