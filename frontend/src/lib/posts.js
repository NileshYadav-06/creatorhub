// "#film, street_photo" becomes ["film", "street_photo"]. The server checks the rest.
export function readTags(text) {
  return text
    .split(/[\s,]+/)
    .map((tag) => tag.replace(/^#+/, ""))
    .filter(Boolean);
}

// The server names the wrong part, for example "tags.2". The form has one field
// for all tags, and one for all files.
export function findFieldError(fields, name) {
  const key = Object.keys(fields).find((field) => field === name || field.startsWith(`${name}.`));
  return key && fields[key];
}
