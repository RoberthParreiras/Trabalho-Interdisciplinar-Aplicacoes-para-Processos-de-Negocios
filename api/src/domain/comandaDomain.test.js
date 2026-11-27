import assert from "node:assert/strict";
import test from "node:test";
import {
  ComandaValidationError,
  STATUS_COMANDA,
  comandaParse,
  comandaStatusParse,
} from "./comandaDomain.js";

test("normalizes the command status and number", () => {
  assert.deepEqual(
    comandaParse({ numero_comanda: "8", status: "aberta" }),
    { numero_comanda: 8, status: STATUS_COMANDA.ABERTA },
  );
});

test("defaults a new command to open", () => {
  assert.equal(
    comandaParse({ numero_comanda: 3 }).status,
    STATUS_COMANDA.ABERTA,
  );
});

test("rejects invalid numbers and statuses", () => {
  assert.throws(
    () => comandaParse({ numero_comanda: 0 }),
    ComandaValidationError,
  );
  assert.throws(
    () => comandaParse({ numero_comanda: 1.5 }),
    ComandaValidationError,
  );
  assert.throws(
    () => comandaStatusParse("cancelada"),
    ComandaValidationError,
  );
});
