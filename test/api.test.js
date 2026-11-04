import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import app from "../src/app.js";

let server;
let baseUrl;

before(async () => {
  server = createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test("roteiro and product routes are mounted and require the database", async () => {
  const [roteirosResponse, produtosResponse] = await Promise.all([
    fetch(`${baseUrl}/api/roteiros`),
    fetch(`${baseUrl}/api/produtos`),
  ]);

  assert.equal(roteirosResponse.status, 503);
  assert.equal(produtosResponse.status, 503);
});

test("OpenAPI documents the new routes and excludes the retired scripts API", async () => {
  const response = await fetch(`${baseUrl}/api-docs.json`);
  const spec = await response.json();

  assert.ok(spec.paths["/api/roteiros"]);
  assert.ok(spec.paths["/api/produtos"]);
  assert.equal(spec.paths["/api/scripts"], undefined);
  const roteiroFilters = spec.paths["/api/roteiros"].get.parameters.map(
    (parameter) => parameter.name,
  );
  assert.ok(roteiroFilters.includes("produto"));
  assert.ok(roteiroFilters.includes("produtoId"));
  assert.ok(roteiroFilters.includes("titulo"));
  assert.ok(roteiroFilters.includes("data"));
  assert.equal(roteiroFilters.includes("retranca"), false);
  assert.ok(spec.components.schemas.Roteiro.properties.blocos);
  assert.equal(spec.components.schemas.Roteiro.properties.retranca, undefined);
  assert.equal(spec.components.schemas.Roteiro.properties.lauda, undefined);
  for (const schema of [
    spec.components.schemas.Product,
    spec.components.schemas.Roteiro,
    spec.components.schemas.Bloco,
  ]) {
    assert.equal(schema.properties.createdAt, undefined);
    assert.equal(schema.properties.updatedAt, undefined);
    assert.equal(schema.properties.__v, undefined);
  }
});
