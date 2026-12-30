import { test } from "node:test";
import assert from "node:assert/strict";
import { prepareLines } from "../siya-lines.js";

test("Hindi follows playback, seeks backwards and avoids repeat updates", () => {
  const node = {
    ownerDocument: { createElement: () => ({ classList: Object.assign(new Set(), { remove: Set.prototype.delete }) }) },
    replaceChildren(...items) { this.items = items; }
  };
  const changes = [];
  const text = "कथा आरम्भ";
  const tick = prepareLines(node, text, [[0, 0], [4, 750]], s => changes.push(s.textContent));
  tick(0);
  tick(.749);
  tick(.75);
  tick(.1);
  assert.deepEqual(changes, ["कथा ", "आरम्भ", "कथा "]);
  assert.equal(node.items.map(s => s.textContent).join(""), text);
  assert.deepEqual(node.items.map(s => s.classList.has("siyaSpeaking")), [true, false]);
});

test("invalid timing leaves the readable text intact", () => {
  for (const cues of [[], [[1,0]], [[0,0],[2,0]], [[0,0],[7,12]], [[0,NaN]]]) {
    assert.equal(prepareLines({}, "कथा", cues), null);
  }
});
