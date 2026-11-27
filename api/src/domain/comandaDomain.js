const STATUS_COMANDA = Object.freeze({
  ABERTA: "ABERTA",
  FINALIZADA: "FINALIZADA",
});

class ComandaValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ComandaValidationError";
    this.statusCode = 400;
  }
}

class ComandaConflictError extends Error {
  constructor(message) {
    super(message);
    this.name = "ComandaConflictError";
    this.statusCode = 409;
  }
}

function comandaParse(comanda) {
  if (!comanda || typeof comanda !== "object") {
    throw new ComandaValidationError("Dados da comanda inválidos.");
  }

  const numeroComanda = Number(comanda.numero_comanda);
  const status = String(comanda.status ?? STATUS_COMANDA.ABERTA)
    .trim()
    .toUpperCase();

  if (!Number.isInteger(numeroComanda) || numeroComanda <= 0) {
    throw new ComandaValidationError(
      "O número da comanda deve ser um inteiro positivo.",
    );
  }

  if (!Object.values(STATUS_COMANDA).includes(status)) {
    throw new ComandaValidationError("O status da comanda é inválido.");
  }

  return {
    numero_comanda: numeroComanda,
    status,
  };
}

function comandaStatusParse(status) {
  const statusNormalizado = String(status ?? "").trim().toUpperCase();

  if (!Object.values(STATUS_COMANDA).includes(statusNormalizado)) {
    throw new ComandaValidationError("O status da comanda é inválido.");
  }

  return statusNormalizado;
}

export {
  STATUS_COMANDA,
  ComandaValidationError,
  ComandaConflictError,
  comandaParse,
  comandaStatusParse,
};
