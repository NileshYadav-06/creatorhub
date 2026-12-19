"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "./api";
import { preparePostPicture, preparePostVideo } from "./media";

const MAX_PICTURES = 4;

// The files of a new post. They are uploaded as soon as they are chosen, because a
// video takes a while and people write their text in the meantime.
export function usePostFiles() {
  // { key, kind, previewUrl, status: "uploading" | "done" | "failed", progress, error }
  const [files, setFiles] = useState([]);
  const [error, setError] = useState(null);
  // What doesn't have to be drawn: key → { file, upload: <promise>, controller }
  const work = useRef(new Map());

  // The browser keeps the previews in memory until we release them
  useEffect(() => {
    const currentWork = work.current;
    return () => {
      for (const { controller, previewUrl } of currentWork.values()) {
        controller.abort();
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, []);

  function change(key, changes) {
    setFiles((current) => current.map((item) => (item.key === key ? { ...item, ...changes } : item)));
  }

  async function prepareAndUpload(key, file, kind, controller) {
    const prepare = kind === "video" ? preparePostVideo : preparePostPicture;
    const { blob, width, height } = await prepare(file);

    const form = new FormData();
    form.append("purpose", "post");
    form.append("file", blob, kind === "video" ? "video" : "picture.jpg");
    const media = await api.uploadWithProgress("/media", form, {
      signal: controller.signal,
      onProgress: (progress) => change(key, { progress }),
    });
    return { id: media.id, width, height };
  }

  function start(key, file, kind, previewUrl) {
    const controller = new AbortController();
    const upload = prepareAndUpload(key, file, kind, controller).then(
      (result) => {
        change(key, { status: "done" });
        return result;
      },
      (err) => {
        change(key, { status: "failed", error: err.message });
        return null;
      },
    );
    work.current.set(key, { file, kind, previewUrl, upload, controller });
  }

  function addFiles(chosenFiles) {
    const added = Array.from(chosenFiles, (file) => ({ file, kind: file.type.startsWith("video/") ? "video" : "image" }));
    const all = [...files, ...added];
    const hasVideo = all.some((item) => item.kind === "video");
    if (all.length > MAX_PICTURES || (hasVideo && all.length > 1)) {
      setError("Use up to 4 pictures, or one video without pictures.");
      return;
    }

    setError(null);
    const items = added.map(({ file, kind }) => {
      const key = crypto.randomUUID();
      const previewUrl = URL.createObjectURL(file);
      start(key, file, kind, previewUrl);
      return { key, kind, previewUrl, status: "uploading", progress: 0, error: null };
    });
    setFiles((current) => [...current, ...items]);
  }

  function retry(key) {
    const { file, kind, previewUrl } = work.current.get(key);
    change(key, { status: "uploading", progress: 0, error: null });
    start(key, file, kind, previewUrl);
  }

  function removeFile(key) {
    const { upload, controller, previewUrl } = work.current.get(key);
    controller.abort();
    work.current.delete(key);
    URL.revokeObjectURL(previewUrl);
    setFiles((current) => current.filter((item) => item.key !== key));
    setError(null);
    // Already on the server? If this fails, the hourly cleanup deletes it.
    upload.then((result) => result && api.delete(`/media/${result.id}`)).catch(() => {});
  }

  // Waits until everything is uploaded. Returns [{ key, id, width, height }].
  async function finishUploads() {
    const results = await Promise.all(files.map(({ key }) => work.current.get(key).upload));
    if (results.includes(null)) {
      throw new Error("One of the files wasn't uploaded. Try it again or remove it.");
    }
    return results.map((result, index) => ({ key: files[index].key, ...result }));
  }

  return { files, error, addFiles, retry, removeFile, finishUploads };
}
