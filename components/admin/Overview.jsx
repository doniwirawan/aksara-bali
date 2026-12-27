import { ArrowRight } from 'lucide-react'
import ActivityChart from '../ActivityChart'
import { Empty, Head2, Stats, day, useLoad } from './shared'

const LEVEL = { easy: 'Mudah', medium: 'Sedang', hard: 'Sulit', all: 'Semua tingkat' }

export default function Overview({ report, overview, refresh, go }) {
  const conversions = useLoad('/api/conversions', report)
  const quiz = useLoad('/api/quiz-results', report)
  const writing = useLoad('/api/writing-checks', report)
  const busy = conversions.busy || quiz.busy || writing.busy
  const w = writing.data

  const todo = overview && [
    [overview.suggestions, 'usulan kamus menunggu ditinjau', 'kamus'],
    [overview.applications, 'orang melamar jadi pengelola', 'users'],
    [overview.drafts, 'artikel masih draf', 'blog'],
  ].filter(([n]) => n > 0)

  return (
    <>
      <Head2 title="Ringkasan" busy={busy} onReload={() => { refresh(); conversions.reload(); quiz.reload(); writing.reload() }} />

      <section className="dash-card">
        <h2 className="dash-card__title">Perlu ditindak</h2>
        {!todo ? <Empty>Memuat...</Empty> : todo.length === 0 ? <Empty>Tidak ada yang menunggu. Usulan kata dan lamaran pengelola baru akan muncul di sini.</Empty> : (
          <ul className="adm-todo">
            {todo.map(([n, label, tab]) => <li key={tab}><button type="button" onClick={() => go(tab)}><strong>{n}</strong> {label} <ArrowRight size={16} /></button></li>)}
          </ul>
        )}
      </section>

      <section className="dash-card">
        <h2 className="dash-card__title">Pemakaian</h2>
        <Stats items={[
          [conversions.data?.total, 'konversi'], [quiz.data?.totalSessions, 'sesi kuis'],
          [quiz.data?.totalSessions ? `${quiz.data.avgAccuracy}%` : '–', 'rata-rata akurasi kuis'], [quiz.data?.bestStreak, 'jawaban benar beruntun'],
          [w?.total, 'latihan tulis'], [w?.total ? `${Math.round(w.passed / w.total * 100)}%` : '–', 'latihan tulis lulus'],
          [overview?.users, 'akun'], [overview?.emails, 'email terkumpul'],
        ]} />
        {overview && <ActivityChart days={overview.days} locale="id" />}
      </section>

      <section className="dash-card">
        <h2 className="dash-card__title">Kuis terakhir</h2>
        {!quiz.data ? <Empty>Memuat...</Empty> : quiz.data.recentSessions.length === 0 ? <Empty>Belum ada sesi kuis.</Empty> : (
          <div className="adm-scroll">
            <table className="adm-table">
              <thead><tr><th>Waktu</th><th>Tingkat</th><th className="is-number">Skor</th><th className="is-number">Akurasi</th><th className="is-number">Beruntun</th></tr></thead>
              <tbody>
                {quiz.data.recentSessions.map((s, i) => (
                  <tr key={i}><td>{day(s.created_at)}</td><td>{LEVEL[s.difficulty] || s.difficulty}</td><td className="is-number">{s.score}/{s.total}</td><td className="is-number">{s.accuracy}%</td><td className="is-number">{s.max_streak}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
