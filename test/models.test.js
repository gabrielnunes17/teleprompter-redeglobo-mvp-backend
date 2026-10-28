import assert from "node:assert/strict";
import { test } from "node:test";
import Product from "../src/models/Product.js";
import Roteiro from "../src/models/Roteiro.js";

test("roteiro defaults to draft with a pending product and edition", () => {
  const roteiro = new Roteiro({ retranca: "Abertura" });

  assert.equal(roteiro.status, "Rascunho");
  assert.equal(roteiro.produto, null);
  assert.equal(roteiro.edicao.data, null);
  assert.equal(roteiro.edicao.turno, null);
  assert.equal(roteiro.lauda, "");
  assert.equal(Roteiro.collection.collectionName, "scripts");
});

test("roteiro rejects statuses outside the allowed values", () => {
  const roteiro = new Roteiro({
    retranca: "Abertura",
    status: "Publicado",
  });

  assert.match(roteiro.validateSync().message, /is not a valid enum value/);
});

test("roteiro requires a non-empty turn when one is provided", () => {
  const roteiro = new Roteiro({
    retranca: "Abertura",
    edicao: { turno: "   " },
  });

  assert.match(roteiro.validateSync().message, /Edition shift cannot be empty/);
});

test("product code is normalized and required", () => {
  const product = new Product({ code: " ne1 ", name: "NE1" });

  assert.equal(product.code, "NE1");
  assert.equal(product.validateSync(), undefined);
  assert.match(new Product().validateSync().message, /Path `code` is required/);
});
