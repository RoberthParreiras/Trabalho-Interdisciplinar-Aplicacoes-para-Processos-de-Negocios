import prisma from "../infra/db/prisma.js";
import {
  ComandaConflictError,
  STATUS_COMANDA,
  comandaParse,
  comandaStatusParse,
} from "../domain/comandaDomain.js";

async function sincronizarComandasDosItens() {
  const [idsItens, comandasExistentes, maiorNumero] = await Promise.all([
    prisma.itemComanda.findMany({
      distinct: ["idComanda"],
      select: { idComanda: true },
    }),
    prisma.comanda.findMany({ select: { id: true } }),
    prisma.comanda.aggregate({ _max: { numero_comanda: true } }),
  ]);
  const idsExistentes = new Set(comandasExistentes.map((comanda) => comanda.id));
  const faltantes = idsItens.filter(({ idComanda }) => !idsExistentes.has(idComanda));
  const primeiroNumero = (maiorNumero._max.numero_comanda ?? 0) + 1;

  if (faltantes.length > 0) {
    await prisma.comanda.createMany({
      data: faltantes.map(({ idComanda }, indice) => ({
        id: idComanda,
        ...comandaParse({
          numero_comanda: primeiroNumero + indice,
          status: STATUS_COMANDA.ABERTA,
        }),
      })),
      skipDuplicates: true,
    });
  }
}

function montarResumo(comandas, itens) {
  const itensPorComanda = new Map();
  for (const item of itens) {
    const grupo = itensPorComanda.get(item.idComanda) ?? [];
    grupo.push(item);
    itensPorComanda.set(item.idComanda, grupo);
  }

  return comandas.map((comanda) => {
    const itensDaComanda = itensPorComanda.get(comanda.id) ?? [];
    return {
      ...comanda,
      quantidade_itens: itensDaComanda.length,
      valor_total: itensDaComanda.reduce(
        (total, item) =>
          total + Number(item.quantidade) * Number(item.precoUnitario),
        0,
      ),
    };
  });
}

async function listarComandas() {
  await sincronizarComandasDosItens();
  const [comandas, itens] = await Promise.all([
    prisma.comanda.findMany({ orderBy: { numero_comanda: "desc" } }),
    prisma.itemComanda.findMany(),
  ]);

  return montarResumo(comandas, itens);
}

async function getComanda(id) {
  const comanda = await prisma.comanda.findUnique({ where: { id } });
  if (!comanda) return null;

  const itens = await prisma.itemComanda.findMany({
    where: { idComanda: id },
  });
  return montarResumo([comanda], itens)[0];
}

async function criarComanda() {
  const maiorNumero = await prisma.comanda.aggregate({
    _max: { numero_comanda: true },
  });
  const dados = comandaParse({
    numero_comanda: (maiorNumero._max.numero_comanda ?? 0) + 1,
    status: STATUS_COMANDA.ABERTA,
  });

  const comanda = await prisma.comanda.create({ data: dados });
  return montarResumo([comanda], [])[0];
}

async function validarComandaAberta(id) {
  const comanda = await prisma.comanda.findUnique({ where: { id } });

  if (!comanda) {
    const error = new Error("Comanda não encontrada.");
    error.statusCode = 404;
    throw error;
  }

  if (comanda.status !== STATUS_COMANDA.ABERTA) {
    throw new ComandaConflictError(
      "Não é possível alterar itens de uma comanda finalizada.",
    );
  }

  return comanda;
}

async function alterarComanda(id, dados) {
  const status = comandaStatusParse(dados?.status);
  const comanda = await prisma.comanda.findUnique({ where: { id } });
  if (!comanda) return null;

  if (
    comanda.status === STATUS_COMANDA.FINALIZADA &&
    status !== STATUS_COMANDA.FINALIZADA
  ) {
    throw new ComandaConflictError("Uma comanda finalizada não pode ser reaberta.");
  }

  if (status === STATUS_COMANDA.FINALIZADA) {
    const quantidadeItens = await prisma.itemComanda.count({
      where: { idComanda: id },
    });
    if (quantidadeItens === 0) {
      throw new ComandaConflictError(
        "Adicione pelo menos um item antes de finalizar a comanda.",
      );
    }
  }

  return prisma.comanda.update({
    where: { id },
    data: { status },
  });
}

async function deletarComanda(id) {
  const comanda = await prisma.comanda.findUnique({ where: { id } });
  if (!comanda) return null;

  const quantidadeItens = await prisma.itemComanda.count({
    where: { idComanda: id },
  });
  if (quantidadeItens > 0) {
    throw new ComandaConflictError(
      "Remova os itens antes de excluir esta comanda.",
    );
  }

  return prisma.comanda.delete({ where: { id } });
}

export {
  listarComandas,
  getComanda,
  criarComanda,
  alterarComanda,
  deletarComanda,
  validarComandaAberta,
};
