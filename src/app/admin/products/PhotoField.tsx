"use client";

import { useId, useState } from "react";
import PhotoCropper from "./PhotoCropper";

type Props = {
  label: string;
  uploadUrl: string;
  path: string; // Current photo, e.g. "/media/….jpg" or "/products/….jpeg"; empty for none
  onPath: (path: string) => void;
  alt?: { value: string; onChange: (alt: string) => void }; // Left out for photos that need none
  // Shape of the frame the shop shows it in (width / height): 1 for products,
  // 4 / 5 for collection cards. Photos are cropped to it before uploading.
  aspect?: number;
};

export default function PhotoField({ label, uploadUrl, path, onPath, alt, aspect = 1 }: Props) {
  const id = useId();
  const [status, setStatus] = useState<{ busy?: boolean; error?: string }>({});
  // The photo being cropped: a file just chosen, or the current one to adjust
  const [cropping, setCropping] = useState<{ src: string; chosen?: boolean }>();

  function stopCropping() {
    if (cropping?.chosen) URL.revokeObjectURL(cropping.src);
    setCropping(undefined);
  }

  async function upload(photo: Blob) {
    setStatus({ busy: true });
    const body = new FormData();
    body.set("photo", photo, "photo.jpg");
    try {
      const response = await fetch(uploadUrl, { method: "POST", body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "The photo couldn't be uploaded.");
      onPath(result.path);
      setStatus({});
    } catch (error) {
      setStatus({ error: error instanceof Error ? error.message : "The photo couldn't be uploaded." });
    }
  }

  return (
    <div className="admin-photo">
      {path ? (
        // eslint-disable-next-line @next/next/no-img-element -- a small preview of whatever photo is chosen
        <img src={path} alt="" />
      ) : (
        <div className="admin-photo__none" aria-hidden="true" />
      )}
      <div className="admin-photo__fields">
        <div className="field">
          <label htmlFor={`${id}-file`}>{label}</label>
          <input
            id={`${id}-file`}
            type="file"
            accept="image/*"
            disabled={status.busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) setCropping({ src: URL.createObjectURL(file), chosen: true });
              event.target.value = "";
            }}
          />
        </div>
        {status.busy && <p className="admin-muted">Uploading…</p>}
        {status.error && (
          <p className="contact-form__error" role="alert">
            {status.error}
          </p>
        )}
        {path && (
          <span className="admin-actions">
            <button type="button" className="admin-link-button" onClick={() => setCropping({ src: path })}>
              Adjust crop
            </button>
            <button type="button" className="admin-link-button" onClick={() => onPath("")}>
              Remove photo
            </button>
          </span>
        )}
        {alt && path && (
          <div className="field">
            <label htmlFor={`${id}-alt`}>What the photo shows (for screen readers)</label>
            <input
              id={`${id}-alt`}
              value={alt.value}
              onChange={(event) => alt.onChange(event.target.value)}
              placeholder="e.g. White ceramic star painted with blue leaves"
            />
          </div>
        )}
      </div>
      {cropping && (
        <PhotoCropper
          src={cropping.src}
          aspect={aspect}
          onCancel={stopCropping}
          onDone={async (photo) => {
            stopCropping();
            await upload(photo);
          }}
        />
      )}
    </div>
  );
}
