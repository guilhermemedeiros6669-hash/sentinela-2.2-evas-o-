import { FeatureKey, SerieEtapa, StudentFeatures, StudentRecord } from '../types/school';

const SERIES_ETAPAS: SerieEtapa[] = [
  '9º Ano EF',
  '1ª Série EM',
  '2ª Série EM',
  '3ª Série EM',
];

const BASE_AGE_BY_SERIE: Record<SerieEtapa, number> = {
  '9º Ano EF': 14,
  '1ª Série EM': 15,
  '2ª Série EM': 16,
  '3ª Série EM': 17,
};

export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

export function generateInepStudentsDataset(
  seed = 2026,
  count = 260
): StudentRecord[] {
  const rng = createRng(seed);
  const students: StudentRecord[] = [];

  for (let i = 0; i < count; i++) {
    const serieIdx = Math.floor(rng() * SERIES_ETAPAS.length);
    const serie = SERIES_ETAPAS[serieIdx];
    const baseAge = BASE_AGE_BY_SERIE[serie];

    // INSE_Nivel: 1 (mais vulnerável) a 7 (mais alto), concentrado em 1-4 na rede pública
    const inseRoll = rng();
    let inseNivel = 3;
    if (inseRoll < 0.18) inseNivel = 1;
    else if (inseRoll < 0.44) inseNivel = 2;
    else if (inseRoll < 0.72) inseNivel = 3;
    else if (inseRoll < 0.88) inseNivel = 4;
    else if (inseRoll < 0.96) inseNivel = 5;
    else if (inseRoll < 0.99) inseNivel = 6;
    else inseNivel = 7;

    // Turno noturno mais comum no Ensino Médio e com INSE baixo
    const nightProb =
      serie === '9º Ano EF'
        ? 0.04
        : inseNivel <= 2
          ? 0.44
          : 0.22;
    const turnoNoturno: 0 | 1 = rng() < nightProb ? 1 : 0;

    // Distorção idade-série correlacionada com reprovações e turno noturno
    const reprovRoll = rng();
    let historicoReprovacoes = 0;
    const reprovBoost = (turnoNoturno ? 0.16 : 0) + (inseNivel <= 2 ? 0.12 : 0);
    if (reprovRoll < 0.1 + reprovBoost * 0.5) historicoReprovacoes = 3;
    else if (reprovRoll < 0.24 + reprovBoost) historicoReprovacoes = 2;
    else if (reprovRoll < 0.46 + reprovBoost) historicoReprovacoes = 1;

    const distorcaoBase =
      historicoReprovacoes + (rng() < 0.22 + (turnoNoturno ? 0.18 : 0) ? 1 : 0);
    const distorcaoIdadeSerie = clamp(distorcaoBase, 0, 4);
    const idade = baseAge + distorcaoIdadeSerie;

    // Barreira de transporte escolar
    const transRoll = rng();
    let barreiraTransporte: 0 | 1 | 2 = 0;
    const ruralFactor = inseNivel <= 2 ? 0.1 : 0;
    if (transRoll < 0.14 + ruralFactor) barreiraTransporte = 2;
    else if (transRoll < 0.34 + ruralFactor) barreiraTransporte = 1;

    // Frequência (%) e faltas consecutivas influenciadas por transporte, turno e INSE
    const latentAttendanceStress =
      (barreiraTransporte === 2 ? 16 : barreiraTransporte === 1 ? 6 : 0) +
      (turnoNoturno ? 7 : 0) +
      (inseNivel <= 2 ? 5 : 0) +
      distorcaoIdadeSerie * 2.5;

    const rawFreq =
      94 - latentAttendanceStress * (0.4 + rng() * 0.9) - rng() * 14;
    const frequenciaPct = Number(clamp(rawFreq, 40, 100).toFixed(1));

    const consecBase =
      frequenciaPct < 65
        ? 6 + Math.floor(rng() * 16)
        : frequenciaPct < 78
          ? 2 + Math.floor(rng() * 8)
          : Math.floor(rng() * 3);
    const faltasConsecutivas = clamp(
      consecBase + (barreiraTransporte === 2 && rng() < 0.65 ? 4 : 0),
      0,
      25
    );

    // Média de notas (0 a 10)
    const rawGrade =
      7.9 -
      historicoReprovacoes * 0.85 -
      distorcaoIdadeSerie * 0.35 -
      (100 - frequenciaPct) * 0.055 +
      (rng() - 0.5) * 2.2;
    const mediaNotas = Number(clamp(rawGrade, 1.5, 9.8).toFixed(1));

    // Modelo estrutural de propensão à evasão (para ground truth sintético INEP)
    const logit =
      -2.35 +
      (78 - frequenciaPct) * 0.085 +
      (5.8 - mediaNotas) * 0.42 +
      faltasConsecutivas * 0.19 +
      historicoReprovacoes * 0.48 +
      distorcaoIdadeSerie * 0.44 +
      turnoNoturno * 0.78 +
      (inseNivel <= 2 ? 0.85 : inseNivel === 3 ? 0.25 : -0.35) +
      (barreiraTransporte === 2 ? 1.15 : barreiraTransporte === 1 ? 0.45 : 0) +
      (rng() - 0.5) * 0.7;

    const probEvasao = sigmoid(logit);
    const statusEvasao: 0 | 1 = rng() < probEvasao ? 1 : 0;

    students.push({
      ID_Aluno: `EST-${String(i + 1).padStart(4, '0')}`,
      Serie_Etapa: serie,
      Idade: idade,
      Frequencia_Pct: frequenciaPct,
      Media_Notas: mediaNotas,
      Faltas_Consecutivas: faltasConsecutivas,
      Historico_Reprovacoes: historicoReprovacoes,
      Distorcao_Idade_Serie: distorcaoIdadeSerie,
      Turno_Noturno: turnoNoturno,
      INSE_Nivel: inseNivel,
      Barreira_Transporte: barreiraTransporte,
      Status_Evasao: statusEvasao,
    });
  }

  return students;
}

export interface StudentPreset {
  id: string;
  nome: string;
  descricao: string;
  serie: SerieEtapa;
  idade: number;
  features: StudentFeatures;
}

export const STUDENT_PRESETS: StudentPreset[] = [
  {
    id: 'noturno-inse',
    nome: 'Trabalhador Noturno (INSE I)',
    descricao:
      'Estudante da 2ª Série EM no turno noturno com pressão de renda familiar e queda gradual de frequência.',
    serie: '2ª Série EM',
    idade: 18,
    features: {
      Frequencia_Pct: 68.5,
      Media_Notas: 5.4,
      Faltas_Consecutivas: 5,
      Historico_Reprovacoes: 1,
      Distorcao_Idade_Serie: 2,
      Turno_Noturno: 1,
      INSE_Nivel: 1,
      Barreira_Transporte: 1,
    },
  },
  {
    id: 'transporte-rural',
    nome: 'Faltas Críticas + Barreira de Transporte',
    descricao:
      'Estudante com rota escolar interrompida, 11 faltas seguidas e risco agudo de abandono silencioso.',
    serie: '1ª Série EM',
    idade: 15,
    features: {
      Frequencia_Pct: 56.0,
      Media_Notas: 5.8,
      Faltas_Consecutivas: 11,
      Historico_Reprovacoes: 0,
      Distorcao_Idade_Serie: 0,
      Turno_Noturno: 0,
      INSE_Nivel: 2,
      Barreira_Transporte: 2,
    },
  },
  {
    id: 'distorcao-fluxo',
    nome: 'Distorção Idade-Série e Reprovações',
    descricao:
      'Estudante do 9º Ano com 3 anos de defasagem, múltiplas retenções e desengajamento acadêmico.',
    serie: '9º Ano EF',
    idade: 17,
    features: {
      Frequencia_Pct: 73.0,
      Media_Notas: 3.9,
      Faltas_Consecutivas: 4,
      Historico_Reprovacoes: 3,
      Distorcao_Idade_Serie: 3,
      Turno_Noturno: 0,
      INSE_Nivel: 3,
      Barreira_Transporte: 0,
    },
  },
  {
    id: 'permanencia-regular',
    nome: 'Permanência Regular (Baixo Risco)',
    descricao:
      'Estudante assíduo, sem retenções anteriores e com transporte escolar regular.',
    serie: '3ª Série EM',
    idade: 17,
    features: {
      Frequencia_Pct: 93.5,
      Media_Notas: 7.8,
      Faltas_Consecutivas: 0,
      Historico_Reprovacoes: 0,
      Distorcao_Idade_Serie: 0,
      Turno_Noturno: 0,
      INSE_Nivel: 4,
      Barreira_Transporte: 0,
    },
  },
];

export const FEATURE_METADATA: Array<{
  key: FeatureKey;
  label: string;
  shortLabel: string;
  category: 'Acadêmica' | 'Social (INEP)';
}> = [
  {
    key: 'Frequencia_Pct',
    label: 'Frequência Escolar (%)',
    shortLabel: 'Frequência',
    category: 'Acadêmica',
  },
  {
    key: 'Media_Notas',
    label: 'Média Geral de Notas',
    shortLabel: 'Média Notas',
    category: 'Acadêmica',
  },
  {
    key: 'Faltas_Consecutivas',
    label: 'Faltas Consecutivas',
    shortLabel: 'Faltas Seguidas',
    category: 'Acadêmica',
  },
  {
    key: 'Historico_Reprovacoes',
    label: 'Histórico de Reprovações',
    shortLabel: 'Reprovações',
    category: 'Acadêmica',
  },
  {
    key: 'Distorcao_Idade_Serie',
    label: 'Distorção Idade-Série (anos)',
    shortLabel: 'Distorção Idade',
    category: 'Social (INEP)',
  },
  {
    key: 'Turno_Noturno',
    label: 'Matrícula em Turno Noturno',
    shortLabel: 'Turno Noturno',
    category: 'Social (INEP)',
  },
  {
    key: 'INSE_Nivel',
    label: 'Nível Socioeconômico (INSE 1–7)',
    shortLabel: 'INSE (INEP)',
    category: 'Social (INEP)',
  },
  {
    key: 'Barreira_Transporte',
    label: 'Barreira de Transporte Escolar',
    shortLabel: 'Transporte',
    category: 'Social (INEP)',
  },
];
