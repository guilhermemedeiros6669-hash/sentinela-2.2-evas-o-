import React, { useState } from 'react';
import { ArrowUpRight, Check, Copy, Printer, RefreshCw } from 'lucide-react';
import { AlertSeverity, AutomateResponse } from '../types/school';
import { MarkdownReport } from './MarkdownReport';

interface RelatoriosAlertasTabProps {
  automation: AutomateResponse | null;
  isAutomating: boolean;
  onSelectStudent: (studentId: string) => void;
  onRetryAutomation: () => void;
}

const SEVERITY_TEXT_COLOR: Record<AlertSeverity, string> = {
  Crítico: 'text-rose-400',
  Alto: 'text-amber-400',
  Moderado: 'text-sky-400',
};

export const RelatoriosAlertasTab: React.FC<RelatoriosAlertasTabProps> = ({
  automation,
  isAutomating,
  onSelectStudent,
  onRetryAutomation,
}) => {
  const [severityFilter, setSeverityFilter] = useState<'Todos' | AlertSeverity>('Todos');
  const [copiedMd, setCopiedMd] = useState(false);

  if (!automation) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center">
        {isAutomating ? (
          <div className="flex flex-col items-center gap-3">
            <RefreshCw className="h-5 w-5 animate-spin text-sky-400" />
            <p className="text-sm font-medium text-white">
              Gerando alertas priorizados e relatório executivo...
            </p>
            <p className="text-xs text-slate-400">
              O agente autônomo está consolidando os casos mais críticos da escola.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <p className="text-sm font-medium text-slate-200">
              Relatório executivo ainda não gerado.
            </p>
            <button
              type="button"
              onClick={onRetryAutomation}
              className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              Gerar relatório com IA
            </button>
          </div>
        )}
      </div>
    );
  }

  const filteredAlerts = automation.alertas.filter((a) =>
    severityFilter === 'Todos' ? true : a.severidade === severityFilter
  );

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(automation.relatorioExecutivo);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <div className="space-y-6">
      {/* Seção de Alertas Priorizados */}
      <section className="no-print rounded-xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Alertas Priorizados e Decisões Acionadas
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Clique no código de qualquer estudante para abrir seu diagnóstico individual completo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-950 p-1">
            {(['Todos', 'Crítico', 'Alto', 'Moderado'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  severityFilter === sev
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 divide-y divide-slate-800">
          {filteredAlerts.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              Nenhum alerta encontrado para o filtro selecionado.
            </p>
          ) : (
            filteredAlerts.map((alerta, idx) => (
              <div key={idx} className="py-4 first:pt-1 last:pb-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span
                      className={`text-xs font-semibold ${SEVERITY_TEXT_COLOR[alerta.severidade]}`}
                    >
                      {alerta.severidade}
                    </span>
                    <span className="text-slate-600">·</span>
                    <h3 className="font-display text-sm font-semibold text-white">
                      {alerta.titulo}
                    </h3>
                  </div>
                  <span className="text-xs text-slate-400">
                    Grupo {alerta.grupoId} · Prazo: {alerta.prazo}
                  </span>
                </div>

                <div className="mt-2.5 grid gap-3 rounded-lg border border-slate-800 bg-slate-950 p-3.5 md:grid-cols-3">
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">Decisão tomada pela IA</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-200">
                      {alerta.decisaoTomada}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">Protocolo acionado</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-emerald-400">
                      {alerta.protocoloAcionado}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">Ação imediata</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                      {alerta.acaoImediata}
                    </p>
                  </div>
                </div>

                {alerta.alunosAfetados.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-slate-400">Estudantes vinculados:</span>
                    {alerta.alunosAfetados.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onSelectStudent(id)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-950 px-2.5 py-1 font-mono text-xs text-sky-400 transition-colors hover:border-sky-500/60 hover:text-sky-300"
                      >
                        {id}
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Relatório Executivo Completo */}
      <section className="print-only-white rounded-xl border border-slate-800 bg-slate-900 p-6">
        <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Relatório Executivo da Coordenação Pedagógica
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Documento consolidado em Markdown pronto para reunião de conselho de classe ou impressão.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white"
            >
              {copiedMd ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedMd ? 'Markdown copiado' : 'Copiar Markdown'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimir relatório
            </button>
          </div>
        </div>

        <MarkdownReport markdown={automation.relatorioExecutivo} />
      </section>
    </div>
  );
};
