export interface PythonModuleFile {
  filename: string;
  titulo: string;
  descricao: string;
  language: 'python' | 'text';
  content: string;
}

export const PYTHON_COLAB_MODULES: PythonModuleFile[] = [
  {
    filename: 'data_inep.py',
    titulo: 'Gerador de Microdados Inspirados no INEP',
    descricao:
      'Gera amostra reproduzível de 260 estudantes com 4 variáveis acadêmicas e 4 variáveis sociais do Censo Escolar / INSE.',
    language: 'python',
    content: `import numpy as np
import pandas as pd


def gerar_microdados_inep(seed: int = 2026, n_alunos: int = 260) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    series = ["9º Ano EF", "1ª Série EM", "2ª Série EM", "3ª Série EM"]
    idade_base = {"9º Ano EF": 14, "1ª Série EM": 15, "2ª Série EM": 16, "3ª Série EM": 17}

    registros = []
    for i in range(n_alunos):
        serie = series[int(rng.integers(0, len(series)))]
        inse = int(rng.choice([1, 2, 3, 4, 5, 6, 7], p=[0.18, 0.26, 0.28, 0.16, 0.08, 0.03, 0.01]))
        prob_noturno = 0.04 if serie == "9º Ano EF" else (0.44 if inse <= 2 else 0.22)
        turno_noturno = int(rng.random() < prob_noturno)

        reprov = int(rng.choice([0, 1, 2, 3], p=[0.52, 0.24, 0.14, 0.10]))
        distorcao = int(np.clip(reprov + (1 if rng.random() < (0.22 + 0.18 * turno_noturno) else 0), 0, 4))
        idade = idade_base[serie] + distorcao

        barreira_transporte = int(rng.choice([0, 1, 2], p=[0.62, 0.22, 0.16] if inse <= 2 else [0.72, 0.18, 0.10]))
        estresse = (
            (16 if barreira_transporte == 2 else (6 if barreira_transporte == 1 else 0))
            + 7 * turno_noturno
            + (5 if inse <= 2 else 0)
            + 2.5 * distorcao
        )
        freq = float(np.clip(94 - estresse * (0.4 + rng.random() * 0.9) - rng.random() * 14, 40, 100))
        faltas_seq = int(np.clip(rng.integers(6, 20) if freq < 65 else (rng.integers(2, 9) if freq < 78 else rng.integers(0, 3)), 0, 25))
        media = float(np.clip(7.9 - 0.85 * reprov - 0.35 * distorcao - 0.055 * (100 - freq) + rng.normal(0, 0.8), 1.5, 9.8))

        logit = (
            -2.35
            + (78 - freq) * 0.085
            + (5.8 - media) * 0.42
            + faltas_seq * 0.19
            + reprov * 0.48
            + distorcao * 0.44
            + turno_noturno * 0.78
            + (0.85 if inse <= 2 else (0.25 if inse == 3 else -0.35))
            + (1.15 if barreira_transporte == 2 else (0.45 if barreira_transporte == 1 else 0))
        )
        prob_evasao = 1.0 / (1.0 + np.exp(-logit))
        status_evasao = int(rng.random() < prob_evasao)

        registros.append({
            "ID_Aluno": f"EST-{i+1:04d}",
            "Serie_Etapa": serie,
            "Idade": idade,
            "Frequencia_Pct": round(freq, 1),
            "Media_Notas": round(media, 1),
            "Faltas_Consecutivas": faltas_seq,
            "Historico_Reprovacoes": reprov,
            "Distorcao_Idade_Serie": distorcao,
            "Turno_Noturno": turno_noturno,
            "INSE_Nivel": inse,
            "Barreira_Transporte": barreira_transporte,
            "Status_Evasao": status_evasao,
        })

    return pd.DataFrame(registros)
`,
  },
  {
    filename: 'modelo_rf.py',
    titulo: 'Treinamento Random Forest e Explicabilidade',
    descricao:
      'Executa split estratificado 75/25, calcula métricas de classificação, matriz de confusão e peso das variáveis sociais INEP.',
    language: 'python',
    content: `import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score
from sklearn.model_selection import train_test_split

FEATURES = [
    "Frequencia_Pct",
    "Media_Notas",
    "Faltas_Consecutivas",
    "Historico_Reprovacoes",
    "Distorcao_Idade_Serie",
    "Turno_Noturno",
    "INSE_Nivel",
    "Barreira_Transporte",
]

SOCIAIS_INEP = {
    "Distorcao_Idade_Serie",
    "Turno_Noturno",
    "INSE_Nivel",
    "Barreira_Transporte",
}


def treinar_random_forest(df: pd.DataFrame, seed: int = 2026):
    X = df[FEATURES]
    y = df["Status_Evasao"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, stratify=y, random_state=seed
    )

    clf = RandomForestClassifier(
        n_estimators=120, max_depth=6, min_samples_split=6, random_state=seed
    )
    clf.fit(X_train, y_train)
    y_pred = clf.predict(X_test)

    importancias = pd.DataFrame({
        "variavel": FEATURES,
        "categoria": ["Social (INEP)" if f in SOCIAIS_INEP else "Acadêmica" for f in FEATURES],
        "importancia_pct": (clf.feature_importances_ * 100).round(1),
    }).sort_values("importancia_pct", ascending=False)

    metricas = {
        "acuracia": round(accuracy_score(y_test, y_pred) * 100, 1),
        "precisao": round(precision_score(y_test, y_pred, zero_division=0) * 100, 1),
        "recall": round(recall_score(y_test, y_pred, zero_division=0) * 100, 1),
        "f1": round(f1_score(y_test, y_pred, zero_division=0) * 100, 1),
        "matriz_confusao": confusion_matrix(y_test, y_pred).tolist(),
        "peso_social_inep": round(importancias[importancias["categoria"] == "Social (INEP)"]["importancia_pct"].sum(), 1),
    }

    df_scored = df.copy()
    df_scored["Risco_Pct"] = (clf.predict_proba(X)[:, 1] * 100).round(1)
    return clf, metricas, importancias, df_scored
`,
  },
  {
    filename: 'plano_intervencao.py',
    titulo: 'Agrupamento por Contexto e Plano Individual',
    descricao:
      'Classifica estudantes em G1–G4 conforme a necessidade dominante e gera ações individuais vinculadas às políticas públicas.',
    language: 'python',
    content: `import pandas as pd


def classificar_grupo_contexto(row: pd.Series) -> str:
    risco = float(row.get("Risco_Pct", 0))
    freq = float(row["Frequencia_Pct"])
    faltas = int(row["Faltas_Consecutivas"])
    transp = int(row["Barreira_Transporte"])
    noturno = int(row["Turno_Noturno"])
    inse = int(row["INSE_Nivel"])
    distorcao = int(row["Distorcao_Idade_Serie"])
    reprov = int(row["Historico_Reprovacoes"])
    media = float(row["Media_Notas"])

    if risco < 35 and freq >= 75 and faltas < 5 and transp < 2 and distorcao < 2:
        return "G4"

    s_g2 = (4.2 if transp == 2 else (1.8 if transp == 1 else 0)) + (3.4 if faltas >= 6 else (1.8 if faltas >= 4 else 0)) + (3.2 if freq < 70 else (1.9 if freq < 75 else 0))
    s_g1 = (3.3 if noturno == 1 else 0) + (3.2 if inse == 1 else (2.1 if inse == 2 else 0))
    s_g3 = (3.2 if distorcao >= 2 else 0) + (2.8 if reprov >= 2 else (1.4 if reprov == 1 else 0)) + (2.4 if media < 5.0 else 0)

    if s_g2 >= s_g1 and s_g2 >= s_g3 and s_g2 >= 1.8:
        return "G2"
    if s_g1 >= s_g2 and s_g1 >= s_g3 and s_g1 >= 2.0:
        return "G1"
    if s_g3 >= 1.8:
        return "G3"
    return "G4"


def gerar_plano_aluno(row: pd.Series) -> list[str]:
    acoes = []
    if row["Faltas_Consecutivas"] >= 5 or row["Frequencia_Pct"] < 75 or row["Barreira_Transporte"] >= 1:
        acoes.append("Acionar Busca Ativa Escolar / FICAI e verificar rota PNATE ou Passe Livre.")
    if row["INSE_Nivel"] <= 2 or row["Turno_Noturno"] == 1:
        acoes.append("Articular CRAS/CadÚnico, Pé-de-Meia, PNAE Noturno e Jovem Aprendiz.")
    if row["Distorcao_Idade_Serie"] >= 2 or row["Historico_Reprovacoes"] >= 1 or row["Media_Notas"] < 5.5:
        acoes.append("Encaminhar para Correção de Fluxo SEDUC, recomposição no contraturno ou AEE/EJA.")
    if not acoes:
        acoes.append("Manter monitoramento preventivo no Sistema Presença e ações do PSE.")
    return acoes
`,
  },
  {
    filename: 'grupos_ia.py',
    titulo: 'Agente Autônomo Gemini API (Despachos e Alertas)',
    descricao:
      'Integração server-side com google-genai gerando JSON estruturado com decisões autônomas, alertas e ofícios prontos.',
    language: 'python',
    content: `import json
import os
from google import genai
from google.genai import types


def executar_automacao_ia(resumo_escola: dict, resumo_grupos: list, criticos: list) -> dict:
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("Defina a variável de ambiente GEMINI_API_KEY antes de executar.")

    client = genai.Client(api_key=api_key)
    prompt = f"""
    Atue como Agente Autônomo de Decisão Educacional e Proteção Social (INEP/SEDUC/SUAS).
    Analise os indicadores abaixo e emita decisões já aplicadas, alertas priorizados,
    relatório executivo em Markdown e despachos formais para os grupos G1, G2, G3 e G4.

    Resumo da Escola: {json.dumps(resumo_escola, ensure_ascii=False)}
    Grupos de Contexto: {json.dumps(resumo_grupos, ensure_ascii=False)}
    12 Alunos Mais Críticos: {json.dumps(criticos, ensure_ascii=False)}
    """

    resp = client.models.generate_content(
        model="gemini-4-hydrogen",
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
        ),
    )
    return json.loads(resp.text)
`,
  },
  {
    filename: 'app.py',
    titulo: 'Aplicação Streamlit Principal',
    descricao:
      'Interface web em Python/Streamlit conectando os microdados INEP, Random Forest, grupos de contexto e despachos da IA.',
    language: 'python',
    content: `import streamlit as st
from data_inep import gerar_microdados_inep
from modelo_rf import treinar_random_forest
from plano_intervencao import classificar_grupo_contexto, gerar_plano_aluno

st.set_page_config(page_title="Sentinela Escolar — INEP", layout="wide")
st.title("Sentinela Escolar — Alerta Precoce de Evasão")

seed = st.sidebar.number_input("Semente INEP", min_value=1, max_value=99999, value=2026)
df = gerar_microdados_inep(seed=int(seed))
clf, metricas, importancias, df_scored = treinar_random_forest(df, seed=int(seed))
df_scored["Grupo"] = df_scored.apply(classificar_grupo_contexto, axis=1)

col1, col2, col3, col4 = st.columns(4)
col1.metric("Estudantes", len(df_scored))
col2.metric("Alto Risco (≥ 65%)", int((df_scored["Risco_Pct"] >= 65).sum()))
col3.metric("Acurácia RF", f"{metricas['acuracia']}%")
col4.metric("Peso Social INEP", f"{metricas['peso_social_inep']}%")

st.subheader("Distribuição dos Grupos de Contexto")
st.bar_chart(df_scored["Grupo"].value_counts().sort_index())

st.subheader("Estudantes em Maior Risco")
top_alunos = df_scored.sort_values("Risco_Pct", ascending=False).head(15)
st.dataframe(top_alunos[["ID_Aluno", "Serie_Etapa", "Grupo", "Risco_Pct", "Frequencia_Pct", "INSE_Nivel", "Barreira_Transporte"]], use_container_width=True)

aluno_id = st.selectbox("Inspecionar Plano Individual", top_alunos["ID_Aluno"].tolist())
sel = df_scored[df_scored["ID_Aluno"] == aluno_id].iloc[0]
for acao in gerar_plano_aluno(sel):
    st.info(acao)
`,
  },
  {
    filename: 'run_ngrok.py',
    titulo: 'Publicação com URL Pública via ngrok',
    descricao:
      'Inicia o servidor Streamlit no Colab ou servidor local e cria túnel HTTPS público via pyngrok.',
    language: 'python',
    content: `import os
import subprocess
import time
from pyngrok import ngrok


def iniciar_com_ngrok():
    token = os.environ.get("NGROK_AUTHTOKEN")
    if token:
        ngrok.set_auth_token(token)

    proc = subprocess.Popen(
        ["streamlit", "run", "app.py", "--server.port", "8501", "--server.headless", "true"]
    )
    time.sleep(3)
    public_url = ngrok.connect(8501, "http")
    print(f"Sentinela Escolar publicado em: {public_url.public_url}")
    proc.wait()


if __name__ == "__main__":
    iniciar_com_ngrok()
`,
  },
  {
    filename: 'requirements.txt',
    titulo: 'Dependências Python',
    descricao: 'Lista de pacotes necessários para executar em Google Colab ou ambiente local.',
    language: 'text',
    content: `streamlit>=1.39.0
pandas>=2.2.0
numpy>=1.26.0
scikit-learn>=1.5.0
google-genai>=1.0.0
pyngrok>=7.2.0
`,
  },
];
