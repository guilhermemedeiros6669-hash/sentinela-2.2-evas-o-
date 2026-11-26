import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { PYTHON_COLAB_MODULES } from '../data/pythonColabModules';

export const CodigoColabTab: React.FC = () => {
  const [activeFilename, setActiveFilename] = useState(
    PYTHON_COLAB_MODULES[0].filename
  );
  const [copied, setCopied] = useState(false);

  const activeFile =
    PYTHON_COLAB_MODULES.find((f) => f.filename === activeFilename) ??
    PYTHON_COLAB_MODULES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownload = () => {
    const blob = new Blob([activeFile.content], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Guia em 3 passos com ngrok */}
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="font-display text-base font-semibold text-white">
          Publicação em Python / Streamlit com URL pública via ngrok
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Passos para executar a versão Python no Google Colab ou servidor próprio substituindo localhost por um link HTTPS público.
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
            <p className="text-xs font-medium text-sky-400">
              01. Instalar dependências
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Salve os módulos abaixo na mesma pasta e execute a instalação das bibliotecas Python.
            </p>
            <pre className="mt-2.5 overflow-x-auto rounded border border-slate-800 bg-slate-900 p-2 font-mono text-[11px] text-slate-200">
              pip install -r requirements.txt
            </pre>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
            <p className="text-xs font-medium text-amber-400">
              02. Configurar variáveis de ambiente
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Defina a chave da Gemini API e o token do ngrok no ambiente antes de subir o túnel.
            </p>
            <pre className="mt-2.5 overflow-x-auto rounded border border-slate-800 bg-slate-900 p-2 font-mono text-[11px] text-slate-200">
              export GEMINI_API_KEY=&quot;sua_chave&quot;{'\n'}export NGROK_AUTHTOKEN=&quot;seu_token&quot;
            </pre>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
            <p className="text-xs font-medium text-emerald-400">
              03. Publicar URL externa com ngrok
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Execute o inicializador para abrir o Streamlit na porta 8501 e gerar a URL pública HTTPS.
            </p>
            <pre className="mt-2.5 overflow-x-auto rounded border border-slate-800 bg-slate-900 p-2 font-mono text-[11px] text-slate-200">
              python run_ngrok.py
            </pre>
          </div>
        </div>
      </section>

      {/* Navegador de módulos Python */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900 p-4 lg:col-span-4">
          <h3 className="px-2 pb-1 font-display text-xs font-semibold text-slate-300">
            Módulos do projeto Python
          </h3>
          {PYTHON_COLAB_MODULES.map((mod) => {
            const isActive = mod.filename === activeFile.filename;
            return (
              <button
                key={mod.filename}
                type="button"
                onClick={() => {
                  setActiveFilename(mod.filename);
                  setCopied(false);
                }}
                className={`w-full rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                  isActive
                    ? 'border-sky-500/60 bg-sky-500/10 text-white'
                    : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <p className="font-mono text-xs font-semibold text-sky-400">
                  {mod.filename}
                </p>
                <p className="mt-0.5 text-xs text-slate-300">{mod.titulo}</p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-900 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-3.5">
            <div>
              <h3 className="font-mono text-sm font-semibold text-white">
                {activeFile.filename}
              </h3>
              <p className="text-xs text-slate-400">{activeFile.descricao}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:text-white"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied ? 'Copiado' : 'Copiar'}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400"
              >
                <Download className="h-3.5 w-3.5" />
                Baixar arquivo
              </button>
            </div>
          </div>

          <pre className="flex-1 overflow-auto bg-slate-950 p-5 font-mono text-xs leading-relaxed text-slate-200">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </section>
    </div>
  );
};
