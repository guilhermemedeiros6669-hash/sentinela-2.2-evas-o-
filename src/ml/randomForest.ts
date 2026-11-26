import {
  ContextGroupId,
  FeatureImportanceItem,
  FeatureKey,
  InterventionStep,
  LocalFeatureContribution,
  RandomForestMetrics,
  RiskLevel,
  StudentAssessment,
  StudentFeatures,
  StudentRecord,
} from '../types/school';
import { createRng, FEATURE_METADATA } from './dataInep';
import { assignContextGroup } from './contextGrouping';

interface TreeNode {
  isLeaf: boolean;
  probPositive: number;
  featureIndex?: number;
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
}

const FEATURE_KEYS: FeatureKey[] = [
  'Frequencia_Pct',
  'Media_Notas',
  'Faltas_Consecutivas',
  'Historico_Reprovacoes',
  'Distorcao_Idade_Serie',
  'Turno_Noturno',
  'INSE_Nivel',
  'Barreira_Transporte',
];

function extractVector(s: StudentFeatures): number[] {
  return [
    s.Frequencia_Pct,
    s.Media_Notas,
    s.Faltas_Consecutivas,
    s.Historico_Reprovacoes,
    s.Distorcao_Idade_Serie,
    s.Turno_Noturno,
    s.INSE_Nivel,
    s.Barreira_Transporte,
  ];
}

function giniImpurity(posCount: number, total: number): number {
  if (total === 0) return 0;
  const p = posCount / total;
  return 1 - (p * p + (1 - p) * (1 - p));
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export class RandomForestDropoutModel {
  private trees: TreeNode[] = [];
  private featureMeans: number[] = [];
  private importances: number[] = new Array(FEATURE_KEYS.length).fill(0);
  public metrics!: RandomForestMetrics;

  constructor(students: StudentRecord[], seed = 2026, treesCount = 35) {
    this.trainAndEvaluate(students, seed, treesCount);
  }

  private trainAndEvaluate(
    students: StudentRecord[],
    seed: number,
    treesCount: number
  ): void {
    const rng = createRng(seed + 97);

    // Stratified 75% train / 25% test split
    const positives = shuffleWithRng(
      students.filter((s) => s.Status_Evasao === 1),
      rng
    );
    const negatives = shuffleWithRng(
      students.filter((s) => s.Status_Evasao === 0),
      rng
    );

    const posTrainCount = Math.max(1, Math.floor(positives.length * 0.75));
    const negTrainCount = Math.max(1, Math.floor(negatives.length * 0.75));

    const trainSet = [
      ...positives.slice(0, posTrainCount),
      ...negatives.slice(0, negTrainCount),
    ];
    const testSet = [
      ...positives.slice(posTrainCount),
      ...negatives.slice(negTrainCount),
    ];

    const trainX = trainSet.map(extractVector);
    const trainY = trainSet.map((s) => s.Status_Evasao);

    // Compute feature means on training data for baseline local attribution
    this.featureMeans = FEATURE_KEYS.map((_, idx) => {
      const sum = trainX.reduce((acc, row) => acc + row[idx], 0);
      return sum / Math.max(1, trainX.length);
    });

    const totalGiniGain = new Array(FEATURE_KEYS.length).fill(0);
    this.trees = [];

    const maxDepth = 6;
    const minSamplesSplit = 6;
    const maxFeaturesPerSplit = 3; // sqrt(8) ~ 2.83

    for (let t = 0; t < treesCount; t++) {
      // Bootstrap sample
      const sampleIndices: number[] = [];
      for (let i = 0; i < trainX.length; i++) {
        sampleIndices.push(Math.floor(rng() * trainX.length));
      }
      const tree = this.buildTree(
        trainX,
        trainY,
        sampleIndices,
        0,
        maxDepth,
        minSamplesSplit,
        maxFeaturesPerSplit,
        rng,
        totalGiniGain
      );
      this.trees.push(tree);
    }

    const gainSum = totalGiniGain.reduce((a, b) => a + b, 0) || 1;
    this.importances = totalGiniGain.map((g) => (g / gainSum) * 100);

    // Evaluate on held-out 25% stratified test split
    let tp = 0;
    let fp = 0;
    let fn = 0;
    let tn = 0;

    for (const student of testSet) {
      const prob = this.predictProbability(student);
      const predicted = prob >= 0.5 ? 1 : 0;
      if (predicted === 1 && student.Status_Evasao === 1) tp++;
      else if (predicted === 1 && student.Status_Evasao === 0) fp++;
      else if (predicted === 0 && student.Status_Evasao === 1) fn++;
      else tn++;
    }

    const totalTest = Math.max(1, testSet.length);
    const accuracy = ((tp + tn) / totalTest) * 100;
    const precision = tp + fp > 0 ? (tp / (tp + fp)) * 100 : 0;
    const recall = tp + fn > 0 ? (tp / (tp + fn)) * 100 : 0;
    const f1 =
      precision + recall > 0
        ? (2 * precision * recall) / (precision + recall)
        : 0;

    const featureImportances: FeatureImportanceItem[] = FEATURE_METADATA.map(
      (meta, idx) => ({
        key: meta.key,
        label: meta.label,
        category: meta.category,
        importancePct: Number(this.importances[idx].toFixed(1)),
      })
    ).sort((a, b) => b.importancePct - a.importancePct);

    const socialWeightPct = Number(
      featureImportances
        .filter((f) => f.category === 'Social (INEP)')
        .reduce((acc, f) => acc + f.importancePct, 0)
        .toFixed(1)
    );
    const academicWeightPct = Number((100 - socialWeightPct).toFixed(1));

    this.metrics = {
      accuracyPct: Number(accuracy.toFixed(1)),
      precisionPct: Number(precision.toFixed(1)),
      recallPct: Number(recall.toFixed(1)),
      f1ScorePct: Number(f1.toFixed(1)),
      trainSize: trainSet.length,
      testSize: testSet.length,
      totalStudents: students.length,
      treesCount,
      confusionMatrix: { tp, fp, fn, tn },
      featureImportances,
      socialWeightPct,
      academicWeightPct,
    };
  }

  private buildTree(
    X: number[][],
    y: number[],
    indices: number[],
    depth: number,
    maxDepth: number,
    minSamplesSplit: number,
    maxFeatures: number,
    rng: () => number,
    totalGiniGain: number[]
  ): TreeNode {
    const n = indices.length;
    const posCount = indices.reduce((acc, idx) => acc + y[idx], 0);
    const probPositive = n > 0 ? posCount / n : 0;

    if (
      depth >= maxDepth ||
      n < minSamplesSplit ||
      posCount === 0 ||
      posCount === n
    ) {
      return { isLeaf: true, probPositive };
    }

    const parentGini = giniImpurity(posCount, n);
    const featurePool = shuffleWithRng(
      [0, 1, 2, 3, 4, 5, 6, 7],
      rng
    ).slice(0, maxFeatures);

    let bestGain = 0;
    let bestFeature = -1;
    let bestThreshold = 0;
    let bestLeft: number[] = [];
    let bestRight: number[] = [];

    for (const fIdx of featurePool) {
      const values = Array.from(new Set(indices.map((i) => X[i][fIdx]))).sort(
        (a, b) => a - b
      );
      if (values.length <= 1) continue;

      for (let v = 0; v < values.length - 1; v++) {
        const threshold = (values[v] + values[v + 1]) / 2;
        const left: number[] = [];
        const right: number[] = [];
        let leftPos = 0;
        let rightPos = 0;

        for (const i of indices) {
          if (X[i][fIdx] <= threshold) {
            left.push(i);
            leftPos += y[i];
          } else {
            right.push(i);
            rightPos += y[i];
          }
        }

        if (left.length === 0 || right.length === 0) continue;

        const weightedGini =
          (left.length / n) * giniImpurity(leftPos, left.length) +
          (right.length / n) * giniImpurity(rightPos, right.length);
        const gain = parentGini - weightedGini;

        if (gain > bestGain) {
          bestGain = gain;
          bestFeature = fIdx;
          bestThreshold = threshold;
          bestLeft = left;
          bestRight = right;
        }
      }
    }

    if (bestFeature === -1 || bestGain <= 1e-6) {
      return { isLeaf: true, probPositive };
    }

    totalGiniGain[bestFeature] += bestGain * n;

    return {
      isLeaf: false,
      probPositive,
      featureIndex: bestFeature,
      threshold: bestThreshold,
      left: this.buildTree(
        X,
        y,
        bestLeft,
        depth + 1,
        maxDepth,
        minSamplesSplit,
        maxFeatures,
        rng,
        totalGiniGain
      ),
      right: this.buildTree(
        X,
        y,
        bestRight,
        depth + 1,
        maxDepth,
        minSamplesSplit,
        maxFeatures,
        rng,
        totalGiniGain
      ),
    };
  }

  private predictTree(node: TreeNode, vector: number[]): number {
    let cur = node;
    while (!cur.isLeaf && cur.featureIndex !== undefined && cur.threshold !== undefined) {
      cur = vector[cur.featureIndex] <= cur.threshold ? cur.left! : cur.right!;
    }
    return cur.probPositive;
  }

  public predictProbability(features: StudentFeatures): number {
    const vector = extractVector(features);
    if (this.trees.length === 0) return 0;
    const sum = this.trees.reduce(
      (acc, tree) => acc + this.predictTree(tree, vector),
      0
    );
    return sum / this.trees.length;
  }

  public assessStudent(
    student: StudentRecord,
    adicionadoManualmente = false
  ): StudentAssessment {
    const prob = this.predictProbability(student);
    const riscoPct = Number((prob * 100).toFixed(1));
    const riscoNivel: RiskLevel =
      riscoPct >= 65 ? 'Alto' : riscoPct >= 35 ? 'Médio' : 'Baixo';

    const vector = extractVector(student);

    // Local leave-one-out counterfactual attribution against training mean
    const rawContribs = FEATURE_METADATA.map((meta, idx) => {
      const perturbed = [...vector];
      perturbed[idx] = this.featureMeans[idx];
      const baseProb =
        this.trees.reduce(
          (acc, tree) => acc + this.predictTree(tree, perturbed),
          0
        ) / Math.max(1, this.trees.length);
      const diffPct = Number(((prob - baseProb) * 100).toFixed(1));

      let rawValue = '';
      if (meta.key === 'Frequencia_Pct') rawValue = `${student.Frequencia_Pct}%`;
      else if (meta.key === 'Media_Notas') rawValue = `${student.Media_Notas.toFixed(1)}`;
      else if (meta.key === 'Faltas_Consecutivas') rawValue = `${student.Faltas_Consecutivas} faltas`;
      else if (meta.key === 'Historico_Reprovacoes') rawValue = `${student.Historico_Reprovacoes}x`;
      else if (meta.key === 'Distorcao_Idade_Serie') rawValue = `${student.Distorcao_Idade_Serie} anos`;
      else if (meta.key === 'Turno_Noturno') rawValue = student.Turno_Noturno === 1 ? 'Noturno' : 'Diurno';
      else if (meta.key === 'INSE_Nivel') rawValue = `Nível ${student.INSE_Nivel}`;
      else if (meta.key === 'Barreira_Transporte') {
        rawValue =
          student.Barreira_Transporte === 2
            ? 'Crítica'
            : student.Barreira_Transporte === 1
              ? 'Parcial'
              : 'Regular';
      }

      const direction: 'risco' | 'protecao' | 'neutro' =
        diffPct > 1.2 ? 'risco' : diffPct < -1.2 ? 'protecao' : 'neutro';

      return {
        key: meta.key,
        label: meta.label,
        category: meta.category,
        rawValue,
        impactPct: diffPct,
        direction,
      } satisfies LocalFeatureContribution;
    }).sort((a, b) => Math.abs(b.impactPct) - Math.abs(a.impactPct));

    const { grupoId, grupoMotivo } = assignContextGroup(student, riscoPct);
    const planoIndividualizado = buildIndividualPlan(student, grupoId, riscoNivel);

    return {
      ...student,
      riscoPct,
      riscoNivel,
      grupoId,
      grupoMotivo,
      contribuicoes: rawContribs,
      planoIndividualizado,
      adicionadoManualmente,
    };
  }
}

function buildIndividualPlan(
  student: StudentRecord,
  grupoId: ContextGroupId,
  riscoNivel: RiskLevel
): InterventionStep[] {
  const steps: InterventionStep[] = [];

  if (
    student.Faltas_Consecutivas >= 5 ||
    student.Frequencia_Pct < 75 ||
    student.Barreira_Transporte >= 1
  ) {
    steps.push({
      eixo: 'Busca Ativa',
      titulo:
        student.Barreira_Transporte >= 1
          ? 'Regularização de rota e busca ativa imediata'
          : 'Contato familiar e registro preventivo de ausência',
      descricao:
        student.Barreira_Transporte === 2
          ? 'Estudante enfrenta barreira crítica de deslocamento. Encaminhar solicitação emergencial de vaga no transporte escolar e realizar contato telefônico/visita domiciliar.'
          : 'Realizar contato ativo com a família em até 48h para identificar o motivo das faltas consecutivas e pactuar retorno assistido.',
      politicaSugerida:
        student.Barreira_Transporte >= 1
          ? 'PNATE / Passe Livre Estudantil'
          : 'Busca Ativa Escolar / FICAI',
    });
  }

  if (student.INSE_Nivel <= 2 || student.Turno_Noturno === 1) {
    steps.push({
      eixo: 'Proteção Social',
      titulo:
        student.Turno_Noturno === 1
          ? 'Apoio à permanência do estudante trabalhador'
          : 'Encaminhamento para proteção social e renda',
      descricao:
        student.Turno_Noturno === 1
          ? 'Flexibilizar entregas avaliativas sem perda de conteúdo, garantir alimentação escolar noturna e orientar acesso a programas de aprendizagem.'
          : 'Verificar atualização do CadÚnico junto ao CRAS de referência e checar elegibilidade ao incentivo financeiro Pé-de-Meia.',
      politicaSugerida:
        student.Turno_Noturno === 1
          ? 'PNAE Noturno / Jovem Aprendiz'
          : 'CRAS / CadÚnico / Pé-de-Meia',
    });
  }

  if (
    student.Distorcao_Idade_Serie >= 2 ||
    student.Historico_Reprovacoes >= 1 ||
    student.Media_Notas < 5.5
  ) {
    steps.push({
      eixo: 'Pedagógico',
      titulo: 'Recomposição das aprendizagens e adequação de fluxo',
      descricao:
        student.Distorcao_Idade_Serie >= 2
          ? 'Avaliar enturmação em projeto de correção de fluxo ou aceleração de estudos com tutoria docente individualizada.'
          : 'Incluir em plano de recomposição em Língua Portuguesa e Matemática no contraturno com metas quinzenais.',
      politicaSugerida:
        student.Distorcao_Idade_Serie >= 2
          ? 'Correção de Fluxo SEDUC / EJA'
          : 'Recomposição da Aprendizagem / AEE',
    });
  }

  if (steps.length === 0 || riscoNivel === 'Baixo') {
    steps.push({
      eixo: 'Vínculo',
      titulo: 'Acompanhamento preventivo e engajamento escolar',
      descricao:
        'Manter monitoramento mensal de frequência no Sistema Presença, incentivar participação em projetos estudantis e confirmar benefícios preventivos.',
      politicaSugerida:
        grupoId === 'G4'
          ? 'Sistema Presença / Pé-de-Meia / PSE'
          : 'Acompanhamento Preventivo Escolar',
    });
  }

  return steps;
}
