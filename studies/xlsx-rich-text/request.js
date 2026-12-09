"use strict";
function request(answer) {
  const trimmed = answer.trim();
  const fence = /^\x60{3}(?:json)?\s*\n([\s\S]*?)\n\x60{3}$/i.exec(trimmed);
  let v;
  try { v = JSON.parse(fence ? fence[1] : trimmed); } catch { return null; }
  if (!v || typeof v !== "object" || Array.isArray(v) ||
      Object.keys(v).some(k => !["value", "rich_text"].includes(k)) ||
      typeof v.value !== "string" || !/^[A-Za-z0-9 .-]{1,80}$/.test(v.value) ||
      (Object.hasOwn(v, "rich_text") && typeof v.rich_text !== "boolean")) return null;
  return v;
}
module.exports = { request };
