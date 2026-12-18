// Bảng màu mobile phải khớp khối [data-style][data-theme] trong web theme.css (nguồn màu của web).
// Lệch tay một mã màu là test này đỏ. Bo góc cố ý khác (mobile 2 / 8 dp, web 0 / 5 px) nên không so.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PALETTES, STYLES } from "../src/theme/palettes.ts";
import { THEME_STYLES } from "../../shared/uiStyles.js";

const css = readFileSync(new URL("../../ggquiz-web/src/styles/theme.css", import.meta.url), "utf8");

function tokensOf(style: string, mode: string): Record<string, string> {
  const open = css.indexOf(`[data-style="${style}"][data-theme="${mode}"] {`);
  assert.ok(open >= 0, `theme.css thiếu khối ${style}/${mode}`);
  const block = css.slice(open, css.indexOf("}", open));
  return Object.fromEntries([...block.matchAll(/--gg-([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim().toLowerCase()]));
}

const MAP: Record<string, string> = {
  bg: "bg", surface: "surface", panel: "panel", text: "text", muted: "muted", border: "border",
  accent: "accent", accent2: "accent-2", onAccent: "on-accent", accentText: "accent-text",
  dangerText: "danger-text", okText: "ok-text", warnText: "warn-text",
};

test("palettes: danh sách phong cách mobile = shared/uiStyles.js", () => {
  assert.deepEqual(STYLES.map((s) => s.id), THEME_STYLES.map((s: { id: string }) => s.id));
  for (const { id } of STYLES) assert.ok(PALETTES[id], `mobile thiếu bảng màu cho ${id}`);
});

for (const style of ["valorant", "fantasy"] as const) {
  for (const mode of ["light", "dark"] as const) {
    test(`palettes: ${style}/${mode} khớp theme.css của web`, () => {
      const web = tokensOf(style, mode);
      const mobile = PALETTES[style][mode] as unknown as Record<string, string>;
      for (const [key, token] of Object.entries(MAP)) {
        assert.equal(String(mobile[key]).toLowerCase(), web[token], `${style}/${mode} ${key} (--gg-${token}) lệch với web`);
      }
    });
  }
}
