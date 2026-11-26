import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  RefreshCw,
} from 'lucide-react';
import {
  AutomateResponse,
  ContextGroupId,
  GroupSummary,
  RandomForestMetrics,
} from '../types/school';

interface GruposAutomacaoTabProps {
  summaries: GroupSummary[];
  metrics: RandomForestMetrics;
  automation: AutomateResponse | null;
  isAutomating: boolean;
  aiError: string | null;
  onRetryAutomation: () => void;
  onInspectGroupStudents: (groupId: ContextGroupId) => void;
  onOpenDispatch: (groupId: ContextGroupId) => void;
}

const GROUP_STYLE: Record<
  ContextGroupId,
  {
    topBorder: string;
    barColor: string;
    accentText: string;
  }
> = {
  G1: {
    topBorder: 'border-t-2 border-t-amber-400',
    barColor: 'bg-amber-400',
    accentText: 'text-amber-400',
  },
  G2: {
    topBorder: 'border-t-2 border-t-rose-500',
    barColor: 'bg-rose-500',
    accentText: 'text-rose-400',
  },
  G3: {
    topBorder: 'border-t-2 border-t-sky-500',
    barColor: 'bg-sky-500',
    accentText: 'text-sky-400',
  },
  G4: {
    topBorder: 'border-t-2 border-t-emerald-500',
    barColor: 'bg-emerald-500',
    accentText: 'text-emerald-400',
  },
};

export const GruposAutomacaoTab: React.FC<GruposAutomacaoTabProps> = ({
  summaries,
  metrics,
  automation,
  isAutomating,
  aiError,
  onRetryAutomation,
  onInspectGroupStudents,
  onOpenDispatch,
}) => {
  const totalStudents = summaries.reduce((acc, g) => acc + g.totalAlunos, 0);
  const highRiskTotal = summaries.reduce((acc, g) => acc + g.altoRiscoCount, 0);

  return (
    <div className="space-y-6">
      {/* Fluxo didático em 3 etapas */}
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Como o Sentinela Escolar protege os estudantes
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Fluxo contínuo e sem intervenção manual: do risco calculado ao ofício pronto para protocolo.
            </p>
          </div>
          <span className="text-xs text-slate-400 tabular-nums">
            {totalStudents} estudantes monitorados · {highRiskTotal} em alto risco
          </span>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
            <p className="text-xs font-medium text-sky-400">
              01. Diagnóstico Random Forest
            </p>
            <p className="mt-1.5 text-sm font-medium text-slate-100">
              Acurácia de <span className="font-mono tabular-nums">{metrics.accuracyPct}%</span> no modelo vigente
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Cruza 4 notas/frequências acadêmicas com 4 fatores sociais do INEP ({metrics.socialWeightPct}% do peso global).
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
            <p className="text-xs font-medium text-amber-400">
              02. Agrupamento por Contexto
            </p>
            <p className="mt-1.5 text-sm font-medium text-slate-100">
              4 grupos homogêneos por necessidade real
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Separa renda/noturno (G1), busca ativa/transporte (G2), recomposição (G3) e prevenção (G4) em tamanhos reais.
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
            <p className="text-xs font-medium text-emerald-400">
              03. Execução Autônoma
            </p>
            <p className="mt-1.5 text-sm font-medium text-slate-100">
              Decisões e ofícios emitidos automaticamente
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              A IA avalia as condições atuais periodicamente, prioriza alertas e redige despachos para CRAS, PNATE e SEDUC.
            </p>
          </div>
        </div>
      </section>

      {/* Barra proporcional empilhada dos 4 grupos */}
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-white">
              Distribuição proporcional da escola por contexto
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Cada grupo reflete a demanda vigente real dos estudantes, sem divisão artificial.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            Total: {totalStudents} matrículas
          </span>
        </div>

        <div className="mt-4 flex h-4 w-full overflow-hidden rounded-md bg-slate-950">
          {summaries.map((group) => (
            <div
              key={group.id}
              style={{ width: `${Math.max(group.percentualEscola, 2)}%` }}
              className={`${GROUP_STYLE[group.id].barColor} transition-all duration-300`}
              title={`${group.nome}: ${group.totalAlunos} alunos (${group.percentualEscola}%)`}
            />
          ))}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {summaries.map((group) => (
            <div
              key={group.id}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <p className={`text-xs font-semibold ${GROUP_STYLE[group.id].accentText}`}>
                  {group.id}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {group.nome.replace(`${group.id} · `, '')}
                </p>
              </div>
              <div className="ml-3 text-right font-mono tabular-nums">
                <p className="text-sm font-semibold text-white">{group.totalAlunos}</p>
                <p className="text-[11px] text-slate-400">{group.percentualEscola}%</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Resumo executivo da IA ou estado de carregamento/erro */}
      {aiError ? (
        <section className="rounded-xl border border-rose-500/40 bg-slate-900 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              <div>
                <h3 className="font-display text-sm font-semibold text-white">
                  Não foi possível concluir a análise automática da Gemini API
                </h3>
                <p className="mt-1 text-sm text-slate-300">{aiError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRetryAutomation}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Tentar novamente
            </button>
          </div>
        </section>
      ) : !automation && isAutomating ? (
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center gap-3">
            <RefreshCw className="h-4 w-4 animate-spin text-sky-400" />
            <div>
              <h3 className="font-display text-sm font-semibold text-white">
                Agente autônomo analisando condições vigentes...
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Classificando prioridades entre G1–G4 e emitindo ofícios de proteção social.
              </p>
            </div>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="h-20 animate-pulse rounded-lg bg-slate-950" />
            <div className="h-20 animate-pulse rounded-lg bg-slate-950" />
          </div>
        </section>
      ) : automation ? (
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <h3 className="font-display text-sm font-semibold text-white">
                Decisão Autônoma Aplicada pela IA
              </h3>
            </div>
            <span className="text-xs text-slate-400">
              {isAutomating
                ? 'Sincronizando atualização periódica...'
                : 'Todos os 4 grupos com protocolo emitido'}
            </span>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
              <p className="text-xs font-medium text-sky-400">
                Leitura dos padrões INEP vigentes
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                {automation.analiseGeral}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
              <p className="text-xs font-medium text-emerald-400">
                Resumo das ações já aplicadas
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                {automation.resumoDecisoesAutonomas}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {/* Cards dos 4 Grupos com border-t-2 colorida */}
      <section className="grid gap-5 lg:grid-cols-2">
        {summaries.map((group) => {
          const style = GROUP_STYLE[group.id];
          const action = automation?.acoesPorGrupo?.[group.id];

          return (
            <article
              key={group.id}
              className={`flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900 p-5 ${style.topBorder}`}
            >
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className={`font-display text-base font-semibold ${style.accentText}`}>
                    {group.nome}
                  </h3>
                  <span className="font-mono text-xs text-slate-300 tabular-nums">
                    {group.totalAlunos} alunos · Risco médio {group.riscoMedioPct}%
                  </span>
                </div>

                <p className="mt-1 text-xs text-slate-400">
                  {action
                    ? `Prioridade ${action.prioridadeExecucao} · Aplicado automaticamente · Freq. média ${group.frequenciaMediaPct}%`
                    : `${group.subtitulo} · Freq. média ${group.frequenciaMediaPct}%`}
                </p>

                <div className="mt-4 space-y-3">
                  <div className="rounded-lg border border-slate-800 bg-slate-950 p-3.5">
                    <p className="text-xs font-medium text-slate-400">
                      Diagnóstico do contexto
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-200">
                      {action
                        ? action.diagnosticoGrupo
                        : `${group.subtitulo}. Gatilhos ativos: ${group.principaisGatilhos.join(' · ')}.`}
                    </p>
                  </div>

                  {action && (
                    <>
                      <div className="rounded-lg border border-slate-800 bg-slate-950 p-3.5">
                        <p className="text-xs font-medium text-emerald-400">
                          Decisão aplicada & política acionada
                        </p>
                        <p className="mt-1 text-sm text-slate-200">
                          {action.decisaoAutonoma}
                        </p>
                        <p className="mt-1.5 text-xs text-slate-400">
                          Rede acionada: {action.politicaPublicaAcionar}
                        </p>
                      </div>

                      <div>
                        <p className="mb-2 text-xs font-medium text-slate-400">
                          Checklist operacional imediato
                        </p>
                        <ul className="space-y-1.5">
                          {action.checklistAcoes.map((item, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2 text-xs leading-relaxed text-slate-300"
                            >
                              <span className={`mt-0.5 font-mono font-semibold ${style.accentText}`}>
                                ✓
                              </span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={() => onInspectGroupStudents(group.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white"
                >
                  Ver alunos do grupo
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  disabled={!action}
                  onClick={() => onOpenDispatch(group.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Abrir ofício automático
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
};
