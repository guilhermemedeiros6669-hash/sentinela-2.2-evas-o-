import React, { useState } from 'react';
import { Check, Copy, Printer, RefreshCw, X } from 'lucide-react';
import { ContextGroupId, GroupAction, GroupSummary } from '../types/school';

interface DispatchModalProps {
  groupId: ContextGroupId;
  summary: GroupSummary;
  action: GroupAction;
  isUpdating: boolean;
  onRefreshDispatch: (groupId: ContextGroupId) => Promise<void>;
  onClose: () => void;
}

export const DispatchModal: React.FC<DispatchModalProps> = ({
  groupId,
  summary,
  action,
  isUpdating,
  onRefreshDispatch,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const { despachoAutomatico } = action;

  const fullDocumentText = [
    despachoAutomatico.tituloDocumento,
    `Destinatário: ${despachoAutomatico.destinatario}`,
    `Grupo: ${summary.nome} (${summary.totalAlunos} estudantes)`,
    '',
    despachoAutomatico.corpoOficio,
    '',
    'Passos operacionais de execução:',
    ...despachoAutomatico.passosExecucao.map((p, i) => `${i + 1}. ${p}`),
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullDocumentText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dispatch-modal-title"
    >
      <div className="print-only-white flex max-h-[90vh] w-full max-w-3xl flex-col rounded-xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="no-print flex items-start justify-between gap-4 border-b border-slate-800 px-6 py-4">
          <div className="min-w-0">
            <p className="text-xs text-slate-400">
              {summary.nome} · Prioridade {action.prioridadeExecucao} · Aplicado automaticamente
            </p>
            <h3
              id="dispatch-modal-title"
              className="mt-1 truncate font-display text-lg font-semibold text-white"
            >
              {despachoAutomatico.tituloDocumento}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-800 bg-slate-950 p-2 text-slate-400 transition-colors hover:text-white"
            aria-label="Fechar despacho"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <div className="grid gap-3 rounded-lg border border-slate-800 bg-slate-950 p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-400">Destinatário oficial</p>
              <p className="mt-0.5 text-sm font-medium text-slate-100">
                {despachoAutomatico.destinatario}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Abrangência do despacho</p>
              <p className="mt-0.5 text-sm font-medium text-slate-100 tabular-nums">
                {summary.totalAlunos} estudantes ({summary.percentualEscola}% da escola)
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-slate-400">Síntese da necessidade</p>
              <p className="mt-0.5 text-sm text-slate-300">
                {despachoAutomatico.resumoNecessidade}
              </p>
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-medium text-slate-400">
              Texto formal pronto para protocolo
            </h4>
            <div className="whitespace-pre-wrap rounded-lg border border-slate-800 bg-slate-950 p-4 text-sm leading-relaxed text-slate-200">
              {despachoAutomatico.corpoOficio}
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-medium text-slate-400">
              Sequência de execução pela equipe escolar
            </h4>
            <ol className="space-y-2">
              {despachoAutomatico.passosExecucao.map((passo, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-slate-200"
                >
                  <span className="font-mono text-xs font-semibold text-sky-400 tabular-nums">
                    0{idx + 1}.
                  </span>
                  <span>{passo}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-6 py-4">
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => onRefreshDispatch(groupId)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isUpdating ? 'animate-spin' : ''}`} />
            {isUpdating ? 'Atualizando despacho...' : 'Atualizar despacho com IA'}
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copiado' : 'Copiar ofício'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimir ofício
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
