import express from "express";
import {
  alterarComanda,
  criarComanda,
  deletarComanda,
  getComanda,
  listarComandas,
} from "../services/comandaService.js";
import { ComandaValidationError } from "../domain/comandaDomain.js";
import { autenticar } from "../infra/middleware/auth.js";

const router = express.Router();
router.use(autenticar);

function responderErro(res, error, operacao) {
  if (error instanceof ComandaValidationError) {
    return res.status(400).json({ mensagem: error.message });
  }

  if (error.statusCode) {
    return res.status(error.statusCode).json({ mensagem: error.message });
  }

  console.error(`Erro ao ${operacao} comanda:`, error);
  return res.status(500).json({
    mensagem: `Não foi possível ${operacao} a comanda.`,
  });
}

router.get("/", async (req, res) => {
  try {
    return res.json(await listarComandas());
  } catch (error) {
    return responderErro(res, error, "listar");
  }
});

router.get("/:id", async (req, res) => {
  try {
    const comanda = await getComanda(req.params.id);
    if (!comanda) {
      return res.status(404).json({ mensagem: "Comanda não encontrada." });
    }

    return res.json(comanda);
  } catch (error) {
    return responderErro(res, error, "buscar");
  }
});

router.post("/", async (req, res) => {
  try {
    return res.status(201).json(await criarComanda());
  } catch (error) {
    return responderErro(res, error, "abrir");
  }
});

router.put("/:id", async (req, res) => {
  try {
    const comanda = await alterarComanda(req.params.id, req.body);
    if (!comanda) {
      return res.status(404).json({ mensagem: "Comanda não encontrada." });
    }

    return res.json(comanda);
  } catch (error) {
    return responderErro(res, error, "alterar");
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const comanda = await deletarComanda(req.params.id);
    if (!comanda) {
      return res.status(404).json({ mensagem: "Comanda não encontrada." });
    }

    return res.json({ mensagem: "Comanda removida com sucesso." });
  } catch (error) {
    return responderErro(res, error, "excluir");
  }
});

export default router;
