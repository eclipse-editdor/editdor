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
/**
 * Check if the Browser Supports the new Native File System Api (Chromium 86.0)
 */
const hasNativeFS = () => {
  return "chooseFileSystemEntries" in window || "showOpenFilePicker" in window;
};

/**
 * Open a TD from the local file system.
 */
const readFromFile = async () => {
  if (!hasNativeFS()) {
    const [file] = await getFilesHTML5(false);

    const tdStr = await readFileHTML5(file);
    return {
      td: tdStr,
      fileName: file.name,
    };
  }

  const [fileHandle] = await getReadFileHandles(false);
  const file = await fileHandle.getFile();
  const tdStr = await file.text();

  return {
    td: tdStr,
    fileName: file.name,
    fileHandle: fileHandle,
  };
};

const readBatch = async (entries, read) => {
  const results = await Promise.allSettled(entries.map(read));
  return {
    files: results.flatMap((result) =>
      result.status === "fulfilled" ? [result.value] : []
    ),
    failedNames: entries
      .filter((_, index) => results[index].status === "rejected")
      .map((entry) => entry.name),
  };
};

const readLocalFiles = (files) =>
  readBatch(files, async (file) => ({
    td: await readFileHTML5(file),
    fileName: file.name,
  }));

const readFromFiles = async (onReadStart = () => {}) => {
  if (!("showOpenFilePicker" in window)) {
    const files = await getFilesHTML5(true);
    onReadStart();
    return readLocalFiles(files);
  }

  const handles = await getReadFileHandles(true);
  if (handles.length) onReadStart();
  return readBatch(handles, async (fileHandle) => {
    const file = await fileHandle.getFile();
    return { td: await file.text(), fileName: file.name, fileHandle };
  });
};

/**
 * Open file input and return file contents.
 */
const getFilesHTML5 = (multiple) => {
  return new Promise((resolve, reject) => {
    const fileInput = document.getElementById("fileInput");
    const finish = () => {
      fileInput.removeEventListener("change", finish);
      fileInput.removeEventListener("cancel", finish);
      const files = Array.from(fileInput.files ?? []);
      if (files.length) return resolve(files);
      reject(new DOMException("File selection canceled", "AbortError"));
    };
    fileInput.value = "";
    fileInput.multiple = multiple;
    fileInput.addEventListener("change", finish);
    fileInput.addEventListener("cancel", finish);
    fileInput.click();
  });
};

const readFileHTML5 = async (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.onabort = () =>
      reject(new DOMException("File reading canceled", "AbortError"));
    reader.readAsText(file);
  });
};

/**
 *
 * @param {string} fileName
 * @param {object} fileHandle
 * @param {string} tdStr
 * @param {() => void} [onWriteStart]
 * @returns
 *
 * If fileHandle is undefined, a new file will be created otherwise
 * the existing file will be updated. Returns the used file handle object
 * or the file name.
 */
const saveToFile = async (
  fileName,
  fileHandle,
  tdStr,
  onWriteStart = () => {}
) => {
  if (!hasNativeFS()) {
    downloadTdHTML5(fileName, tdStr);
    return fileName;
  }

  if (!fileHandle) {
    try {
      fileHandle = await getWriteFileHandle();
    } catch (e) {
      console.error(e);
      return undefined;
    }
  }

  onWriteStart();
  await writeToFile(fileHandle, tdStr);
  return fileHandle;
};

/**
 *
 * @param {object} fileHandle
 * @param {string} tdStr
 * @returns
 */
const writeToFile = async (fileHandle, tdStr) => {
  if (fileHandle.createWriter) {
    const writer = await fileHandle.createWriter();
    await writer.write(0, tdStr);
    await writer.close();
    return;
  }

  const writable = await fileHandle.createWritable();
  await writable.write(tdStr);
  await writable.close();
};

/**
 *
 * @param {string} filename
 * @param {string} tdStr
 */
const downloadTdHTML5 = (filename, tdStr) => {
  if (!filename) {
    const td = JSON.parse(tdStr);
    const tdTitle = td["id"] || td["title"];
    if (!tdTitle) {
      throw Error("the TD has to have either an id or a title to be saved");
    }

    filename = tdTitle.replace(/\s/g, "") + ".jsonld";
  }

  const opts = { type: "application/ld+json" };
  const file = new File([tdStr], "", opts);

  const aDownload = document.getElementById("aDownload");
  aDownload.href = window.URL.createObjectURL(file);
  aDownload.setAttribute("download", filename);
  aDownload.click();
};

/**
 * File Handle from native filesystem api
 * Only JSON/JSON+LD Files are supported
 */
const getReadFileHandles = async (multiple) => {
  const opts = {
    multiple,
    types: [
      {
        description: "Thing Description",
        accept: { "application/ld+json": [".jsonld", ".json"] },
      },
    ],
  };

  if ("showOpenFilePicker" in window) {
    return window.showOpenFilePicker(opts);
  }

  return [await window.chooseFileSystemEntries()];
};

const getWriteFileHandle = async () => {
  // new file system api
  if ("showSaveFilePicker" in window) {
    const opts = {
      types: [
        {
          description: "Thing Description",
          accept: { "application/ld+json": [".jsonld", ".json"] },
        },
      ],
    };

    return await window.showSaveFilePicker(opts);
  }

  // old html file input
  const opts = {
    type: "save-file",
    accepts: [
      {
        description: "Thing Description",
        extensions: [".jsonld", ".json"],
        mimeTypes: ["application/ld+json"],
      },
    ],
  };

  return await window.chooseFileSystemEntries(opts);
};

export { readFromFile, readFromFiles, readLocalFiles, saveToFile };
