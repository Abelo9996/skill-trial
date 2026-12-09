"use strict";
function colors(answer) {
  const text = answer.trim();
  const fenced = /^\x60{3}(?:json)?\s*\n([\s\S]*?)\n\x60{3}$/i.exec(text);
  let value;
  try { value = JSON.parse(fenced ? fenced[1] : text); }
  catch { return null; }
  if (!value || Array.isArray(value) || typeof value !== "object" ||
      Object.keys(value).length !== 2) return null;
  const pair = [value.primary, value.tertiary];
  if (!pair.every(c => typeof c === "string" && /^#?[a-f\d]{6}$/i.test(c))) return null;
  return pair.map(c => c.replace(/^#/, "").toUpperCase());
}
module.exports = {colors};
