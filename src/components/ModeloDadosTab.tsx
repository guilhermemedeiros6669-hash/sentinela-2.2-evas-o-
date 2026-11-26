import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { RandomForestMetrics, StudentAssessment } from '../types/school';

interface ModeloDadosTabProps {
  seed: number;
  metrics: RandomForestMetrics;
  students: StudentAssessment[];
  onRetrain: (newSeed: number) => void;
  onSelectStudent: (id: string) => void;
}

export const ModeloDadosTab: React.FC<ModeloDadosTabProps> = ({
  seed,
  metrics,
  students,
  onRetrain,
  onSelectStudent,
}) => {
  const [seedInput, setSeedInput] = useState<number>(seed);
  const [page, setPage] = useState(0);
  const pageSize = 15;
  const maxPage = Math.max(0, Math.ceil(students.length / pageSize) - 1);
  const visibleRows = students.slice(page * pageSize, (page + 1) * pageSize);

  const handleRetrainClick = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    onRetrain(seedInput);
  };

  return (
    <div className="space-y-6">
      {/* Controles do modelo e métricas principais */}
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Desempenho do Random Forest (Split Estratificado 75% / 25%)
            </h2>
            <p className="mt-1 text-xs text-slate-400 tabular-nums">
              Treino: {metrics.trainSize} estudantes · Teste: {metrics.testSize} estudantes · {metrics.treesCount} árvores de decisão
            </p>
          </div>

          <form onSubmit={handleRetrainClick} className="flex items-center gap-2.5">
            <label className="text-xs text-slate-400" htmlFor="seed-input">
              Semente:
            </label>
            <input
              id="seed-input"
              type="number"
              min={1}
              max={999999}
              value={seedInput}
              onChange={(e) => setSeedInput(Number(e.target.value) || 2026)}
              className="w-24 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-white focus:border-sky-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Regerar Amostra e Retreinar
            </button>
          </form>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
            <p className="text-xs text-slate-400">Acurácia (Teste)</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
              {metrics.accuracyPct}%
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
            <p className="text-xs text-slate-400">Precisão</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-sky-400 tabular-nums">
              {metrics.precisionPct}%
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
            <p className="text-xs text-slate-400">Recall (Sensibilidade)</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
              {metrics.recallPct}%
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
            <p className="text-xs text-slate-400">F1-Score</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-amber-400 tabular-nums">
              {metrics.f1ScorePct}%
            </p>
          </div>
        </div>
      </section>

      {/* Importância Global Gini + Matriz de Confusão */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-white">
                Importância Global (Gini) · Sociais INEP vs. Acadêmicas
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Fatores sociais do INEP somam{' '}
                <span className="font-mono font-semibold text-sky-400 tabular-nums">
                  {metrics.socialWeightPct}%
                </span>{' '}
                do poder explicativo contra{' '}
                <span className="font-mono text-slate-300 tabular-nums">
                  {metrics.academicWeightPct}%
                </span>{' '}
                dos indicadores acadêmicos.
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {metrics.featureImportances.map((item) => {
              const isSocial = item.category === 'Social (INEP)';
              return (
                <div key={item.key}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-slate-200">
                      {item.label}{' '}
                      <span className={isSocial ? 'text-sky-400' : 'text-slate-400'}>
                        · {item.category}
                      </span>
                    </span>
                    <span className="font-mono font-semibold text-white tabular-nums">
                      {item.importancePct}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded bg-slate-950">
                    <div
                      style={{ width: `${Math.max(4, item.importancePct * 2.5)}%` }}
                      className={`h-full ${isSocial ? 'bg-sky-400' : 'bg-slate-500'}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 lg:col-span-5">
          <h3 className="font-display text-sm font-semibold text-white">
            Matriz de Confusão (Conjunto de Teste)
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Comparação entre o status observado nos microdados e a previsão do Random Forest.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
              <p className="text-[11px] text-emerald-400">Verdadeiro Negativo (TN)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {metrics.confusionMatrix.tn}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Permanência prevista</p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
              <p className="text-[11px] text-amber-400">Falso Positivo (FP)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {metrics.confusionMatrix.fp}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Alerta preventivo extra</p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
              <p className="text-[11px] text-rose-400">Falso Negativo (FN)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {metrics.confusionMatrix.fn}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Evasão não capturada</p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
              <p className="text-[11px] text-sky-400">Verdadeiro Positivo (TP)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {metrics.confusionMatrix.tp}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Evasão detectada</p>
            </div>
          </div>
        </section>
      </div>

      {/* Prévia tabular dos microdados */}
      <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-3.5">
          <div>
            <h3 className="font-display text-sm font-semibold text-white">
              Prévia Tabular dos Microdados INEP ({students.length} registros)
            </h3>
            <p className="text-xs text-slate-400">
              Clique em um ID para abrir o diagnóstico detalhado do estudante.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="rounded-md border border-slate-800 bg-slate-950 px-3 py-1.5 text-slate-300 hover:text-white disabled:opacity-40"
            >
              Anterior
            </button>
            <span className="font-mono text-slate-400 tabular-nums">
              {page + 1} / {maxPage + 1}
            </span>
            <button
              type="button"
              disabled={page >= maxPage}
              onClick={() => setPage((p) => Math.min(maxPage, p + 1))}
              className="rounded-md border border-slate-800 bg-slate-950 px-3 py-1.5 text-slate-300 hover:text-white disabled:opacity-40"
            >
              Próxima
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-slate-950 text-slate-400">
              <tr className="border-b border-slate-800">
                <th className="px-3.5 py-2.5 font-medium">ID_Aluno</th>
                <th className="px-3 py-2.5 font-medium">Serie_Etapa</th>
                <th className="px-3 py-2.5 text-right font-medium">Idade</th>
                <th className="px-3 py-2.5 text-right font-medium">Freq_%</th>
                <th className="px-3 py-2.5 text-right font-medium">Nota</th>
                <th className="px-3 py-2.5 text-right font-medium">Faltas_Seg</th>
                <th className="px-3 py-2.5 text-right font-medium">Reprov</th>
                <th className="px-3 py-2.5 text-right font-medium">Distorção</th>
                <th className="px-3 py-2.5 text-right font-medium">Noturno</th>
                <th className="px-3 py-2.5 text-right font-medium">INSE</th>
                <th className="px-3 py-2.5 text-right font-medium">Transp</th>
                <th className="px-3 py-2.5 text-right font-medium">Risco RF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 font-mono tabular-nums">
              {visibleRows.map((s) => (
                <tr key={s.ID_Aluno} className="hover:bg-slate-950/60">
                  <td className="px-3.5 py-2">
                    <button
                      type="button"
                      onClick={() => onSelectStudent(s.ID_Aluno)}
                      className="text-sky-400 hover:underline"
                    >
                      {s.ID_Aluno}
                    </button>
                  </td>
                  <td className="px-3 py-2 font-sans text-slate-300">{s.Serie_Etapa}</td>
                  <td className="px-3 py-2 text-right text-slate-300">{s.Idade}</td>
                  <td className="px-3 py-2 text-right text-slate-200">{s.Frequencia_Pct}%</td>
                  <td className="px-3 py-2 text-right text-slate-200">{s.Media_Notas.toFixed(1)}</td>
                  <td className="px-3 py-2 text-right text-slate-300">{s.Faltas_Consecutivas}</td>
                  <td className="px-3 py-2 text-right text-slate-300">{s.Historico_Reprovacoes}</td>
                  <td className="px-3 py-2 text-right text-slate-300">{s.Distorcao_Idade_Serie}</td>
                  <td className="px-3 py-2 text-right text-slate-300">{s.Turno_Noturno}</td>
                  <td className="px-3 py-2 text-right text-sky-400">{s.INSE_Nivel}</td>
                  <td className="px-3 py-2 text-right text-slate-300">{s.Barreira_Transporte}</td>
                  <td className="px-3 py-2 text-right text-white">{s.riscoPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
