import React, { useMemo, useState } from 'react';
import { PlusCircle, Sparkles } from 'lucide-react';
import { STUDENT_PRESETS } from '../ml/dataInep';
import { RandomForestDropoutModel } from '../ml/randomForest';
import {
  SerieEtapa,
  StudentFeatures,
  StudentRecord,
} from '../types/school';

interface AvaliarAlunoTabProps {
  model: RandomForestDropoutModel;
  nextStudentNumber: number;
  onAddStudent: (student: StudentRecord) => void;
}

const SERIES: SerieEtapa[] = [
  '9º Ano EF',
  '1ª Série EM',
  '2ª Série EM',
  '3ª Série EM',
];

export const AvaliarAlunoTab: React.FC<AvaliarAlunoTabProps> = ({
  model,
  nextStudentNumber,
  onAddStudent,
}) => {
  const [serie, setSerie] = useState<SerieEtapa>('1ª Série EM');
  const [idade, setIdade] = useState<number>(16);
  const [features, setFeatures] = useState<StudentFeatures>(
    STUDENT_PRESETS[0].features
  );
  const [addedMessage, setAddedMessage] = useState<string | null>(null);

  const previewRecord: StudentRecord = useMemo(
    () => ({
      ID_Aluno: `EST-${String(nextStudentNumber).padStart(4, '0')}`,
      Serie_Etapa: serie,
      Idade: idade,
      ...features,
      Status_Evasao: 0,
    }),
    [nextStudentNumber, serie, idade, features]
  );

  const liveAssessment = useMemo(
    () => model.assessStudent(previewRecord, true),
    [model, previewRecord]
  );

  const applyPreset = (presetId: string) => {
    const preset = STUDENT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSerie(preset.serie);
    setIdade(preset.idade);
    setFeatures({ ...preset.features });
    setAddedMessage(null);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const statusPredicted: 0 | 1 = liveAssessment.riscoPct >= 50 ? 1 : 0;
    onAddStudent({
      ...previewRecord,
      Status_Evasao: statusPredicted,
    });
    setAddedMessage(
      `Estudante ${previewRecord.ID_Aluno} adicionado no grupo ${liveAssessment.grupoId}. A IA autônoma já está atualizando alertas e despachos.`
    );
  };

  const riskColor =
    liveAssessment.riscoNivel === 'Alto'
      ? 'text-rose-400'
      : liveAssessment.riscoNivel === 'Médio'
        ? 'text-amber-400'
        : 'text-emerald-400';

  return (
    <div className="space-y-6">
      {/* Presets rápidos didáticos */}
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="font-display text-sm font-semibold text-white">
          Perfis rápidos para simulação imediata
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Selecione um perfil típico da rede pública para preencher os dados ou ajuste livremente os campos abaixo.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STUDENT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className="rounded-lg border border-slate-800 bg-slate-950 p-3.5 text-left transition-colors hover:border-sky-500/60"
            >
              <p className="text-xs font-semibold text-sky-400">{preset.nome}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                {preset.descricao}
              </p>
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Formulário dividido em Acadêmicos e Sociais INEP */}
        <form
          onSubmit={handleAdd}
          className="space-y-5 rounded-xl border border-slate-800 bg-slate-900 p-5 xl:col-span-7"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Série / Etapa de Ensino
              </label>
              <select
                value={serie}
                onChange={(e) => setSerie(e.target.value as SerieEtapa)}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
              >
                {SERIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Idade do estudante
              </label>
              <input
                type="number"
                min={12}
                max={24}
                value={idade}
                onChange={(e) => setIdade(Number(e.target.value) || 15)}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4">
            <h3 className="mb-3 font-display text-xs font-semibold text-slate-200">
              1. Indicadores Acadêmicos
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <label className="text-slate-300">Frequência Escolar (%)</label>
                  <span className="font-mono text-white tabular-nums">
                    {features.Frequencia_Pct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={100}
                  step={0.5}
                  value={features.Frequencia_Pct}
                  onChange={(e) =>
                    setFeatures((prev) => ({
                      ...prev,
                      Frequencia_Pct: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-sky-500"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <label className="text-slate-300">Média Geral de Notas</label>
                  <span className="font-mono text-white tabular-nums">
                    {features.Media_Notas.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.1}
                  value={features.Media_Notas}
                  onChange={(e) =>
                    setFeatures((prev) => ({
                      ...prev,
                      Media_Notas: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-sky-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-slate-300">
                  Faltas Consecutivas (dias)
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={features.Faltas_Consecutivas}
                  onChange={(e) =>
                    setFeatures((prev) => ({
                      ...prev,
                      Faltas_Consecutivas: Math.max(0, Math.min(30, Number(e.target.value) || 0)),
                    }))
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-slate-300">
                  Histórico de Reprovações
                </label>
                <select
                  value={features.Historico_Reprovacoes}
                  onChange={(e) =>
                    setFeatures((prev) => ({
                      ...prev,
                      Historico_Reprovacoes: Number(e.target.value),
                    }))
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                >
                  <option value={0}>0 reprovações</option>
                  <option value={1}>1 reprovação</option>
                  <option value={2}>2 reprovações</option>
                  <option value={3}>3+ reprovações</option>
                </select>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4">
            <h3 className="mb-3 font-display text-xs font-semibold text-sky-400">
              2. Fatores Sociais (Microdados INEP)
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs text-slate-300">
                  Distorção Idade-Série (anos)
                </label>
                <select
                  value={features.Distorcao_Idade_Serie}
                  onChange={(e) =>
                    setFeatures((prev) => ({
                      ...prev,
                      Distorcao_Idade_Serie: Number(e.target.value),
                    }))
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                >
                  <option value={0}>0 anos (adequada)</option>
                  <option value={1}>1 ano</option>
                  <option value={2}>2 anos</option>
                  <option value={3}>3 anos</option>
                  <option value={4}>4+ anos</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-slate-300">
                  Turno de Matrícula
                </label>
                <select
                  value={features.Turno_Noturno}
                  onChange={(e) =>
                    setFeatures((prev) => ({
                      ...prev,
                      Turno_Noturno: Number(e.target.value) as 0 | 1,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                >
                  <option value={0}>Diurno (0)</option>
                  <option value={1}>Noturno (1)</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-slate-300">
                  Nível Socioeconômico (INSE 1 a 7)
                </label>
                <select
                  value={features.INSE_Nivel}
                  onChange={(e) =>
                    setFeatures((prev) => ({
                      ...prev,
                      INSE_Nivel: Number(e.target.value),
                    }))
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Nível {lvl} {lvl <= 2 ? '(Vulnerabilidade Alta)' : lvl <= 4 ? '(Médio)' : '(Mais Alto)'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-slate-300">
                  Barreira de Transporte Escolar
                </label>
                <select
                  value={features.Barreira_Transporte}
                  onChange={(e) =>
                    setFeatures((prev) => ({
                      ...prev,
                      Barreira_Transporte: Number(e.target.value) as 0 | 1 | 2,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                >
                  <option value={0}>0 — Regular / sem barreira</option>
                  <option value={1}>1 — Rota parcial / irregular</option>
                  <option value={2}>2 — Barreira crítica</option>
                </select>
              </div>
            </div>
          </div>

          {addedMessage && (
            <div className="rounded-lg border border-emerald-500/40 bg-slate-950 px-4 py-3 text-xs text-emerald-300">
              {addedMessage}
            </div>
          )}

          <div className="flex justify-end border-t border-slate-800 pt-4">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400"
            >
              <PlusCircle className="h-4 w-4" />
              Adicionar estudante à base e acionar IA
            </button>
          </div>
        </form>

        {/* Resultado ao vivo Random Forest */}
        <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-5 xl:col-span-5">
          <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-medium text-sky-400">
                <Sparkles className="h-3.5 w-3.5" />
                Avaliação ao vivo · {previewRecord.ID_Aluno}
              </p>
              <h3 className="mt-1 font-display text-base font-semibold text-white">
                Diagnóstico Random Forest
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {liveAssessment.grupoMotivo}
              </p>
            </div>
            <div className="text-right">
              <p className={`font-mono text-3xl font-bold tabular-nums ${riskColor}`}>
                {liveAssessment.riscoPct}%
              </p>
              <p className="text-xs text-slate-400">
                Risco {liveAssessment.riscoNivel} · Grupo {liveAssessment.grupoId}
              </p>
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-semibold text-white">
              Contribuição de cada variável no caso
            </h4>
            <div className="space-y-2">
              {liveAssessment.contribuicoes.slice(0, 6).map((c) => (
                <div
                  key={c.key}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs"
                >
                  <span className="text-slate-200">{c.label}</span>
                  <span
                    className={`font-mono tabular-nums ${
                      c.direction === 'risco'
                        ? 'text-rose-400'
                        : c.direction === 'protecao'
                          ? 'text-emerald-400'
                          : 'text-slate-400'
                    }`}
                  >
                    {c.rawValue} ({c.impactPct > 0 ? `+${c.impactPct}%` : `${c.impactPct}%`})
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-semibold text-white">
              Intervenções recomendadas
            </h4>
            <div className="space-y-2">
              {liveAssessment.planoIndividualizado.map((step, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs"
                >
                  <p className="font-medium text-sky-400">
                    {step.eixo} · {step.politicaSugerida}
                  </p>
                  <p className="mt-1 font-medium text-white">{step.titulo}</p>
                  <p className="mt-0.5 text-slate-400">{step.descricao}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
