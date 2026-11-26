export type SerieEtapa =
  | '9º Ano EF'
  | '1ª Série EM'
  | '2ª Série EM'
  | '3ª Série EM';

export type ContextGroupId = 'G1' | 'G2' | 'G3' | 'G4';

export type RiskLevel = 'Alto' | 'Médio' | 'Baixo';

export type FeatureKey =
  | 'Frequencia_Pct'
  | 'Media_Notas'
  | 'Faltas_Consecutivas'
  | 'Historico_Reprovacoes'
  | 'Distorcao_Idade_Serie'
  | 'Turno_Noturno'
  | 'INSE_Nivel'
  | 'Barreira_Transporte';

export interface StudentFeatures {
  Frequencia_Pct: number;
  Media_Notas: number;
  Faltas_Consecutivas: number;
  Historico_Reprovacoes: number;
  Distorcao_Idade_Serie: number;
  Turno_Noturno: 0 | 1;
  INSE_Nivel: number; // 1 a 7
  Barreira_Transporte: 0 | 1 | 2; // 0 = regular, 1 = rota parcial, 2 = barreira crítica
}

export interface StudentRecord extends StudentFeatures {
  ID_Aluno: string;
  Serie_Etapa: SerieEtapa;
  Idade: number;
  Status_Evasao: 0 | 1;
}

export interface LocalFeatureContribution {
  key: FeatureKey;
  label: string;
  category: 'Acadêmica' | 'Social (INEP)';
  rawValue: string;
  impactPct: number; // positive increases risk, negative reduces risk
  direction: 'risco' | 'protecao' | 'neutro';
}

export interface InterventionStep {
  eixo: 'Pedagógico' | 'Proteção Social' | 'Busca Ativa' | 'Vínculo';
  titulo: string;
  descricao: string;
  politicaSugerida: string;
}

export interface StudentAssessment extends StudentRecord {
  riscoPct: number;
  riscoNivel: RiskLevel;
  grupoId: ContextGroupId;
  grupoMotivo: string;
  contribuicoes: LocalFeatureContribution[];
  planoIndividualizado: InterventionStep[];
  adicionadoManualmente?: boolean;
}

export interface FeatureImportanceItem {
  key: FeatureKey;
  label: string;
  category: 'Acadêmica' | 'Social (INEP)';
  importancePct: number;
}

export interface ConfusionMatrix {
  tp: number;
  fp: number;
  fn: number;
  tn: number;
}

export interface RandomForestMetrics {
  accuracyPct: number;
  precisionPct: number;
  recallPct: number;
  f1ScorePct: number;
  trainSize: number;
  testSize: number;
  totalStudents: number;
  treesCount: number;
  confusionMatrix: ConfusionMatrix;
  featureImportances: FeatureImportanceItem[];
  socialWeightPct: number;
  academicWeightPct: number;
}

export interface GroupDefinition {
  id: ContextGroupId;
  nome: string;
  subtitulo: string;
  corToken: 'amber' | 'rose' | 'sky' | 'emerald';
  focoPoliticas: string[];
  criterioPrincipal: string;
}

export interface GroupSummary {
  id: ContextGroupId;
  nome: string;
  subtitulo: string;
  totalAlunos: number;
  percentualEscola: number;
  riscoMedioPct: number;
  altoRiscoCount: number;
  frequenciaMediaPct: number;
  inseMedio: number;
  turnoNoturnoCount: number;
  barreiraTransporteCount: number;
  distorcaoAltaCount: number;
  principaisGatilhos: string[];
  politicasFoco: string[];
}

export type AlertSeverity = 'Crítico' | 'Alto' | 'Moderado';

export interface AlertItem {
  titulo: string;
  severidade: AlertSeverity;
  grupoId: ContextGroupId;
  alunosAfetados: string[];
  acaoImediata: string;
  decisaoTomada: string;
  protocoloAcionado: string;
  prazo: string;
}

export interface DispatchDocument {
  tituloDocumento: string;
  destinatario: string;
  resumoNecessidade: string;
  corpoOficio: string;
  passosExecucao: string[];
}

export interface GroupAction {
  prioridadeExecucao: 'Imediata' | 'Curto Prazo' | 'Preventiva';
  criterioDecisao: string;
  decisaoAutonoma: string;
  diagnosticoGrupo: string;
  acaoPrincipal: string;
  acaoPedagogica: string;
  politicaPublicaAcionar: string;
  checklistAcoes: string[];
  despachoAutomatico: DispatchDocument;
}

export interface AutomateResponse {
  analiseGeral: string;
  resumoDecisoesAutonomas: string;
  alertas: AlertItem[];
  relatorioExecutivo: string;
  acoesPorGrupo: Record<ContextGroupId, GroupAction>;
  atualizadoEm?: string;
}

export interface PublicPolicyItem {
  id: string;
  nome: string;
  sigla: string;
  esfera: 'Federal / Estadual' | 'Municipal / Intersetorial' | 'Sistema de Garantia';
  objetivo: string;
  criterioElegibilidade: string;
  gruposRelacionados: ContextGroupId[];
  isEligible: (student: StudentAssessment) => boolean;
}

export type NavTabId =
  | 'grupos'
  | 'relatorios'
  | 'alunos'
  | 'avaliar'
  | 'politicas'
  | 'modelo'
  | 'codigo';
