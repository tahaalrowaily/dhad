import { test } from "node:test";
import assert from "node:assert/strict";
import { lenderUrl } from "../../apps/site/src/pages/scan.js";

test("a scan links to the library that keeps its pictures", () => {
  assert.equal(lenderUrl("auc_p15795coll19_84874"), "https://digitalcollections.aucegypt.edu/digital/collection/p15795coll19/id/84874");
  assert.equal(lenderUrl("bsb11799097"), "https://www.digitale-sammlungen.de/en/view/bsb11799097");
  assert.equal(lenderUrl("auc_aco000506"), "https://aco.dlib.nyu.edu/book/auc_aco000506/1");
  assert.equal(lenderUrl("AAlexandrina-071790"), "https://archive.org/details/AAlexandrina-071790");
  assert.equal(lenderUrl("yarmuk-1925~3"), "https://archive.org/details/yarmuk-1925");
});
