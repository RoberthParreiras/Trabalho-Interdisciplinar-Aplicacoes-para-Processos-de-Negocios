import { useEffect, useMemo, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { ItemComandaCard } from "../components/ItemComandaCard";

const API_URL = "http://localhost:3000";

const formularioInicial = {
  idComanda: "",
  idCardapio: "",
  quantidade: "",
  precoUnitario: "",
};

async function requisitarItensEComandas() {
  const [resItens, resComandas, resCardapios] = await Promise.all([
    fetch(`${API_URL}/itens-comanda/`, { credentials: "include" }),
    fetch(`${API_URL}/comandas/`, { credentials: "include" }),
    fetch(`${API_URL}/cardapios/`, { credentials: "include" }),
  ]);
  const [itens, comandas, cardapios] = await Promise.all([
    resItens.json(),
    resComandas.json(),
    resCardapios.json(),
  ]);

  if (!resItens.ok) {
    throw new Error(itens.mensagem || "Não foi possível carregar os itens da comanda.");
  }
  if (!resComandas.ok) {
    throw new Error(comandas.mensagem || "Não foi possível carregar as comandas.");
  }
  if (!resCardapios.ok) {
    throw new Error(cardapios.mensagem || "Não foi possível carregar o cardápio.");
  }

  return { itens, comandas, cardapios };
}

export default function ItensComanda() {
  const [searchParams] = useSearchParams();
  const [itens, setItens] = useState([]);
  const [comandas, setComandas] = useState([]);
  const [cardapios, setCardapios] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [modalAberto, setModalAberto] = useState(false);
  const [modalExcluir, setModalExcluir] = useState(false);
  const [modoEdicao, setModoEdicao] = useState(false);
  const [itemSelecionado, setItemSelecionado] = useState(null);
  const [formulario, setFormulario] = useState(formularioInicial);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState("");

  async function carregarItens() {
    try {
      setCarregando(true);
      setErro("");

      const dados = await requisitarItensEComandas();
      setItens(dados.itens);
      setComandas(dados.comandas);
      setCardapios(dados.cardapios);
    } catch (error) {
      setErro(error.message || "Erro ao carregar os itens da comanda.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    let ativo = true;

    requisitarItensEComandas()
      .then(({ itens: dadosItens, comandas: dadosComandas, cardapios: dadosCardapios }) => {
        if (ativo) {
          setItens(dadosItens);
          setComandas(dadosComandas);
          setCardapios(dadosCardapios);
        }
      })
      .catch((error) => {
        if (ativo) {
          setErro(error.message || "Erro ao carregar os itens da comanda.");
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const comandaDaUrl = searchParams.get("comanda");
  const comandaEmFoco = comandas.find((comanda) => comanda.id === comandaDaUrl);
  const cardapiosPorId = useMemo(
    () => new Map(cardapios.map((produto) => [produto.id, produto])),
    [cardapios],
  );
  const itensDaTela = useMemo(
    () => comandaDaUrl
      ? itens.filter((item) => item.idComanda === comandaDaUrl)
      : itens,
    [comandaDaUrl, itens],
  );

  const itensFiltrados = useMemo(() => {
    const termo = searchTerm.trim().toLowerCase();
    if (!termo) return itensDaTela;

    return itensDaTela.filter((item) => {
      const nomeProduto = cardapiosPorId.get(item.idCardapio)?.nome ?? "";
      const numeroComanda = comandas.find(
        (comanda) => comanda.id === item.idComanda,
      )?.numero_comanda;
      return (
        nomeProduto.toLowerCase().includes(termo) ||
        item.idCardapio?.toLowerCase().includes(termo) ||
        String(numeroComanda ?? "").includes(termo)
      );
    });
  }, [itensDaTela, searchTerm, cardapiosPorId, comandas]);

  const valorTotal = useMemo(
    () => itensDaTela.reduce(
      (total, item) => total + (Number(item.quantidade) * Number(item.precoUnitario)),
      0,
    ),
    [itensDaTela],
  );

  function abrirModalCriacao() {
    const comandaInicial = comandaDaUrl
      ? comandas.find(
          (comanda) =>
            comanda.id === comandaDaUrl && comanda.status === "ABERTA",
        )
      : comandas.find((comanda) => comanda.status === "ABERTA");

    setModoEdicao(false);
    setItemSelecionado(null);
    setFormulario({
      ...formularioInicial,
      idComanda: comandaInicial?.id ?? "",
    });
    setErro(
      !comandaInicial
        ? comandaEmFoco
          ? "Não é possível adicionar itens a uma comanda finalizada."
          : "Abra uma comanda antes de adicionar itens."
        : !cardapios.some((produto) => produto.disponivel !== false)
          ? "Cadastre um produto disponível no cardápio antes de adicionar itens."
          : "",
    );
    setModalAberto(true);
  }

  function abrirModalEdicao(item) {
    const comanda = comandas.find(
      (itemComanda) => itemComanda.id === item.idComanda,
    );
    if (comanda?.status !== "ABERTA") {
      setErro("Itens de comandas finalizadas não podem ser alterados.");
      return;
    }

    setModoEdicao(true);
    setItemSelecionado(item);
    setFormulario({
      idComanda: item.idComanda ?? "",
      idCardapio: item.idCardapio ?? "",
      quantidade: item.quantidade ?? "",
      precoUnitario: item.precoUnitario ?? "",
    });
    setErro("");
    setModalAberto(true);
  }

  function fecharModal() {
    if (salvando) return;
    setModalAberto(false);
    setItemSelecionado(null);
    setFormulario(formularioInicial);
    setErro("");
  }

  function alterarCampo(event) {
    const { name, value } = event.target;
    setFormulario((prev) => {
      if (name === "idCardapio") {
        const produto = cardapiosPorId.get(value);
        return {
          ...prev,
          idCardapio: value,
          precoUnitario: produto ? String(produto.preco) : "",
        };
      }

      return { ...prev, [name]: value };
    });
  }

  async function salvarItem(event) {
    event.preventDefault();
    setErro("");

    if (
      !formulario.idComanda.trim() ||
      !formulario.idCardapio.trim() ||
      formulario.quantidade === "" ||
      formulario.precoUnitario === ""
    ) {
      setErro("Preencha todos os campos obrigatórios.");
      return;
    }

    if (
      !comandas.some(
        (comanda) =>
          comanda.id === formulario.idComanda &&
          comanda.status === "ABERTA",
      )
    ) {
      setErro("Selecione uma comanda aberta.");
      return;
    }

    if (!Number.isInteger(Number(formulario.quantidade)) || Number(formulario.quantidade) <= 0) {
      setErro("A quantidade deve ser um número inteiro positivo.");
      return;
    }

    if (Number(formulario.precoUnitario) < 0) {
      setErro("O preço unitário não pode ser negativo.");
      return;
    }

    try {
      setSalvando(true);

      const payload = {
        idComanda: formulario.idComanda.trim(),
        idCardapio: formulario.idCardapio.trim(),
        quantidade: formulario.quantidade,
        precoUnitario: formulario.precoUnitario,
      };

      const url = modoEdicao
        ? `${API_URL}/itens-comanda/${itemSelecionado.id}`
        : `${API_URL}/itens-comanda/`;

      const res = await fetch(url, {
        method: modoEdicao ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.mensagem || "Não foi possível salvar o item da comanda.");
      }

      await carregarItens();
      fecharModal();
    } catch (error) {
      setErro(error.message || "Erro ao salvar o item da comanda.");
    } finally {
      setSalvando(false);
    }
  }

  function abrirModalExclusao(item) {
    setItemSelecionado(item);
    setErro("");
    setModalExcluir(true);
  }

  function fecharModalExclusao() {
    if (excluindo) return;
    setModalExcluir(false);
    setItemSelecionado(null);
    setErro("");
  }

  async function deletarItem() {
    if (!itemSelecionado) return;

    try {
      setExcluindo(true);
      setErro("");

      const res = await fetch(`${API_URL}/itens-comanda/${itemSelecionado.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.mensagem || "Não foi possível excluir o item da comanda.");
      }

      setItens((prev) => prev.filter((item) => item.id !== itemSelecionado.id));
      fecharModalExclusao();
    } catch (error) {
      setErro(error.message || "Erro ao excluir o item da comanda.");
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <div className="p-4 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="flex items-baseline gap-2">
            <h1 className="text-2xl font-black font-mono tracking-tight text-[#1F1712]">
              Itens da comanda
            </h1>
            <span className="text-sm font-semibold text-gray-600">
              / ({itensDaTela.length})
            </span>
          </div>
          <p className="text-xs text-gray-600 mt-0.5">
            {comandaEmFoco
              ? `Itens da comanda #${String(comandaEmFoco.numero_comanda).padStart(3, "0")}`
              : "Produtos pedidos em cada comanda"}
          </p>
        </div>

        <button
          type="button"
          onClick={abrirModalCriacao}
          className="bg-[#8AA639] hover:bg-[#78932F] text-[#1E2E06] font-bold px-4 py-2 rounded-xl text-xs flex flex-col items-center justify-center leading-tight shadow transition active:scale-95 whitespace-nowrap"
        >
          <Plus size={16} />
          <span>Adicionar</span>
          <span>item</span>
        </button>
      </div>

      <div className="bg-[#EADCC8] border border-[#D8C7B0] rounded-xl px-3 py-2 flex items-center justify-between">
        <span className="text-xs font-bold text-[#4A3525]">
          {comandaEmFoco ? "TOTAL DA COMANDA" : "TOTAL GERAL"}
        </span>
        <span className="font-mono font-bold text-[#668126]">
          R$ {valorTotal.toFixed(2).replace(".", ",")}
        </span>
      </div>

      <div className="relative">
        <span className="absolute -top-2.5 left-3 bg-[#F5EBD7] px-1.5 text-xs font-mono rounded font-medium text-[#4A3525] z-10">
          procure
        </span>
        <div className="relative flex items-center">
          <input
            type="text"
            placeholder={
              comandaEmFoco
                ? "Nome do produto..."
                : "Nome do produto ou número da comanda..."
            }
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="w-full bg-[#E3D6C3] border border-[#BFAFA0] rounded-xl px-3 py-2.5 pr-10 text-sm text-[#1F1712] focus:outline-none focus:ring-2 focus:ring-[#C85327] placeholder-gray-500"
          />
          <Search className="absolute right-3 text-gray-600" size={18} />
        </div>
      </div>

      {erro && !modalAberto && !modalExcluir && (
        <div className="bg-red-100 border border-red-300 text-red-800 rounded-xl px-3 py-2 text-sm">
          {erro}
        </div>
      )}

      {carregando ? (
        <div className="bg-[#FCF8F2] border border-[#D8C7B0] rounded-2xl p-6 text-center text-sm text-gray-500">
          Carregando itens da comanda...
        </div>
      ) : itensFiltrados.length === 0 ? (
        <div className="bg-[#FCF8F2] border border-[#D8C7B0] rounded-2xl p-8 text-center">
          <p className="font-bold text-[#4A3525]">
            {searchTerm
              ? "Nenhum item encontrado."
              : comandaEmFoco
                ? "Esta comanda ainda não tem itens."
                : "Nenhum item cadastrado."}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Use o botão Adicionar item para escolher um produto do cardápio.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {itensFiltrados.map((item) => (
            <ItemComandaCard
              key={item.id}
              item={item}
              produtoNome={cardapiosPorId.get(item.idCardapio)?.nome}
              numeroComanda={
                comandas.find((comanda) => comanda.id === item.idComanda)
                  ?.numero_comanda
              }
              onEdit={abrirModalEdicao}
              onDelete={abrirModalExclusao}
              readOnly={
                comandas.find((comanda) => comanda.id === item.idComanda)
                  ?.status !== "ABERTA"
              }
            />
          ))}
        </div>
      )}

      {modalAberto && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-[#FCF8F2] rounded-2xl border border-[#D8C7B0] shadow-2xl">
            <div className="bg-[#2E1A0F] text-[#F5EBD7] px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-[#F39C12] font-bold">
                  SGB MAGAIVER
                </p>
                <h2 className="font-black text-lg">
                  {modoEdicao ? "Editar item" : "Novo item da comanda"}
                </h2>
              </div>
              <button
                type="button"
                onClick={fecharModal}
                disabled={salvando}
                className="p-1.5 hover:bg-[#4A2D19] rounded-lg transition"
                aria-label="Fechar"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={salvarItem} className="p-4 flex flex-col gap-4">
              {erro && (
                <div className="bg-red-100 border border-red-300 text-red-800 rounded-xl px-3 py-2 text-sm">
                  {erro}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#4A3525] mb-1">Comanda aberta</label>
                <select
                  name="idComanda"
                  value={formulario.idComanda}
                  onChange={alterarCampo}
                  autoFocus
                  required
                  disabled={modoEdicao || Boolean(comandaDaUrl)}
                  className="w-full bg-[#E3D6C3] border border-[#BFAFA0] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C85327]"
                >
                  <option value="">Selecione uma comanda</option>
                  {comandas
                    .filter((comanda) => comanda.status === "ABERTA")
                    .map((comanda) => (
                      <option key={comanda.id} value={comanda.id}>
                        Comanda #{String(comanda.numero_comanda).padStart(3, "0")}
                      </option>
                    ))}
                </select>
                {comandas.every((comanda) => comanda.status !== "ABERTA") && (
                  <Link
                    to="/comandas"
                    className="mt-1 inline-block text-xs font-bold text-[#8A3D1C] underline"
                  >
                    Abrir uma comanda
                  </Link>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4A3525] mb-1">Produto do cardápio</label>
                <select
                  name="idCardapio"
                  value={formulario.idCardapio}
                  onChange={alterarCampo}
                  required
                  disabled={salvando}
                  className="w-full bg-[#E3D6C3] border border-[#BFAFA0] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C85327]"
                >
                  <option value="">Selecione um produto</option>
                  {cardapios
                    .filter((produto) => produto.disponivel !== false)
                    .map((produto) => (
                      <option key={produto.id} value={produto.id}>
                        {produto.nome} — R$ {Number(produto.preco).toFixed(2).replace(".", ",")}
                      </option>
                    ))}
                  {modoEdicao &&
                    formulario.idCardapio &&
                    !cardapios.some(
                      (produto) =>
                        produto.id === formulario.idCardapio &&
                        produto.disponivel !== false,
                    ) && (
                      <option value={formulario.idCardapio}>
                        {cardapiosPorId.get(formulario.idCardapio)?.nome ??
                          "Produto removido do cardápio"}
                        {" (indisponível)"}
                      </option>
                    )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#4A3525] mb-1">Quantidade</label>
                  <input
                    name="quantidade"
                    type="number"
                    min="1"
                    step="1"
                    value={formulario.quantidade}
                    onChange={alterarCampo}
                    placeholder="1"
                    className="w-full bg-[#E3D6C3] border border-[#BFAFA0] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C85327]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#4A3525] mb-1">Preço unitário</label>
                  <input
                    name="precoUnitario"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formulario.precoUnitario}
                    onChange={alterarCampo}
                    placeholder="0,00"
                    className="w-full bg-[#E3D6C3] border border-[#BFAFA0] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C85327]"
                  />
                </div>
              </div>

              <div className="bg-[#EADCC8] border border-[#D8C7B0] rounded-xl px-3 py-2 flex items-center justify-between">
                <span className="text-xs font-bold text-[#4A3525]">Subtotal previsto</span>
                <span className="font-mono font-bold text-[#668126]">
                  R$ {(
                    (Number(formulario.quantidade) || 0) *
                    (Number(formulario.precoUnitario) || 0)
                  ).toFixed(2).replace(".", ",")}
                </span>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={fecharModal}
                  disabled={salvando}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[#BFAFA0] text-[#4A3525] font-bold text-sm hover:bg-[#EADCC8] transition disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#8AA639] hover:bg-[#78932F] text-[#1E2E06] font-bold text-sm transition disabled:opacity-50"
                >
                  {salvando
                    ? "Salvando..."
                    : modoEdicao
                      ? "Salvar alterações"
                      : "Cadastrar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalExcluir && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#FCF8F2] rounded-2xl border border-[#D8C7B0] shadow-2xl overflow-hidden">
            <div className="bg-[#2E1A0F] text-[#F5EBD7] px-4 py-3">
              <p className="text-[10px] uppercase tracking-widest text-[#F39C12] font-bold">Confirmação</p>
              <h2 className="font-black text-lg">Remover item da comanda</h2>
            </div>

            <div className="p-4">
              {erro && (
                <div className="mb-3 bg-red-100 border border-red-300 text-red-800 rounded-xl px-3 py-2 text-sm">
                  {erro}
                </div>
              )}
              <p className="text-sm text-[#4A3525]">
                Deseja remover{" "}
                <strong>
                  {cardapiosPorId.get(itemSelecionado?.idCardapio)?.nome ??
                    "este item"}
                </strong>{" "}
                da comanda?
              </p>

              <div className="flex gap-2 mt-4">
                <button
                  type="button"
                  onClick={fecharModalExclusao}
                  disabled={excluindo}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[#BFAFA0] text-[#4A3525] font-bold text-sm hover:bg-[#EADCC8] transition disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={deletarItem}
                  disabled={excluindo}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white font-bold text-sm transition disabled:opacity-50"
                >
                  {excluindo ? "Excluindo..." : "Excluir"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
