import {
  ContextGroupId,
  GroupDefinition,
  GroupSummary,
  StudentAssessment,
  StudentRecord,
} from '../types/school';

export const GROUP_DEFINITIONS: Record<ContextGroupId, GroupDefinition> = {
  G1: {
    id: 'G1',
    nome: 'G1 · Proteção Social e Turno Noturno',
    subtitulo: 'INSE I–II, pressão de renda e conciliação trabalho-estudo',
    corToken: 'amber',
    focoPoliticas: [
      'CRAS / CadÚnico',
      'Pé-de-Meia',
      'PNAE Noturno',
      'Jovem Aprendiz',
    ],
    criterioPrincipal:
      'Estudantes em vulnerabilidade socioeconômica aguda (INSE I–II) ou matriculados no turno noturno.',
  },
  G2: {
    id: 'G2',
    nome: 'G2 · Busca Ativa e Transporte Escolar',
    subtitulo: 'Faltas consecutivas, baixa assiduidade e barreira de deslocamento',
    corToken: 'rose',
    focoPoliticas: [
      'PNATE',
      'Passe Livre Estudantil',
      'Busca Ativa Escolar',
      'FICAI / Conselho Tutelar',
    ],
    criterioPrincipal:
      'Estudantes com rupturas de frequência (< 75% ou ≥ 5 faltas seguidas) ou barreira de transporte.',
  },
  G3: {
    id: 'G3',
    nome: 'G3 · Recomposição e Correção de Fluxo',
    subtitulo: 'Distorção idade-série, reprovações e defasagem de notas',
    corToken: 'sky',
    focoPoliticas: [
      'Correção de Fluxo SEDUC',
      'Contraturno / Recomposição',
      'AEE / EJA',
    ],
    criterioPrincipal:
      'Estudantes com distorção idade-série ≥ 2 anos, histórico de retenções ou queda acentuada de notas.',
  },
  G4: {
    id: 'G4',
    nome: 'G4 · Permanência Preventiva e Vínculo',
    subtitulo: 'Baixo risco vigente e frequência acima do patamar legal',
    corToken: 'emerald',
    focoPoliticas: [
      'Sistema Presença',
      'Pé-de-Meia Preventivo',
      'Programa Saúde na Escola (PSE)',
    ],
    criterioPrincipal:
      'Estudantes com frequência ≥ 75% e baixo risco imediato, mantidos em proteção preventiva.',
  },
};

export function assignContextGroup(
  student: StudentRecord,
  riscoPct: number
): { grupoId: ContextGroupId; grupoMotivo: string } {
  // Se baixo risco, frequência >= 75% e sem barreiras severas agudas -> G4
  const hasAcuteBreak =
    student.Faltas_Consecutivas >= 5 ||
    student.Frequencia_Pct < 75 ||
    student.Barreira_Transporte === 2;

  const hasSocialPressure =
    student.INSE_Nivel <= 2 || student.Turno_Noturno === 1;

  const hasFlowLag =
    student.Distorcao_Idade_Serie >= 2 ||
    student.Historico_Reprovacoes >= 2 ||
    (student.Media_Notas < 5.2 && student.Historico_Reprovacoes >= 1);

  if (riscoPct < 35 && student.Frequencia_Pct >= 75 && !hasAcuteBreak && !hasFlowLag) {
    return {
      grupoId: 'G4',
      grupoMotivo:
        'Frequência ≥ 75% e baixo risco de evasão; mantido em acompanhamento preventivo.',
    };
  }

  // Pontua necessidade dominante entre G1, G2 e G3 para agrupar em tamanhos reais variáveis
  const scoreG2 =
    (student.Barreira_Transporte === 2 ? 4.2 : student.Barreira_Transporte === 1 ? 1.8 : 0) +
    (student.Faltas_Consecutivas >= 6 ? 3.4 : student.Faltas_Consecutivas >= 4 ? 1.8 : 0) +
    (student.Frequencia_Pct < 70 ? 3.2 : student.Frequencia_Pct < 75 ? 1.9 : 0);

  const scoreG1 =
    (student.Turno_Noturno === 1 ? 3.3 : 0) +
    (student.INSE_Nivel === 1 ? 3.2 : student.INSE_Nivel === 2 ? 2.1 : 0) +
    (riscoPct >= 45 && hasSocialPressure ? 1.1 : 0);

  const scoreG3 =
    (student.Distorcao_Idade_Serie >= 2 ? 3.2 : student.Distorcao_Idade_Serie === 1 ? 0.9 : 0) +
    (student.Historico_Reprovacoes >= 2 ? 2.8 : student.Historico_Reprovacoes === 1 ? 1.4 : 0) +
    (student.Media_Notas < 5.0 ? 2.4 : student.Media_Notas < 6.0 ? 1.1 : 0);

  if (scoreG2 >= scoreG1 && scoreG2 >= scoreG3 && scoreG2 >= 1.8) {
    const reasons: string[] = [];
    if (student.Barreira_Transporte >= 1) reasons.push('barreira de transporte');
    if (student.Faltas_Consecutivas >= 4) reasons.push(`${student.Faltas_Consecutivas} faltas seguidas`);
    if (student.Frequencia_Pct < 75) reasons.push(`frequência ${student.Frequencia_Pct}%`);
    return {
      grupoId: 'G2',
      grupoMotivo: `Demanda dominante de busca ativa (${reasons.join(', ')}).`,
    };
  }

  if (scoreG1 >= scoreG2 && scoreG1 >= scoreG3 && scoreG1 >= 2.0) {
    const reasons: string[] = [];
    if (student.INSE_Nivel <= 2) reasons.push(`INSE Nível ${student.INSE_Nivel}`);
    if (student.Turno_Noturno === 1) reasons.push('turno noturno');
    return {
      grupoId: 'G1',
      grupoMotivo: `Demanda dominante de proteção social (${reasons.join(' · ')}).`,
    };
  }

  if (scoreG3 >= 1.8) {
    const reasons: string[] = [];
    if (student.Distorcao_Idade_Serie >= 2)
      reasons.push(`distorção de ${student.Distorcao_Idade_Serie} anos`);
    if (student.Historico_Reprovacoes >= 1)
      reasons.push(`${student.Historico_Reprovacoes} reprovação(ões)`);
    if (student.Media_Notas < 6.0) reasons.push(`média ${student.Media_Notas.toFixed(1)}`);
    return {
      grupoId: 'G3',
      grupoMotivo: `Demanda dominante de recomposição/fluxo (${reasons.join(', ')}).`,
    };
  }

  return {
    grupoId: 'G4',
    grupoMotivo: 'Perfil estável com necessidade principal de vínculo preventivo.',
  };
}

export function buildGroupSummaries(
  students: StudentAssessment[]
): GroupSummary[] {
  const total = Math.max(1, students.length);
  const order: ContextGroupId[] = ['G1', 'G2', 'G3', 'G4'];

  return order.map((id) => {
    const def = GROUP_DEFINITIONS[id];
    const members = students.filter((s) => s.grupoId === id);
    const count = members.length;
    const divisor = Math.max(1, count);

    const riscoMedioPct = Number(
      (members.reduce((a, b) => a + b.riscoPct, 0) / divisor).toFixed(1)
    );
    const frequenciaMediaPct = Number(
      (members.reduce((a, b) => a + b.Frequencia_Pct, 0) / divisor).toFixed(1)
    );
    const inseMedio = Number(
      (members.reduce((a, b) => a + b.INSE_Nivel, 0) / divisor).toFixed(1)
    );

    const altoRiscoCount = members.filter((s) => s.riscoNivel === 'Alto').length;
    const turnoNoturnoCount = members.filter((s) => s.Turno_Noturno === 1).length;
    const barreiraTransporteCount = members.filter(
      (s) => s.Barreira_Transporte >= 1
    ).length;
    const distorcaoAltaCount = members.filter(
      (s) => s.Distorcao_Idade_Serie >= 2
    ).length;

    const gatilhos: string[] = [];
    if (id === 'G1') {
      gatilhos.push(`${members.filter((m) => m.INSE_Nivel <= 2).length} com INSE I–II`);
      gatilhos.push(`${turnoNoturnoCount} no turno noturno`);
    } else if (id === 'G2') {
      gatilhos.push(`${barreiraTransporteCount} com barreira de transporte`);
      gatilhos.push(
        `${members.filter((m) => m.Faltas_Consecutivas >= 5).length} com ≥ 5 faltas seguidas`
      );
    } else if (id === 'G3') {
      gatilhos.push(`${distorcaoAltaCount} com distorção ≥ 2 anos`);
      gatilhos.push(
        `${members.filter((m) => m.Historico_Reprovacoes >= 1).length} com histórico de retenção`
      );
    } else {
      gatilhos.push(`Frequência média ${frequenciaMediaPct}%`);
      gatilhos.push(`${members.filter((m) => m.riscoNivel === 'Baixo').length} em baixo risco`);
    }

    return {
      id,
      nome: def.nome,
      subtitulo: def.subtitulo,
      totalAlunos: count,
      percentualEscola: Number(((count / total) * 100).toFixed(1)),
      riscoMedioPct: count > 0 ? riscoMedioPct : 0,
      altoRiscoCount,
      frequenciaMediaPct: count > 0 ? frequenciaMediaPct : 0,
      inseMedio: count > 0 ? inseMedio : 0,
      turnoNoturnoCount,
      barreiraTransporteCount,
      distorcaoAltaCount,
      principaisGatilhos: gatilhos,
      politicasFoco: def.focoPoliticas,
    };
  });
}
