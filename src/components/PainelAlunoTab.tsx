import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ArrowRight,
  Download,
  Search,
  X,
} from 'lucide-react';
import {
  ContextGroupId,
  RiskLevel,
  StudentAssessment,
} from '../types/school';

interface PainelAlunoTabProps {
  students: StudentAssessment[];
  selectedStudentId: string | null;
  groupFilter: 'Todos' | ContextGroupId;
  onGroupFilterChange: (group: 'Todos' | ContextGroupId) => void;
  onSelectStudent: (id: string) => void;
  onGoToPolicies: () => void;
}

type SortField = 'riscoPct' | 'Frequencia_Pct' | 'Media_Notas' | 'Faltas_Consecutivas' | 'ID_Aluno';

const RISK_TEXT: Record<RiskLevel, string> = {
  Alto: 'text-rose-400',
  Médio: 'text-amber-400',
  Baixo: 'text-emerald-400',
};

const GROUP_TEXT: Record<ContextGroupId, string> = {
  G1: 'text-amber-400',
  G2: 'text-rose-400',
  G3: 'text-sky-400',
  G4: 'text-emerald-400',
};

export const PainelAlunoTab: React.FC<PainelAlunoTabProps> = ({
  students,
  selectedStudentId,
  groupFilter,
  onGroupFilterChange,
  onSelectStudent,
  onGoToPolicies,
}) => {
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'Todos' | RiskLevel>('Todos');
  const [shiftFilter, setShiftFilter] = useState<'Todos' | 'Noturno' | 'Diurno'>('Todos');
  const [inepMarker, setInepMarker] = useState<
    'Todos' | 'INSE_Baixo' | 'Transporte' | 'Distorcao'
  >('Todos');
  const [sortField, setSortField] = useState<SortField>('riscoPct');
  const [sortAsc, setSortAsc] = useState(false);

  const kpis = useMemo(() => {
    const total = students.length || 1;
    const altoRisco = students.filter((s) => s.riscoNivel === 'Alto').length;
    const freqMedia = (
      students.reduce((acc, s) => acc + s.Frequencia_Pct, 0) / total
    ).toFixed(1);
    const inseBaixo = students.filter((s) => s.INSE_Nivel <= 2).length;
    return {
      total: students.length,
      altoRisco,
      freqMedia,
      inseBaixo,
    };
  }, [students]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter((s) => {
        if (
          q &&
          !s.ID_Aluno.toLowerCase().includes(q) &&
          !s.Serie_Etapa.toLowerCase().includes(q)
        ) {
          return false;
        }
        if (riskFilter !== 'Todos' && s.riscoNivel !== riskFilter) return false;
        if (groupFilter !== 'Todos' && s.grupoId !== groupFilter) return false;
        if (shiftFilter === 'Noturno' && s.Turno_Noturno !== 1) return false;
        if (shiftFilter === 'Diurno' && s.Turno_Noturno !== 0) return false;
        if (inepMarker === 'INSE_Baixo' && s.INSE_Nivel > 2) return false;
        if (inepMarker === 'Transporte' && s.Barreira_Transporte < 1) return false;
        if (inepMarker === 'Distorcao' && s.Distorcao_Idade_Serie < 2) return false;
        return true;
      })
      .sort((a, b) => {
        const valA = a[sortField];
        const valB = b[sortField];
        if (typeof valA === 'string' && typeof valB === 'string') {
          return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
        }
        return sortAsc
          ? Number(valA) - Number(valB)
          : Number(valB) - Number(valA);
      });
  }, [
    students,
    search,
    riskFilter,
    groupFilter,
    shiftFilter,
    inepMarker,
    sortField,
    sortAsc,
  ]);

  const selectedStudent = useMemo(() => {
    if (selectedStudentId) {
      const found = students.find((s) => s.ID_Aluno === selectedStudentId);
      if (found) return found;
    }
    return filtered[0] ?? students[0] ?? null;
  }, [students, filtered, selectedStudentId]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'ID_Aluno',
      'Serie_Etapa',
      'Idade',
      'Grupo',
      'Risco_Pct',
      'Risco_Nivel',
      'Frequencia_Pct',
      'Media_Notas',
      'Faltas_Consecutivas',
      'Historico_Reprovacoes',
      'Distorcao_Idade_Serie',
      'Turno_Noturno',
      'INSE_Nivel',
      'Barreira_Transporte',
    ];
    const rows = filtered.map((s) => [
      s.ID_Aluno,
      s.Serie_Etapa,
      s.Idade,
      s.grupoId,
      s.riscoPct,
      s.riscoNivel,
      s.Frequencia_Pct,
      s.Media_Notas,
      s.Faltas_Consecutivas,
      s.Historico_Reprovacoes,
      s.Distorcao_Idade_Serie,
      s.Turno_Noturno,
      s.INSE_Nivel,
      s.Barreira_Transporte,
    ]);
    const csv =
      '\uFEFF' +
      [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sentinela_estudantes_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* KPIs gerais limpos */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs text-slate-400">Estudantes acompanhados</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
            {kpis.total}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs text-slate-400">Alto risco vigente (≥ 65%)</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-rose-400 tabular-nums">
            {kpis.altoRisco}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs text-slate-400">Frequência média da escola</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-sky-400 tabular-nums">
            {kpis.freqMedia}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs text-slate-400">Vulnerabilidade INSE I–II</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-amber-400 tabular-nums">
            {kpis.inseBaixo}
          </p>
        </div>
      </section>

      {/* Barra de busca e filtros */}
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <div className="relative xl:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por ID (ex: EST-0014) ou série..."
              className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2 pr-8 pl-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                aria-label="Limpar busca"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value as 'Todos' | RiskLevel)}
            aria-label="Filtrar por nível de risco"
            className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
          >
            <option value="Todos">Risco: Todos</option>
            <option value="Alto">Risco Alto</option>
            <option value="Médio">Risco Médio</option>
            <option value="Baixo">Risco Baixo</option>
          </select>

          <select
            value={groupFilter}
            onChange={(e) =>
              onGroupFilterChange(e.target.value as 'Todos' | ContextGroupId)
            }
            aria-label="Filtrar por grupo de contexto"
            className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
          >
            <option value="Todos">Grupo: Todos (G1–G4)</option>
            <option value="G1">G1 · Social / Noturno</option>
            <option value="G2">G2 · Busca Ativa / Transp.</option>
            <option value="G3">G3 · Recomposição / Fluxo</option>
            <option value="G4">G4 · Preventivo</option>
          </select>

          <select
            value={shiftFilter}
            onChange={(e) =>
              setShiftFilter(e.target.value as 'Todos' | 'Noturno' | 'Diurno')
            }
            aria-label="Filtrar por turno"
            className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
          >
            <option value="Todos">Turno: Todos</option>
            <option value="Noturno">Somente Noturno</option>
            <option value="Diurno">Somente Diurno</option>
          </select>

          <div className="flex items-center gap-2">
            <select
              value={inepMarker}
              onChange={(e) =>
                setInepMarker(
                  e.target.value as
                    | 'Todos'
                    | 'INSE_Baixo'
                    | 'Transporte'
                    | 'Distorcao'
                )
              }
              aria-label="Filtrar por marcador INEP"
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
            >
              <option value="Todos">Marcador INEP: Todos</option>
              <option value="INSE_Baixo">INSE I–II</option>
              <option value="Transporte">Barreira Transporte</option>
              <option value="Distorcao">Distorção ≥ 2 anos</option>
            </select>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white"
              title="Exportar lista filtrada em CSV"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
          </div>
        </div>
      </section>

      {/* Tabela + Painel lateral de explicabilidade */}
      <div className="grid gap-5 xl:grid-cols-12">
        <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900 xl:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
            <h2 className="font-display text-sm font-semibold text-white">
              Lista de Estudantes ({filtered.length})
            </h2>
            <span className="text-xs text-slate-400">
              Clique em uma linha para inspecionar fatores e plano
            </span>
          </div>

          <div className="max-h-[580px] overflow-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 bg-slate-950 text-slate-400">
                <tr className="border-b border-slate-800">
                  <th className="px-3.5 py-2.5 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('ID_Aluno')}
                      className="inline-flex items-center gap-1 hover:text-white"
                    >
                      Aluno
                      <ArrowDownUp className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 font-medium">Etapa</th>
                  <th className="px-3 py-2.5 font-medium">Grupo</th>
                  <th className="px-3 py-2.5 text-right font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('riscoPct')}
                      className="inline-flex items-center gap-1 hover:text-white"
                    >
                      Risco RF
                      <ArrowDownUp className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-right font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('Frequencia_Pct')}
                      className="inline-flex items-center gap-1 hover:text-white"
                    >
                      Freq.
                      <ArrowDownUp className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-right font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('Media_Notas')}
                      className="inline-flex items-center gap-1 hover:text-white"
                    >
                      Nota
                      <ArrowDownUp className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-right font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('Faltas_Consecutivas')}
                      className="inline-flex items-center gap-1 hover:text-white"
                    >
                      Faltas
                      <ArrowDownUp className="h-3 w-3" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      Nenhum estudante corresponde aos filtros selecionados.
                    </td>
                  </tr>
                ) : (
                  filtered.map((s) => {
                    const isSelected = selectedStudent?.ID_Aluno === s.ID_Aluno;
                    return (
                      <tr
                        key={s.ID_Aluno}
                        onClick={() => onSelectStudent(s.ID_Aluno)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-sky-500/10'
                            : 'hover:bg-slate-950/70'
                        }`}
                      >
                        <td className="px-3.5 py-2.5 font-mono font-medium text-white">
                          {s.ID_Aluno}
                        </td>
                        <td className="px-3 py-2.5 text-slate-300">
                          {s.Serie_Etapa}
                          {s.Turno_Noturno === 1 ? ' · Noite' : ''}
                        </td>
                        <td className={`px-3 py-2.5 font-mono font-semibold ${GROUP_TEXT[s.grupoId]}`}>
                          {s.grupoId}
                        </td>
                        <td
                          className={`px-3 py-2.5 text-right font-mono font-semibold tabular-nums ${RISK_TEXT[s.riscoNivel]}`}
                        >
                          {s.riscoPct}% · {s.riscoNivel}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-slate-200 tabular-nums">
                          {s.Frequencia_Pct}%
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-slate-200 tabular-nums">
                          {s.Media_Notas.toFixed(1)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-slate-300 tabular-nums">
                          {s.Faltas_Consecutivas}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Painel lateral detalhado */}
        <aside className="rounded-xl border border-slate-800 bg-slate-900 p-5 xl:col-span-5">
          {!selectedStudent ? (
            <p className="text-sm text-slate-400">
              Selecione um estudante na tabela ao lado para ver a explicação detalhada do risco.
            </p>
          ) : (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <p className="text-xs text-slate-400">
                    {selectedStudent.Serie_Etapa} · {selectedStudent.Idade} anos ·{' '}
                    {selectedStudent.Turno_Noturno === 1 ? 'Turno Noturno' : 'Turno Diurno'}
                  </p>
                  <h3 className="mt-1 font-mono text-lg font-semibold text-white">
                    {selectedStudent.ID_Aluno}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    {selectedStudent.grupoMotivo}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`font-mono text-2xl font-bold tabular-nums ${RISK_TEXT[selectedStudent.riscoNivel]}`}>
                    {selectedStudent.riscoPct}%
                  </p>
                  <p className="text-xs text-slate-400">
                    Risco {selectedStudent.riscoNivel} · {selectedStudent.grupoId}
                  </p>
                </div>
              </div>

              {/* Atribuição local das 8 variáveis */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <h4 className="font-display text-xs font-semibold text-white">
                    Por que o modelo calculou este risco (8 variáveis)
                  </h4>
                  <span className="text-[11px] text-slate-400">
                    Impacto local vs. média
                  </span>
                </div>

                <div className="space-y-2">
                  {selectedStudent.contribuicoes.map((c) => {
                    const widthPct = Math.min(100, Math.abs(c.impactPct) * 3.5);
                    const isRisk = c.direction === 'risco';
                    const isProt = c.direction === 'protecao';
                    return (
                      <div
                        key={c.key}
                        className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-200">
                            {c.label}{' '}
                            <span
                              className={
                                c.category === 'Social (INEP)'
                                  ? 'text-sky-400'
                                  : 'text-slate-400'
                              }
                            >
                              · {c.category === 'Social (INEP)' ? 'Social INEP' : 'Acadêmica'}
                            </span>
                          </span>
                          <span className="font-mono text-slate-300 tabular-nums">
                            {c.rawValue} ({c.impactPct > 0 ? `+${c.impactPct}%` : `${c.impactPct}%`})
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded bg-slate-900">
                          <div
                            style={{ width: `${Math.max(4, widthPct)}%` }}
                            className={`h-full ${
                              isRisk
                                ? 'bg-rose-500'
                                : isProt
                                  ? 'bg-emerald-500'
                                  : 'bg-slate-600'
                            }`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Plano individualizado */}
              <div>
                <h4 className="mb-2.5 font-display text-xs font-semibold text-white">
                  Plano de intervenção individualizado
                </h4>
                <div className="space-y-2.5">
                  {selectedStudent.planoIndividualizado.map((step, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-slate-800 bg-slate-950 p-3"
                    >
                      <p className="text-[11px] font-medium text-sky-400">
                        {step.eixo} · {step.politicaSugerida}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-white">
                        {step.titulo}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {step.descricao}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={onGoToPolicies}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400"
              >
                Abrir catálogo de políticas públicas aplicáveis
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
