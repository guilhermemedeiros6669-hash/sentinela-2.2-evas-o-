import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { PUBLIC_POLICIES } from '../data/policies';
import { PublicPolicyItem, StudentAssessment } from '../types/school';

interface PoliticasPublicasTabProps {
  students: StudentAssessment[];
  onSelectStudent: (studentId: string) => void;
}

type SphereFilter = 'Todas' | PublicPolicyItem['esfera'];

export const PoliticasPublicasTab: React.FC<PoliticasPublicasTabProps> = ({
  students,
  onSelectStudent,
}) => {
  const [sphere, setSphere] = useState<SphereFilter>('Todas');

  const filteredPolicies = PUBLIC_POLICIES.filter((p) =>
    sphere === 'Todas' ? true : p.esfera === sphere
  );

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Catálogo de Políticas Públicas Vinculadas
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Cada programa é cruzado automaticamente com os critérios dos estudantes ativos na base escolar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-950 p-1">
            {(
              [
                'Todas',
                'Federal / Estadual',
                'Municipal / Intersetorial',
                'Sistema de Garantia',
              ] as const
            ).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setSphere(opt)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  sphere === opt
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        {filteredPolicies.map((policy) => {
          const eligible = students
            .filter((s) => policy.isEligible(s))
            .sort((a, b) => b.riscoPct - a.riscoPct);

          return (
            <article
              key={policy.id}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900 p-5"
            >
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-xs font-medium text-sky-400">
                    {policy.esfera} · {policy.sigla}
                  </p>
                  <span className="font-mono text-xs text-slate-300 tabular-nums">
                    {eligible.length} elegíveis
                  </span>
                </div>

                <h3 className="mt-1.5 font-display text-base font-semibold text-white">
                  {policy.nome}
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  {policy.objetivo}
                </p>

                <div className="mt-3 rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs">
                  <span className="text-slate-400">Critério de acionamento: </span>
                  <span className="text-slate-200">{policy.criterioElegibilidade}</span>
                  <p className="mt-1 text-slate-400">
                    Grupos prioritários: {policy.gruposRelacionados.join(', ')}
                  </p>
                </div>
              </div>

              <div className="mt-4 border-t border-slate-800 pt-3">
                <p className="mb-2 text-xs text-slate-400">
                  Estudantes prioritários (clique para abrir o prontuário):
                </p>
                {eligible.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Nenhum estudante elegível na amostra atual.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {eligible.slice(0, 10).map((s) => (
                      <button
                        key={s.ID_Aluno}
                        type="button"
                        onClick={() => onSelectStudent(s.ID_Aluno)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-950 px-2.5 py-1 font-mono text-xs text-sky-400 transition-colors hover:border-sky-500/60 hover:text-sky-300"
                      >
                        {s.ID_Aluno}
                        <span className="text-slate-500">({s.riscoPct}%)</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    ))}
                    {eligible.length > 10 && (
                      <span className="self-center px-1 text-xs text-slate-400 tabular-nums">
                        +{eligible.length - 10} alunos
                      </span>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
};
