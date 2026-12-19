"use client";

import { useState } from "react";
import { api } from "./api";

// Remembers what was uploaded. If saving fails because of another field, the
// next try doesn't upload the same picture again.
const uploadedIds = new WeakMap();

async function uploadPicture(picture, purpose) {
  if (uploadedIds.has(picture)) {
    return uploadedIds.get(picture);
  }
  const form = new FormData();
  form.append("purpose", purpose);
  form.append("file", picture, `${purpose}.jpg`);
  const media = await api.post("/media", form);
  uploadedIds.set(picture, media.id);
  return media.id;
}

// For forms with PictureFields. Pictures are uploaded only when the form is saved.
export function usePictureChanges() {
  // Only pictures that were changed, see PictureField:
  // { avatar: <promise of a picture> } or { cover: null }
  const [changed, setChanged] = useState({});

  function changePicture(purpose, picture) {
    setChanged((current) => {
      const { [purpose]: previous, ...others } = current;
      return picture === undefined ? others : { ...others, [purpose]: picture };
    });
  }

  // Returns the part for the API, for example { avatarId: "6b26...", coverId: null }
  async function uploadPictures() {
    const ids = {};
    for (const [purpose, preparing] of Object.entries(changed)) {
      const picture = await preparing; // it may not be ready yet
      ids[`${purpose}Id`] = picture && (await uploadPicture(picture, purpose));
    }
    return ids;
  }

  // After saving. A picture that was chosen in the meantime stays.
  function forgetSaved() {
    setChanged((current) =>
      Object.fromEntries(Object.entries(current).filter(([purpose, picture]) => picture !== changed[purpose])),
    );
  }

  return { changePicture, uploadPictures, forgetSaved };
}
