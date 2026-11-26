import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'Chave GEMINI_API_KEY não configurada no ambiente do servidor.'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getErrorStatus(error: unknown): number {
  if (typeof error === 'object' && error !== null) {
    const e = error as Record<string, unknown>;
    if (typeof e.statusCode === 'number') return e.statusCode;
    if (typeof e.status === 'number') return e.status;
    if (typeof e.code === 'number') return e.code;
  }
  const msg = error instanceof Error ? error.message : String(error);
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) return 429;
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED')) return 403;
  if (msg.includes('400') || msg.includes('API_KEY_INVALID')) return 400;
  if (msg.includes('503')) return 503;
  if (msg.includes('500')) return 500;
  return 502;
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const status = getErrorStatus(error);
      const isRetryable = status === 429 || status === 500 || status === 503;
      if (!isRetryable || attempt === maxRetries) {
        throw error;
      }
      const delayMs = 900 * Math.pow(2, attempt) + Math.floor(Math.random() * 250);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

const dispatchSchema = {
  type: Type.OBJECT,
  properties: {
    tituloDocumento: {
      type: Type.STRING,
      description: 'Título formal do ofício ou despacho operacional numerado.',
    },
    destinatario: {
      type: Type.STRING,
      description: 'Órgão ou setor público destinatário (ex: CRAS, SEDUC, PNATE, Conselho Tutelar).',
    },
    resumoNecessidade: {
      type: Type.STRING,
      description: 'Síntese objetiva da demanda do grupo em 1 a 2 frases.',
    },
    corpoOficio: {
      type: Type.STRING,
      description:
        'Texto completo e formal do ofício pronto para protocolo, citando dados quantitativos reais do grupo e amparo legal/programas públicos.',
    },
    passosExecucao: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Lista exata de 4 passos operacionais sequenciais para execução pela equipe escolar.',
    },
  },
  required: [
    'tituloDocumento',
    'destinatario',
    'resumoNecessidade',
    'corpoOficio',
    'passosExecucao',
  ],
};

const groupActionSchema = {
  type: Type.OBJECT,
  properties: {
    prioridadeExecucao: {
      type: Type.STRING,
      description: 'Exatamente um entre: Imediata, Curto Prazo ou Preventiva.',
    },
    criterioDecisao: {
      type: Type.STRING,
      description: 'Critério objetivo INEP/RF que determinou a prioridade.',
    },
    decisaoAutonoma: {
      type: Type.STRING,
      description: 'Decisão já aplicada autonomamente pelo agente sem aguardar ação humana.',
    },
    diagnosticoGrupo: {
      type: Type.STRING,
      description: 'Diagnóstico didático e direto do contexto dos estudantes deste grupo.',
    },
    acaoPrincipal: {
      type: Type.STRING,
      description: 'Ação central priorizada para estancar risco neste grupo.',
    },
    acaoPedagogica: {
      type: Type.STRING,
      description: 'Conduta pedagógica recomendada para coordenação e docentes.',
    },
    politicaPublicaAcionar: {
      type: Type.STRING,
      description: 'Políticas públicas e redes intersetoriais acionadas.',
    },
    checklistAcoes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Checklist prático com 3 a 4 tarefas objetivas.',
    },
    despachoAutomatico: dispatchSchema,
  },
  required: [
    'prioridadeExecucao',
    'criterioDecisao',
    'decisaoAutonoma',
    'diagnosticoGrupo',
    'acaoPrincipal',
    'acaoPedagogica',
    'politicaPublicaAcionar',
    'checklistAcoes',
    'despachoAutomatico',
  ],
};

const automateResponseSchema = {
  type: Type.OBJECT,
  properties: {
    analiseGeral: {
      type: Type.STRING,
      description:
        'Síntese clara e didática dos padrões acadêmicos e fatores sociais INEP que explicam o risco de evasão vigente.',
    },
    resumoDecisoesAutonomas: {
      type: Type.STRING,
      description:
        'Resumo direto das decisões e protocolos já emitidos automaticamente para a escola.',
    },
    alertas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          titulo: { type: Type.STRING },
          severidade: {
            type: Type.STRING,
            description: 'Exatamente um entre: Crítico, Alto ou Moderado.',
          },
          grupoId: {
            type: Type.STRING,
            description: 'Exatamente um entre: G1, G2, G3 ou G4.',
          },
          alunosAfetados: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Lista de IDs reais dos alunos afetados (ex: EST-0012).',
          },
          acaoImediata: { type: Type.STRING },
          decisaoTomada: { type: Type.STRING },
          protocoloAcionado: { type: Type.STRING },
          prazo: { type: Type.STRING },
        },
        required: [
          'titulo',
          'severidade',
          'grupoId',
          'alunosAfetados',
          'acaoImediata',
          'decisaoTomada',
          'protocoloAcionado',
          'prazo',
        ],
      },
      description: 'Entre 4 e 6 alertas priorizados ligados aos alunos críticos reais.',
    },
    relatorioExecutivo: {
      type: Type.STRING,
      description:
        'Relatório executivo completo em Markdown em Português do Brasil pronto para impressão pela direção escolar.',
    },
    acoesPorGrupo: {
      type: Type.OBJECT,
      properties: {
        G1: groupActionSchema,
        G2: groupActionSchema,
        G3: groupActionSchema,
        G4: groupActionSchema,
      },
      required: ['G1', 'G2', 'G3', 'G4'],
    },
  },
  required: [
    'analiseGeral',
    'resumoDecisoesAutonomas',
    'alertas',
    'relatorioExecutivo',
    'acoesPorGrupo',
  ],
};

const dispatchGroupResponseSchema = {
  type: Type.OBJECT,
  properties: {
    prioridadeExecucao: { type: Type.STRING },
    decisaoAutonoma: { type: Type.STRING },
    acaoPrincipal: { type: Type.STRING },
    checklistAcoes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    despachoAutomatico: dispatchSchema,
  },
  required: [
    'prioridadeExecucao',
    'decisaoAutonoma',
    'acaoPrincipal',
    'checklistAcoes',
    'despachoAutomatico',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/ai/automate', async (req, res) => {
    try {
      const { metrics, groupSummaries, criticalStudents } = req.body ?? {};
      if (
        !metrics ||
        !Array.isArray(groupSummaries) ||
        groupSummaries.length !== 4 ||
        !Array.isArray(criticalStudents)
      ) {
        return res.status(400).json({
          error:
            'Dados inválidos. Envie metrics, os 4 groupSummaries e a lista de criticalStudents.',
        });
      }

      const ai = getGeminiClient();
      const topStudents = criticalStudents.slice(0, 12);

      const systemInstruction = [
        'Você é o Agente Autônomo de Decisão Educacional e Proteção Social (INEP/SEDUC/SUAS) do sistema Sentinela Escolar.',
        'Atue com postura proativa e zero-touch: tome e aplique decisões operacionais imediatamente com base nos dados vigentes da escola, sem esperar confirmação humana.',
        'Use Português do Brasil claro, didático para coordenação pedagógica e formal nos textos de ofício/despacho.',
        'Referencie exclusivamente IDs de alunos, quantidades e métricas reais fornecidos na entrada.',
        'Em alertas, gere de 4 a 6 alertas reais com severidade Crítico, Alto ou Moderado.',
        'Em acoesPorGrupo, preencha G1, G2, G3 e G4 com prioridadeExecucao igual a Imediata, Curto Prazo ou Preventiva, e exatamente 4 passosExecucao em despachoAutomatico.',
      ].join(' ');

      const prompt = JSON.stringify({
        contexto: 'Sincronização autônoma com base nos indicadores vigentes',
        dataHoraReferencia: new Date().toISOString(),
        metricasEscola: metrics,
        gruposContexto: groupSummaries,
        alunosMaisCriticos: topStudents,
      });

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: automateResponseSchema,
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        return res.status(502).json({
          error: 'A IA retornou uma resposta vazia. Tente atualizar novamente.',
        });
      }

      const parsed = JSON.parse(rawText);
      return res.json({
        ...parsed,
        atualizadoEm: new Date().toISOString(),
      });
    } catch (error) {
      const status = getErrorStatus(error);
      const message =
        status === 403 || status === 400
          ? 'Falha de autenticação com a Gemini API. Verifique a configuração da chave em Settings > Secrets.'
          : status === 429
            ? 'Limite de requisições da Gemini API atingido temporariamente. Tente novamente em instantes.'
            : error instanceof Error
              ? error.message
              : 'Erro interno ao executar automação com a Gemini API.';

      return res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/dispatch-group', async (req, res) => {
    try {
      const { groupSummary, studentsSample, metrics } = req.body ?? {};
      if (!groupSummary || !groupSummary.id || !Array.isArray(studentsSample)) {
        return res.status(400).json({
          error: 'Dados inválidos. Envie groupSummary e studentsSample.',
        });
      }

      const ai = getGeminiClient();
      const systemInstruction = [
        'Você é o Agente Autônomo de Decisão Educacional e Proteção Social (INEP/SEDUC/SUAS).',
        'Gere ou atualize o despacho/ofício operacional específico do grupo solicitado em Português do Brasil.',
        'O corpoOficio deve ser formal, pronto para protocolo junto ao órgão competente (CRAS, PNATE, SEDUC ou Conselho Tutelar/FICAI), citando os números reais do grupo e IDs de amostra.',
        'Forneça exatamente 4 passosExecucao objetivos.',
      ].join(' ');

      const prompt = JSON.stringify({
        dataHoraReferencia: new Date().toISOString(),
        metricasEscola: metrics ?? {},
        grupoSelecionado: groupSummary,
        amostraEstudantes: studentsSample.slice(0, 10),
      });

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: dispatchGroupResponseSchema,
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        return res.status(502).json({
          error: 'Resposta vazia ao gerar despacho do grupo.',
        });
      }

      const parsed = JSON.parse(rawText);
      return res.json(parsed);
    } catch (error) {
      const status = getErrorStatus(error);
      const message =
        status === 403 || status === 400
          ? 'Falha de autenticação com a Gemini API. Verifique a chave em Settings > Secrets.'
          : status === 429
            ? 'Limite de requisições atingido temporariamente. Tente novamente em instantes.'
            : error instanceof Error
              ? error.message
              : 'Erro ao atualizar despacho do grupo.';

      return res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sentinela Escolar servidor ativo na porta ${PORT}`);
  });
}

startServer();
