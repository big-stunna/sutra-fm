import { motion } from 'framer-motion';
import { CheckCircle2, Flame } from 'lucide-react';
import { useLearning } from '../../context/LearningContext';
import type { UniverseExperience } from '../../data/learningUniverse';
import { WeeklyActivity } from './WeeklyActivity';

interface MyLearningViewProps {
  onOpenExperience: (exp: UniverseExperience) => void;
}

export function MyLearningView({ onOpenExperience }: MyLearningViewProps) {
  const { allExperiences, state, completedCount, weeklyTotalMinutes } = useLearning();
  const completedList = allExperiences.filter((e) => state.records[e.id]?.completed);
  const inProgressList = allExperiences.filter((e) => {
    const rec = state.records[e.id];
    return rec && rec.progress > 0 && !rec.completed;
  });
  const quizResults = allExperiences.filter((e) => state.records[e.id]?.quizCompleted);
  const avgQuizPct =
    quizResults.length > 0
      ? Math.round((quizResults.reduce((s, e) => s + (state.records[e.id]?.quizScore ?? 0), 0) / (quizResults.length * 3)) * 100)
      : 0;

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div>
        <p className="text-xs font-medium text-[var(--accent-primary)] mb-1.5">Progress & insights</p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)]">My Learning</h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">Track completed sessions, quiz results, and your steady learning rhythm.</p>
      </div>

      <div className="surface-card rounded-2xl p-6 grid grid-cols-2 lg:grid-cols-4 gap-6 soft-elevation">
        <div>
          <p className="text-xs text-[var(--text-muted)]">Completed</p>
          <p className="mt-1 font-mono font-tabular text-2xl font-semibold text-[var(--text-heading)]">{completedCount}</p>
        </div>
        <div>
          <p className="text-xs text-[var(--text-muted)]">Weekly listening</p>
          <p className="mt-1 font-mono font-tabular text-2xl font-semibold text-[var(--text-heading)]">
            {Math.floor(weeklyTotalMinutes / 60)}h {weeklyTotalMinutes % 60}m
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--text-muted)]">Average quiz score</p>
          <p className="mt-1 font-mono font-tabular text-2xl font-semibold text-[var(--accent-success)]">
            {quizResults.length > 0 ? `${avgQuizPct}%` : '—'}
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            Best streak
          </p>
          <p className="mt-1 font-mono font-tabular text-2xl font-semibold text-[var(--text-heading)]">{state.longestStreak} days</p>
        </div>
      </div>

      <WeeklyActivity />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <section className="surface-card rounded-2xl p-6">
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-heading)] mb-4">In progress ({inProgressList.length})</h2>
            {inProgressList.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                No lessons in progress yet. Start any uploaded or sample lesson to pick up where you left off.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {inProgressList.map((exp) => (
                  <div key={exp.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--text-heading)] truncate">{exp.title}</p>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        {exp.contentType} · {exp.language} · <span className="font-mono font-tabular">{state.records[exp.id]?.progress ?? 0}%</span>
                      </p>
                    </div>
                    <button type="button" onClick={() => onOpenExperience(exp)} className="text-xs font-semibold text-[var(--accent-primary)] cursor-pointer">
                      Resume
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="surface-card rounded-2xl p-6">
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-heading)] mb-4">Completed ({completedList.length})</h2>
            {completedList.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                Completed sessions will appear here once you finish listening or mark a lesson complete.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {completedList.map((exp) => {
                  const rec = state.records[exp.id];
                  return (
                    <div key={exp.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-[var(--accent-success)] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[var(--text-heading)] truncate">{exp.title}</p>
                          <p className="text-xs text-[var(--text-muted)] mt-0.5">
                            {exp.language} · {rec?.quizCompleted ? `Quiz ${rec.quizScore}/3` : 'Quiz ready'}
                          </p>
                        </div>
                      </div>
                      <button type="button" onClick={() => onOpenExperience(exp)} className="text-xs font-medium text-[var(--accent-primary)] cursor-pointer">
                        Revisit
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <aside className="lg:col-span-5 surface-card rounded-2xl p-6">
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-heading)] mb-4">Recent activity</h2>
          {state.activityLog.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              No activity recorded yet. Upload a document, listen to a session, or answer a quiz to see your log here.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {state.activityLog.map((entry) => (
                <li key={entry.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <p className="text-[var(--text-main)] leading-relaxed">{entry.label}</p>
                    <p className="text-[var(--text-muted)] mt-0.5">{entry.timestamp}</p>
                  </div>
                  {entry.xp > 0 && <span className="font-mono font-tabular font-semibold text-[var(--accent-success)] shrink-0">+{entry.xp} XP</span>}
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </motion.div>
  );
}
