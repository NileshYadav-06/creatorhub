"use client";

import { useId, useState } from "react";
import Button from "@/components/ui/Button";
import TextField from "@/components/ui/TextField";

// Choose or drop files, see how far the upload is, and describe them.
// "postFiles" comes from usePostFiles. The descriptions are normal form fields
// with the name "alt-<key>".
export default function PostFilePicker({ postFiles, error }) {
  const id = useId();
  const [isDragging, setIsDragging] = useState(false);
  const { files, addFiles } = postFiles;
  const message = postFiles.error || error;

  function handleChoose(event) {
    addFiles(event.target.files);
    event.target.value = ""; // so the same file can be chosen again
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files.length > 0) {
      addFiles(event.dataTransfer.files);
    }
  }

  return (
    <div role="group" aria-labelledby={`${id}-label`}>
      <p id={`${id}-label`} className="mb-1.5 font-semibold">
        Pictures or video
      </p>

      {files.length > 0 && (
        <ul className="mb-4 space-y-4">
          {files.map((file, index) => (
            <FileItem
              key={file.key}
              file={file}
              number={index + 1}
              onRetry={() => postFiles.retry(file.key)}
              onRemove={() => postFiles.removeFile(file.key)}
            />
          ))}
        </ul>
      )}

      {/* Dropping is only an addition. The button does the same for everyone. */}
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-panel border-2 border-dashed p-5 text-center ${
          isDragging ? "border-primary bg-primary-soft" : "border-line-strong"
        }`}
      >
        <input
          id={id}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
          onChange={handleChoose}
          aria-describedby={`${id}-message`}
          className="peer sr-only"
        />
        <label
          htmlFor={id}
          className="inline-flex min-h-11 cursor-pointer items-center rounded-control border border-line-strong bg-surface px-5 font-semibold hover:bg-primary-soft peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
        >
          Choose files
        </label>
        <p className="mt-2 hidden text-sm text-muted sm:block">or drop them here</p>
      </div>
      <p
        id={`${id}-message`}
        role={message ? "alert" : undefined}
        className={`mt-1.5 text-sm ${message ? "text-danger" : "text-muted"}`}
      >
        {message || "Up to 4 pictures (JPEG, PNG, WebP), or one video (MP4, WebM) of at most 60 MB."}
      </p>
      {files.some((file) => file.kind === "video") && (
        <p className="mt-1.5 text-sm text-muted">
          Videos are published as they are. A video from a phone can contain the place where it was filmed.
        </p>
      )}
    </div>
  );
}

function FileItem({ file, number, onRetry, onRemove }) {
  const { key, kind, previewUrl, status, progress, error } = file;
  const name = kind === "video" ? "Video" : `Picture ${number}`;
  const percent = Math.round(progress * 100);

  return (
    <li className="flex flex-col gap-4 rounded-panel border border-line bg-surface p-4 sm:flex-row">
      <div className="size-28 shrink-0 overflow-hidden rounded-control bg-primary-soft">
        {kind === "video" ? (
          <video src={previewUrl} muted preload="metadata" className="size-full object-cover" />
        ) : (
          <img src={previewUrl} alt="" className="size-full object-cover" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <TextField
          name={`alt-${key}`}
          label={`Describe ${kind === "video" ? "the video" : `picture ${number}`}`}
          hint="For people who can't see it. One sentence is enough."
          maxLength={300}
          autoComplete="off"
        />
        {status === "uploading" && (
          <div className="mt-3">
            <p className="text-sm text-muted">{percent < 100 ? `Uploading, ${percent}%` : "Checking the file"}</p>
            <progress value={progress} max={1} aria-label={`Upload of ${name}`} className="mt-1 h-2 w-full accent-primary" />
          </div>
        )}
        {status === "done" && <p className="mt-3 text-sm text-success">Uploaded</p>}
        {status === "failed" && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}
        <div className="mt-3 flex gap-2">
          {status === "failed" && (
            <Button variant="secondary" onClick={onRetry} aria-label={`Try again: ${name}`}>
              Try again
            </Button>
          )}
          {/* The negative margin puts the word in line with the text above */}
          <Button variant="quiet" onClick={onRemove} aria-label={`Remove: ${name}`} className={status === "failed" ? "" : "-ml-5"}>
            Remove
          </Button>
        </div>
      </div>
    </li>
  );
}
