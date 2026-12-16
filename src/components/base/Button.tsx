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

interface IButtonProps {
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
}

const Button: React.FC<IButtonProps> = ({ onClick, children, disabled }) => {
  return (
    <button
      type="button"
      className="min-w-16 rounded-md px-2.5 py-1.5 text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 enabled:hover:bg-white/15 enabled:active:bg-white/25 disabled:opacity-50"
      onClick={onClick}
      disabled={disabled}
    >
      <div className="flex flex-col items-center justify-center gap-1 whitespace-nowrap [&>svg]:h-5 [&>svg]:w-5">
        {children}
      </div>
    </button>
  );
};

export default Button;
