import assert from "node:assert/strict";
import { test } from "node:test";
import { fields, streamlines, variants } from "./field.ts";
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
