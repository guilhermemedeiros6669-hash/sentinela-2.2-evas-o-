import { PublicPolicyItem } from '../types/school';

export const PUBLIC_POLICIES: PublicPolicyItem[] = [
  {
    id: 'busca-ativa-ficai',
    nome: 'Busca Ativa Escolar & FICAI / Conselho Tutelar',
    sigla: 'BAE / FICAI',
    esfera: 'Sistema de Garantia',
    objetivo:
      'Localizar, contatar e reintegrar estudantes com faltas consecutivas ou frequência abaixo do limite legal (75% LDB), acionando a rede de proteção quando necessário.',
    criterioElegibilidade:
      'Frequência < 75% ou 5 ou mais faltas consecutivas.',
    gruposRelacionados: ['G2'],
    isEligible: (s) => s.Frequencia_Pct < 75 || s.Faltas_Consecutivas >= 5,
  },
  {
    id: 'cras-pe-de-meia',
    nome: 'CRAS / CadÚnico / Pé-de-Meia / Bolsa Família',
    sigla: 'SUAS / MEC',
    esfera: 'Federal / Estadual',
    objetivo:
      'Garantir transferência de renda, atualização cadastral e incentivo financeiro mensal/poupança para estudantes de famílias de baixa renda no Ensino Médio público.',
    criterioElegibilidade:
      'INSE Nível I ou II (vulnerabilidade socioeconômica aguda).',
    gruposRelacionados: ['G1', 'G4'],
    isEligible: (s) => s.INSE_Nivel <= 2,
  },
  {
    id: 'pnate-passe-livre',
    nome: 'Programa Nacional de Apoio ao Transporte do Escolar / Passe Livre',
    sigla: 'PNATE / Passe Livre',
    esfera: 'Municipal / Intersetorial',
    objetivo:
      'Assegurar rota regular de ônibus escolar ou gratuidade no transporte público urbano/rural para impedir evasão por falta de deslocamento.',
    criterioElegibilidade:
      'Barreira de transporte parcial (1) ou crítica (2).',
    gruposRelacionados: ['G2'],
    isEligible: (s) => s.Barreira_Transporte >= 1,
  },
  {
    id: 'pnae-noturno-aprendiz',
    nome: 'PNAE Noturno & Programa Jovem Aprendiz',
    sigla: 'PNAE / Aprendiz',
    esfera: 'Municipal / Intersetorial',
    objetivo:
      'Oferecer alimentação reforçada no turno da noite e articular vagas protegidas de aprendizagem compatíveis com a jornada escolar.',
    criterioElegibilidade:
      'Matrícula no turno noturno (Turno_Noturno = 1).',
    gruposRelacionados: ['G1'],
    isEligible: (s) => s.Turno_Noturno === 1,
  },
  {
    id: 'correcao-fluxo-eja',
    nome: 'Correção de Fluxo SEDUC, Recomposição, AEE e EJA',
    sigla: 'SEDUC / EJA',
    esfera: 'Federal / Estadual',
    objetivo:
      'Reorganizar a trajetória de estudantes com distorção idade-série ou múltiplas retenções por meio de aceleração, contraturno e atendimento especializado.',
    criterioElegibilidade:
      'Distorção idade-série ≥ 2 anos, histórico de reprovações ≥ 2 ou média < 5,0.',
    gruposRelacionados: ['G3'],
    isEligible: (s) =>
      s.Distorcao_Idade_Serie >= 2 ||
      s.Historico_Reprovacoes >= 2 ||
      s.Media_Notas < 5.0,
  },
  {
    id: 'sistema-presenca-pse',
    nome: 'Sistema Presença & Programa Saúde na Escola (PSE)',
    sigla: 'Presença / PSE',
    esfera: 'Sistema de Garantia',
    objetivo:
      'Monitorar preventivamente a frequência escolar ligada a condicionalidades sociais e promover ações de saúde, acolhimento e vínculo na escola.',
    criterioElegibilidade:
      'Frequência ≥ 75% com risco baixo ou médio preventivo.',
    gruposRelacionados: ['G4'],
    isEligible: (s) => s.Frequencia_Pct >= 75 && s.riscoNivel !== 'Alto',
  },
];
