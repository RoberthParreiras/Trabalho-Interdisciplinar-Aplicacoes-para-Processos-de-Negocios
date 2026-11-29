import { useEffect, useMemo, useState } from "react";
import {
  ClipboardList,
  Plus,
  Search,
  X,
} from "lucide-react";
import { ComandaCard } from "../components/ComandaCard";

const API_URL = "http://localhost:3000";
const formatarMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

async function requisitar(caminho, opcoes = {}) {
  const resposta = await fetch(`${API_URL}${caminho}`, {
    credentials: "include",
    ...opcoes,
  });
  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.mensagem || "Não foi possível concluir a operação.");
  }

  return dados;
}

export default function Comanda() {
  const [comandas, setComandas] = useState([]);
  const [busca, setBusca] = useState("");
  const [aba, setAba] = useState("abertas");
  const [comandaSelecionada, setComandaSelecionada] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;

    requisitar("/comandas")
      .then((dados) => {
        if (ativo) setComandas(dados);
      })
      .catch((error) => {
        if (ativo) setErro(error.message || "Erro ao carregar as comandas.");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const comandasAbertas = useMemo(
    () => comandas.filter((comanda) => comanda.status === "ABERTA"),
    [comandas],
  );
  const comandasFinalizadas = useMemo(
    () => comandas.filter((comanda) => comanda.status === "FINALIZADA"),
    [comandas],
  );
  const comandasVisiveis = useMemo(() => {
    const origem = aba === "abertas" ? comandasAbertas : comandasFinalizadas;
    const termo = busca.trim();
    if (!termo) return origem;

    return origem.filter((comanda) =>
      String(comanda.numero_comanda).includes(termo),
    );
  }, [aba, busca, comandasAbertas, comandasFinalizadas]);

  async function abrirComanda() {
    try {
      setOcupado(true);
      setErro("");
      const novaComanda = await requisitar("/comandas", { method: "POST" });
      setComandas((atuais) => [novaComanda, ...atuais]);
      setAba("abertas");
    } catch (error) {
      setErro(error.message || "Não foi possível abrir a comanda.");
    } finally {
      setOcupado(false);
    }
  }

  async function finalizarComanda() {
    if (!comandaSelecionada) return;

    try {
      setOcupado(true);
      setErro("");
      const atualizada = await requisitar(
        `/comandas/${comandaSelecionada.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "FINALIZADA" }),
        },
      );
      setComandas((atuais) =>
        atuais.map((comanda) =>
          comanda.id === atualizada.id ? { ...comanda, ...atualizada } : comanda,
        ),
      );
      setComandaSelecionada(null);
    } catch (error) {
      setErro(error.message || "Não foi possível finalizar a comanda.");
    } finally {
      setOcupado(false);
    }
  }

  async function excluirComanda() {
    if (!comandaSelecionada) return;

    try {
      setOcupado(true);
      setErro("");
      await requisitar(`/comandas/${comandaSelecionada.id}`, {
        method: "DELETE",
      });
      setComandas((atuais) =>
        atuais.filter((comanda) => comanda.id !== comandaSelecionada.id),
      );
      setComandaSelecionada(null);
    } catch (error) {
      setErro(error.message || "Não foi possível excluir a comanda.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <header className="flex items-center justify-between gap-3">
        <div>
          <div className="flex items-baseline gap-2">
            <h1 className="font-mono text-2xl font-black tracking-tight text-[#1F1712]">
              Comandas
            </h1>
            <span className="text-sm font-semibold text-gray-600">
              / {comandas.length}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-gray-600">
            Abertura, acompanhamento e fechamento
          </p>
        </div>
        <button
          type="button"
          onClick={abrirComanda}
          disabled={ocupado}
          className="flex shrink-0 flex-col items-center justify-center rounded-xl bg-[#8AA639] px-4 py-2 text-xs font-bold leading-tight text-[#1E2E06] shadow transition hover:bg-[#78932F] active:scale-95 disabled:opacity-50"
        >
          <Plus size={17} />
          <span>Abrir</span>
          <span>comanda</span>
        </button>
      </header>

      <div className="flex rounded-xl border border-[#D8C7B0] bg-[#EADCC8] p-1">
        <button
          type="button"
          onClick={() => setAba("abertas")}
          className={`flex-1 rounded-lg px-3 py-2 text-sm font-bold transition ${
            aba === "abertas"
              ? "bg-[#FCF8F2] text-[#4A3525] shadow-sm"
              : "text-[#7A5E49]"
          }`}
        >
          Abertas ({comandasAbertas.length})
        </button>
        <button
          type="button"
          onClick={() => setAba("finalizadas")}
          className={`flex-1 rounded-lg px-3 py-2 text-sm font-bold transition ${
            aba === "finalizadas"
              ? "bg-[#FCF8F2] text-[#4A3525] shadow-sm"
              : "text-[#7A5E49]"
          }`}
        >
          Finalizadas ({comandasFinalizadas.length})
        </button>
      </div>

      <div className="relative">
        <span className="absolute -top-2.5 left-3 z-10 rounded bg-[#F5EBD7] px-1.5 font-mono text-xs font-medium text-[#4A3525]">
          procure
        </span>
        <div className="relative flex items-center">
          <input
            type="search"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Número da comanda..."
            className="w-full rounded-xl border border-[#BFAFA0] bg-[#E3D6C3] px-3 py-2.5 pr-10 text-sm text-[#1F1712] placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#C85327]"
          />
          <Search
            className="absolute right-3 text-gray-600"
            size={18}
          />
        </div>
      </div>

      {erro && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-100 px-3 py-2 text-sm text-red-800"
        >
          {erro}
        </div>
      )}

      {carregando ? (
        <div className="rounded-2xl border border-[#D8C7B0] bg-[#FCF8F2] p-6 text-center text-sm text-gray-500">
          Carregando comandas...
        </div>
      ) : comandasVisiveis.length === 0 ? (
        <div className="rounded-2xl border border-[#D8C7B0] bg-[#FCF8F2] p-8 text-center">
          <ClipboardList className="mx-auto mb-3 text-[#8A6A4F]" size={32} />
          <p className="font-bold text-[#4A3525]">
            {busca
              ? "Nenhuma comanda encontrada."
              : aba === "abertas"
                ? "Nenhuma comanda aberta."
                : "Nenhuma comanda finalizada."}
          </p>
          {aba === "abertas" && !busca && (
            <p className="mt-1 text-xs text-gray-500">
              Use “Abrir comanda” para iniciar um novo atendimento.
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {comandasVisiveis.map((comanda) => (
            <ComandaCard
              key={comanda.id}
              comanda={comanda}
              onFinalize={(selecionada) => {
                setErro("");
                setComandaSelecionada(selecionada);
              }}
              onDelete={(selecionada) => {
                setErro("");
                setComandaSelecionada({
                  ...selecionada,
                  acao: "excluir",
                });
              }}
            />
          ))}
        </div>
      )}

      {comandaSelecionada && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-[#D8C7B0] bg-[#FCF8F2] shadow-2xl">
            <div className="flex items-center justify-between bg-[#2E1A0F] px-4 py-3 text-[#F5EBD7]">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#F39C12]">
                  SGB MAGAIVER
                </p>
                <h2 className="font-black">
                  {comandaSelecionada.acao === "excluir"
                    ? "Excluir comanda"
                    : "Finalizar comanda"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setComandaSelecionada(null)}
                disabled={ocupado}
                aria-label="Fechar"
                className="rounded-lg p-1.5 hover:bg-[#4A2D19] disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-4">
              {erro && (
                <div
                  role="alert"
                  className="mb-3 rounded-xl border border-red-300 bg-red-100 px-3 py-2 text-sm text-red-800"
                >
                  {erro}
                </div>
              )}
              <p className="text-sm text-[#4A3525]">
                {comandaSelecionada.acao === "excluir"
                  ? `Deseja excluir a comanda #${String(comandaSelecionada.numero_comanda).padStart(3, "0")}?`
                  : `Confirmar o fechamento da comanda #${String(comandaSelecionada.numero_comanda).padStart(3, "0")} pelo total de ${formatarMoeda.format(Number(comandaSelecionada.valor_total) || 0)}?`}
              </p>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setComandaSelecionada(null)}
                  disabled={ocupado}
                  className="flex-1 rounded-xl border border-[#BFAFA0] px-4 py-2.5 text-sm font-bold text-[#4A3525] hover:bg-[#EADCC8] disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={
                    comandaSelecionada.acao === "excluir"
                      ? excluirComanda
                      : finalizarComanda
                  }
                  disabled={ocupado}
                  className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-bold disabled:opacity-50 ${
                    comandaSelecionada.acao === "excluir"
                      ? "bg-red-700 text-white hover:bg-red-800"
                      : "bg-[#8AA639] text-[#1E2E06] hover:bg-[#78932F]"
                  }`}
                >
                  {ocupado
                    ? "Processando..."
                    : comandaSelecionada.acao === "excluir"
                      ? "Excluir"
                      : "Finalizar"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
