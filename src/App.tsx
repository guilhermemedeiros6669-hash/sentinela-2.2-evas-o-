import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BellRing,
  Code2,
  Landmark,
  Layers,
  Menu,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AvaliarAlunoTab } from './components/AvaliarAlunoTab';
import { CodigoColabTab } from './components/CodigoColabTab';
import { DispatchModal } from './components/DispatchModal';
import { GruposAutomacaoTab } from './components/GruposAutomacaoTab';
import { ModeloDadosTab } from './components/ModeloDadosTab';
import { PainelAlunoTab } from './components/PainelAlunoTab';
import { PoliticasPublicasTab } from './components/PoliticasPublicasTab';
import { RelatoriosAlertasTab } from './components/RelatoriosAlertasTab';
import { buildGroupSummaries } from './ml/contextGrouping';
import { generateInepStudentsDataset } from './ml/dataInep';
import { RandomForestDropoutModel } from './ml/randomForest';
import {
  AutomateResponse,
  ContextGroupId,
  GroupSummary,
  NavTabId,
  RandomForestMetrics,
  StudentAssessment,
  StudentRecord,
} from './types/school';

const SYNC_INTERVAL_SECONDS = 120;

const NAV_ITEMS: Array<{
  id: NavTabId;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'grupos',
    label: 'Grupos & Automação IA',
    subtitle: 'Decisões e despachos',
    icon: Layers,
  },
  {
    id: 'relatorios',
    label: 'Relatórios e Alertas',
    subtitle: 'Alertas e documento',
    icon: BellRing,
  },
  {
    id: 'alunos',
    label: 'Painel por Aluno',
    subtitle: 'Prontuário e busca',
    icon: Users,
  },
  {
    id: 'avaliar',
    label: 'Avaliar Aluno',
    subtitle: 'Simular e incluir',
    icon: UserPlus,
  },
  {
    id: 'politicas',
    label: 'Políticas Públicas',
    subtitle: 'Rede intersetorial',
    icon: Landmark,
  },
  {
    id: 'modelo',
    label: 'Modelo e Dados',
    subtitle: 'Random Forest e INEP',
    icon: BarChart3,
  },
  {
    id: 'codigo',
    label: 'Código Python & Colab',
    subtitle: 'Streamlit + ngrok',
    icon: Code2,
  },
];

function computeSchoolSnapshot(seed: number, customStudents: StudentRecord[]) {
  const baseRecords = generateInepStudentsDataset(seed, 260);
  const allRecords = [...baseRecords, ...customStudents];
  const model = new RandomForestDropoutModel(allRecords, seed, 35);
  const assessments: StudentAssessment[] = allRecords.map((rec, idx) =>
    model.assessStudent(rec, idx >= baseRecords.length)
  );
  const summaries = buildGroupSummaries(assessments);
  return {
    model,
    metrics: model.metrics,
    assessments,
    summaries,
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTabId>('grupos');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [seed, setSeed] = useState<number>(2026);
  const [customStudents, setCustomStudents] = useState<StudentRecord[]>([]);

  const snapshot = useMemo(
    () => computeSchoolSnapshot(seed, customStudents),
    [seed, customStudents]
  );

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [groupFilter, setGroupFilter] = useState<'Todos' | ContextGroupId>('Todos');
  const [openDispatchGroupId, setOpenDispatchGroupId] =
    useState<ContextGroupId | null>(null);

  const [automation, setAutomation] = useState<AutomateResponse | null>(null);
  const [isAutomating, setIsAutomating] = useState<boolean>(false);
  const [isUpdatingDispatch, setIsUpdatingDispatch] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [autoSyncEnabled, setAutoSyncEnabled] = useState<boolean>(true);
  const [secondsUntilSync, setSecondsUntilSync] = useState<number>(
    SYNC_INTERVAL_SECONDS
  );

  const requestSeqRef = useRef(0);

  const runAutomation = useCallback(
    async (
      currentAssessments: StudentAssessment[],
      currentSummaries: GroupSummary[],
      currentMetrics: RandomForestMetrics
    ) => {
      const seq = ++requestSeqRef.current;
      setIsAutomating(true);
      setAiError(null);

      const criticalStudents = [...currentAssessments]
        .sort((a, b) => b.riscoPct - a.riscoPct)
        .slice(0, 12)
        .map((s) => ({
          ID_Aluno: s.ID_Aluno,
          Serie_Etapa: s.Serie_Etapa,
          Idade: s.Idade,
          Grupo: s.grupoId,
          Risco_Pct: s.riscoPct,
          Frequencia_Pct: s.Frequencia_Pct,
          Media_Notas: s.Media_Notas,
          Faltas_Consecutivas: s.Faltas_Consecutivas,
          Historico_Reprovacoes: s.Historico_Reprovacoes,
          Distorcao_Idade_Serie: s.Distorcao_Idade_Serie,
          Turno_Noturno: s.Turno_Noturno,
          INSE_Nivel: s.INSE_Nivel,
          Barreira_Transporte: s.Barreira_Transporte,
        }));

      const schoolMetricsPayload = {
        totalEstudantes: currentAssessments.length,
        altoRiscoCount: currentAssessments.filter((s) => s.riscoNivel === 'Alto')
          .length,
        medioRiscoCount: currentAssessments.filter(
          (s) => s.riscoNivel === 'Médio'
        ).length,
        frequenciaMediaPct: Number(
          (
            currentAssessments.reduce((acc, s) => acc + s.Frequencia_Pct, 0) /
            Math.max(1, currentAssessments.length)
          ).toFixed(1)
        ),
        inseVulneravelCount: currentAssessments.filter(
          (s) => s.INSE_Nivel <= 2
        ).length,
        turnoNoturnoCount: currentAssessments.filter(
          (s) => s.Turno_Noturno === 1
        ).length,
        barreiraTransporteCount: currentAssessments.filter(
          (s) => s.Barreira_Transporte >= 1
        ).length,
        acuraciaModeloPct: currentMetrics.accuracyPct,
        pesoSocialInepPct: currentMetrics.socialWeightPct,
      };

      try {
        const res = await fetch('/api/ai/automate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            metrics: schoolMetricsPayload,
            groupSummaries: currentSummaries,
            criticalStudents,
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (seq !== requestSeqRef.current) return;

        if (!res.ok) {
          throw new Error(
            typeof data?.error === 'string'
              ? data.error
              : `Erro HTTP ${res.status} ao executar automação da IA.`
          );
        }

        setAutomation(data as AutomateResponse);
        setSecondsUntilSync(SYNC_INTERVAL_SECONDS);
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        setAiError(
          err instanceof Error
            ? err.message
            : 'Falha de comunicação com o servidor de automação.'
        );
      } finally {
        if (seq === requestSeqRef.current) {
          setIsAutomating(false);
        }
      }
    },
    []
  );

  // Zero-touch automático na inicialização e quando base/semente/alunos mudam
  useEffect(() => {
    runAutomation(snapshot.assessments, snapshot.summaries, snapshot.metrics);
  }, [snapshot, runAutomation]);

  // Atualização periódica automática garantindo que a IA reflita as condições vigentes
  useEffect(() => {
    if (!autoSyncEnabled) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setSecondsUntilSync((prev) => {
        if (prev <= 1) {
          if (!isAutomating) {
            runAutomation(
              snapshot.assessments,
              snapshot.summaries,
              snapshot.metrics
            );
          }
          return SYNC_INTERVAL_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [autoSyncEnabled, isAutomating, snapshot, runAutomation]);

  const handleRefreshDispatch = async (groupId: ContextGroupId) => {
    const groupSummary = snapshot.summaries.find((g) => g.id === groupId);
    if (!groupSummary) return;

    const studentsSample = snapshot.assessments
      .filter((s) => s.grupoId === groupId)
      .sort((a, b) => b.riscoPct - a.riscoPct)
      .slice(0, 10)
      .map((s) => ({
        ID_Aluno: s.ID_Aluno,
        Serie_Etapa: s.Serie_Etapa,
        Risco_Pct: s.riscoPct,
        Frequencia_Pct: s.Frequencia_Pct,
        Faltas_Consecutivas: s.Faltas_Consecutivas,
        INSE_Nivel: s.INSE_Nivel,
        Turno_Noturno: s.Turno_Noturno,
        Barreira_Transporte: s.Barreira_Transporte,
        Distorcao_Idade_Serie: s.Distorcao_Idade_Serie,
      }));

    setIsUpdatingDispatch(true);
    try {
      const res = await fetch('/api/ai/dispatch-group', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupSummary,
          studentsSample,
          metrics: {
            totalEstudantes: snapshot.assessments.length,
            acuraciaModeloPct: snapshot.metrics.accuracyPct,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof data?.error === 'string'
            ? data.error
            : 'Não foi possível atualizar o despacho deste grupo.'
        );
      }

      setAutomation((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          atualizadoEm: new Date().toISOString(),
          acoesPorGrupo: {
            ...prev.acoesPorGrupo,
            [groupId]: {
              ...prev.acoesPorGrupo[groupId],
              prioridadeExecucao: data.prioridadeExecucao,
              decisaoAutonoma: data.decisaoAutonoma,
              acaoPrincipal: data.acaoPrincipal,
              checklistAcoes: data.checklistAcoes,
              despachoAutomatico: data.despachoAutomatico,
            },
          },
        };
      });
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Erro ao atualizar despacho.'
      );
    } finally {
      setIsUpdatingDispatch(false);
    }
  };

  const handleSelectStudentAndNavigate = (studentId: string) => {
    setSelectedStudentId(studentId);
    setGroupFilter('Todos');
    setActiveTab('alunos');
  };

  const handleInspectGroupStudents = (groupId: ContextGroupId) => {
    setGroupFilter(groupId);
    const firstInGroup = snapshot.assessments.find((s) => s.grupoId === groupId);
    if (firstInGroup) setSelectedStudentId(firstInGroup.ID_Aluno);
    setActiveTab('alunos');
  };

  const handleRetrain = (newSeed: number) => {
    setCustomStudents([]);
    setSelectedStudentId(null);
    setSeed(newSeed);
  };

  const handleAddStudent = (newStudent: StudentRecord) => {
    setCustomStudents((prev) => [...prev, newStudent]);
    setSelectedStudentId(newStudent.ID_Aluno);
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  const lastUpdatedText = automation?.atualizadoEm
    ? new Date(automation.atualizadoEm).toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  const dispatchModalSummary = openDispatchGroupId
    ? snapshot.summaries.find((g) => g.id === openDispatchGroupId) ?? null
    : null;
  const dispatchModalAction =
    openDispatchGroupId && automation?.acoesPorGrupo
      ? automation.acoesPorGrupo[openDispatchGroupId] ?? null
      : null;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center gap-2.5 border-b border-slate-800 px-5 py-4">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-white">
              Sentinela Escolar
            </p>
            <p className="truncate text-[11px] text-slate-400">
              Alerta Precoce · INEP
            </p>
          </div>
        </div>

        <nav className="space-y-1 p-3" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                  isActive
                    ? 'bg-sky-500/12 text-sky-400'
                    : 'text-slate-300 hover:bg-slate-950 hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-sky-400' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">{item.label}</p>
                  <p className="truncate text-[11px] text-slate-400">
                    {item.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-800 p-4 text-xs text-slate-400">
        <p className="font-medium text-slate-300">Atualização periódica da IA</p>
        <p className="mt-1 tabular-nums">
          {autoSyncEnabled
            ? `Próxima verificação em ${secondsUntilSync}s`
            : 'Sincronização periódica pausada'}
        </p>
        <button
          type="button"
          onClick={() => setAutoSyncEnabled((v) => !v)}
          className="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-white"
        >
          {autoSyncEnabled ? (
            <>
              <Pause className="h-3 w-3" />
              Pausar ciclo automático
            </>
          ) : (
            <>
              <Play className="h-3 w-3" />
              Retomar ciclo automático
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 lg:flex">
      {/* Sidebar Desktop */}
      <aside className="no-print hidden w-64 shrink-0 border-r border-slate-800 bg-slate-900 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Drawer Mobile */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/80"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 w-72 border-r border-slate-800 bg-slate-900">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-3.5 right-3 rounded-lg p-1.5 text-slate-400 hover:text-white"
              aria-label="Fechar menu"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Área Principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-800 bg-slate-900 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-800 bg-slate-950 p-2 text-slate-300 hover:text-white lg:hidden"
              aria-label="Abrir menu de navegação"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-bold text-white sm:text-lg">
                {activeNav.label}
              </h1>
              <p className="truncate text-xs text-slate-400">
                Coordenação Pedagógica ·{' '}
                {lastUpdatedText
                  ? `IA sincronizada às ${lastUpdatedText}`
                  : isAutomating
                    ? 'Sincronizando com condições vigentes...'
                    : 'Aguardando sincronização'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isAutomating}
            onClick={() =>
              runAutomation(
                snapshot.assessments,
                snapshot.summaries,
                snapshot.metrics
              )
            }
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 whitespace-nowrap transition-colors hover:bg-sky-400 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isAutomating ? 'animate-spin' : ''}`}
            />
            {isAutomating ? 'Atualizando IA...' : 'Atualizar análise'}
          </button>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {activeTab === 'grupos' && (
            <GruposAutomacaoTab
              summaries={snapshot.summaries}
              metrics={snapshot.metrics}
              automation={automation}
              isAutomating={isAutomating}
              aiError={aiError}
              onRetryAutomation={() =>
                runAutomation(
                  snapshot.assessments,
                  snapshot.summaries,
                  snapshot.metrics
                )
              }
              onInspectGroupStudents={handleInspectGroupStudents}
              onOpenDispatch={(groupId) => setOpenDispatchGroupId(groupId)}
            />
          )}

          {activeTab === 'relatorios' && (
            <RelatoriosAlertasTab
              automation={automation}
              isAutomating={isAutomating}
              onSelectStudent={handleSelectStudentAndNavigate}
              onRetryAutomation={() =>
                runAutomation(
                  snapshot.assessments,
                  snapshot.summaries,
                  snapshot.metrics
                )
              }
            />
          )}

          {activeTab === 'alunos' && (
            <PainelAlunoTab
              students={snapshot.assessments}
              selectedStudentId={selectedStudentId}
              groupFilter={groupFilter}
              onGroupFilterChange={setGroupFilter}
              onSelectStudent={(id) => setSelectedStudentId(id)}
              onGoToPolicies={() => setActiveTab('politicas')}
            />
          )}

          {activeTab === 'avaliar' && (
            <AvaliarAlunoTab
              model={snapshot.model}
              nextStudentNumber={snapshot.assessments.length + 1}
              onAddStudent={handleAddStudent}
            />
          )}

          {activeTab === 'politicas' && (
            <PoliticasPublicasTab
              students={snapshot.assessments}
              onSelectStudent={handleSelectStudentAndNavigate}
            />
          )}

          {activeTab === 'modelo' && (
            <ModeloDadosTab
              seed={seed}
              metrics={snapshot.metrics}
              students={snapshot.assessments}
              onRetrain={handleRetrain}
              onSelectStudent={handleSelectStudentAndNavigate}
            />
          )}

          {activeTab === 'codigo' && <CodigoColabTab />}
        </main>
      </div>

      {openDispatchGroupId && dispatchModalSummary && dispatchModalAction && (
        <DispatchModal
          groupId={openDispatchGroupId}
          summary={dispatchModalSummary}
          action={dispatchModalAction}
          isUpdating={isUpdatingDispatch}
          onRefreshDispatch={handleRefreshDispatch}
          onClose={() => setOpenDispatchGroupId(null)}
        />
      )}
    </div>
  );
}
