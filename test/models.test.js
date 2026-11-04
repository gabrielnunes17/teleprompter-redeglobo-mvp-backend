import assert from "node:assert/strict";
import { test } from "node:test";
import Product from "../src/models/Product.js";
import Roteiro from "../src/models/Roteiro.js";

test("roteiro defaults to draft with an empty block list and pending product and edition", () => {
  const roteiro = new Roteiro({ titulo: "Edição da noite" });

  assert.equal(roteiro.status, "Rascunho");
  assert.deepEqual(roteiro.blocos, []);
  assert.equal(roteiro.produto, null);
  assert.equal(roteiro.edicao.data, null);
  assert.equal(roteiro.edicao.turno, null);
  assert.equal(Roteiro.collection.collectionName, "scripts");
});

test("roteiro contains validated blocks", () => {
  const roteiro = new Roteiro({
    titulo: "Edição da noite",
    blocos: [{ retranca: " Abertura " }],
  });

  assert.equal(roteiro.validateSync(), undefined);
  assert.equal(roteiro.blocos[0].retranca, "Abertura");
  assert.equal(roteiro.blocos[0].lauda, "");
  assert.equal(new Roteiro().validateSync().errors.titulo.kind, "required");
  assert.equal(
    new Roteiro({
      titulo: "Edição da noite",
      blocos: [{}],
    }).validateSync().errors["blocos.0.retranca"].kind,
    "required",
  );
});

test("JSON serialization omits internal timestamps and version keys", () => {
  const roteiro = new Roteiro({
    titulo: "Edição da noite",
    blocos: [{ retranca: "Abertura", lauda: "Boa noite" }],
  });
  const serializedRoteiro = roteiro.toJSON();
  const serializedBlock = roteiro.blocos[0].toJSON();
  const serializedProduct = new Product({
    code: "NE1",
    name: "NE1",
  }).toJSON();

  for (const value of [
    serializedRoteiro,
    serializedBlock,
    serializedProduct,
  ]) {
    assert.equal("createdAt" in value, false);
    assert.equal("updatedAt" in value, false);
    assert.equal("__v" in value, false);
  }
  assert.ok(serializedRoteiro._id);
  assert.ok(serializedBlock._id);
  assert.ok(serializedProduct._id);
});

test("roteiro rejects statuses outside the allowed values", () => {
  const roteiro = new Roteiro({
    titulo: "Edição da noite",
    status: "Publicado",
  });

  assert.match(roteiro.validateSync().message, /is not a valid enum value/);
});

test("roteiro requires a non-empty turn when one is provided", () => {
  const roteiro = new Roteiro({
    titulo: "Edição da noite",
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
