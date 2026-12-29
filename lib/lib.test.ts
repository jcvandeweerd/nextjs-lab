import assert from "node:assert/strict";
import { test } from "node:test";
import { fields, streamlines, variants } from "./field.ts";
import { createFlow, relax, velocityAt } from "./flow.ts";
import { advise, strategies } from "./strategies.ts";

const time = (id: string, input: Parameters<typeof advise>[0]) =>
  strategies.find((s) => s.id === id)!.time(input);

test("gedeelde data wordt gecacht, persoonlijke data nooit", () => {
  assert.equal(advise({ rtt: 60, db: 2000, personal: false }).pick, "cache");
  for (const db of [20, 700, 2000]) {
    assert.notEqual(advise({ rtt: 60, db, personal: true }).pick, "cache");
  }
  assert.equal(time("cache", { rtt: 60, db: 700, personal: true }).status, "unfit");
});

test("een snelle bron blokkeert, een trage bron streamt", () => {
  assert.equal(advise({ rtt: 60, db: 40, personal: true }).pick, "blocking");
  assert.equal(advise({ rtt: 60, db: 700, personal: true }).pick, "ppr");
});

test("content komt nooit voor de schil en streamen wint van fetchen in de browser", () => {
  for (const rtt of [10, 100, 400])
    for (const db of [20, 500, 2000]) {
      const input = { rtt, db, personal: false };
      for (const s of strategies) {
        const t = s.time(input);
        assert.ok(t.status === "ok" && t.content >= t.shell);
      }
      const ppr = time("ppr", input);
      const client = time("client", input);
      assert.ok(ppr.status === "ok" && client.status === "ok" && ppr.content < client.content);
    }
});

test("elk veld levert geldige stroomlijnen op", () => {
  for (const variant of variants) {
    const path = streamlines(fields[variant]);
    assert.doesNotMatch(path, /NaN|Infinity/);
    assert.ok(path.split("M").length > 30);
  }
});

test("de stroming convergeert en gaat om een obstakel heen", () => {
  const flow = createFlow(80, 60);
  for (let y = 24; y < 36; y++)
    for (let x = 34; x < 46; x++) {
      flow.fixed[y * 80 + x] = 1;
      flow.psi[y * 80 + x] = 30;
    }
  let change = Infinity;
  for (let n = 0; n < 400 && change > 1e-3; n++) change = relax(flow);
  assert.ok(change <= 1e-3, `niet geconvergeerd: ${change}`);
  assert.ok(velocityAt(flow, 40, 21)[0] > 1.15, "sneller langs het obstakel");
  assert.equal(velocityAt(flow, 40, 30)[0], 0);
});
