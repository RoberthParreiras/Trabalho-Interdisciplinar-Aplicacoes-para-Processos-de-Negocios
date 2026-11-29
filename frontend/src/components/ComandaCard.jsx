import { Check, ClipboardList, Clock3, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";

const formatarMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function formatarData(data) {
  if (!data) return "Data indisponível";

  const date = new Date(data);
  if (Number.isNaN(date.getTime())) return "Data indisponível";

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function ComandaCard({
  comanda,
  onFinalize,
  onDelete,
}) {
  const aberta = comanda.status === "ABERTA";

  return (
    <article className="rounded-xl border border-[#D8C7B0] bg-[#FCF8F2] p-4 shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E3D6C3] text-[#4A3525]">
            <ClipboardList size={21} />
          </div>

          <div className="min-w-0">
            <h2 className="text-lg font-bold leading-tight text-[#1F1712]">
              Comanda #{String(comanda.numero_comanda).padStart(3, "0")}
            </h2>
            <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
              <Clock3 size={13} />
              {formatarData(comanda.data_criacao)}
            </p>
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
            aberta
              ? "bg-[#E5EBCF] text-[#3C5117]"
              : "bg-[#EADCC8] text-[#6A5140]"
          }`}
        >
          {aberta ? "Aberta" : "Finalizada"}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#F0E4D4] pt-3">
        <div>
          <span className="block text-[10px] font-bold uppercase text-gray-500">
            Itens
          </span>
          <span className="font-mono font-bold text-[#1F1712]">
            {comanda.quantidade_itens ?? 0}
          </span>
        </div>
        <div className="text-right">
          <span className="block text-[10px] font-bold uppercase text-gray-500">
            Total
          </span>
          <span className="font-mono font-bold text-[#668126]">
            {formatarMoeda.format(Number(comanda.valor_total) || 0)}
          </span>
        </div>
      </div>

      <div className="mt-3 flex gap-2 border-t border-[#F0E4D4] pt-3">
        <Link
          to={`/itens-comanda?comanda=${encodeURIComponent(comanda.id)}`}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#BFAFA0] px-3 py-2 text-center text-sm font-bold text-[#4A3525] transition hover:bg-[#EADCC8]"
        >
          <ClipboardList size={17} />
          {aberta ? "Gerenciar itens" : "Ver itens"}
        </Link>

        {aberta && (
          <button
            type="button"
            onClick={() => onFinalize(comanda)}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#8AA639] px-3 py-2 text-sm font-bold text-[#1E2E06] transition hover:bg-[#78932F] active:scale-95"
          >
            <Check size={17} />
            Finalizar
          </button>
        )}

        {aberta && (comanda.quantidade_itens ?? 0) === 0 && (
          <button
            type="button"
            onClick={() => onDelete(comanda)}
            className="rounded-xl p-2 text-red-700 transition hover:bg-red-100"
            aria-label={`Excluir comanda ${comanda.numero_comanda}`}
            title="Excluir comanda vazia"
          >
            <Trash2 size={18} />
          </button>
        )}
      </div>
    </article>
  );
}
