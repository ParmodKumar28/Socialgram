import mongoose from "mongoose";

export const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

export const isObjectId = (value) =>
  typeof value === "string" && mongoose.isValidObjectId(value);

export const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Copies only the listed keys, so clients cannot set any other model field
export const pick = (source = {}, keys) =>
  Object.fromEntries(
    keys.filter((key) => source[key] !== undefined).map((key) => [key, source[key]])
  );

// Tags arrive as an array, a JSON string or a comma-separated string
export const parseTags = (tags) => {
  let list = tags;
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      list = list.split(",");
    }
  }
  return Array.isArray(list)
    ? list.map((tag) => String(tag).trim()).filter(isObjectId)
    : [];
};
