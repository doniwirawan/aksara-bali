import ActivityChart from '../ActivityChart'
import ApiKeys, { SkillCard } from '../ApiKeys'
import { Empty, Head2, Ranking, Stats, useLoad } from './shared'

const url = () => `/api/ai-stats?tz=${-new Date().getTimezoneOffset()}`

export default function AiUsage({ report }) {
  const { data, busy, reload } = useLoad(url(), report)
  return (
    <>
      <Head2 title="AI dan API" busy={busy} onReload={reload} note="Pencatatan dimulai 27 Desember 2026. Pemakaian sebelum itu tidak terhitung." />
      {!data ? busy && <Empty>Memuat...</Empty> : (
        <>
          <section className="dash-card">
            <h2 className="dash-card__title">Pemakaian MCP</h2>
            <Stats items={[[data.mcp.people, 'orang memakai'], [data.mcp.people30, 'orang, 30 hari terakhir'], [data.mcp.calls, 'panggilan alat'], [data.mcp.calls30, 'panggilan, 30 hari terakhir'], [data.keyHolders, 'orang punya kunci API']]} />
            <ActivityChart days={data.days} locale="id" series={{ mcp: 'panggilan' }} noun="panggilan MCP" />
          </section>
          <section className="dash-card">
            <h2 className="dash-card__title">Pemakaian REST API</h2>
            <Stats items={[[data.api.calls, 'panggilan'], [data.api.calls30, 'panggilan, 30 hari terakhir'], [data.api.keyed, 'panggilan dengan kunci API'], [data.api.people, 'orang memakai kunci'], [data.api.calls - data.api.keyed, 'panggilan tanpa akun']]} />
            <ActivityChart days={data.days} locale="id" series={{ api: 'panggilan' }} noun="panggilan API" />
            <p className="dash-note">Hanya panggilan dari program lain. Halaman situs ini sendiri, bot, dan MCP tidak ikut dihitung. Tanpa kunci, pemakainya tidak dikenali, jadi hanya jumlah panggilannya yang tercatat.</p>
          </section>
          <div className="adm-columns">
            <section className="dash-card">
              <h2 className="dash-card__title">Unduhan skill</h2>
              <Stats items={[[data.skill.downloads, 'unduhan'], [data.skill.downloads30, '30 hari terakhir']]} />
              <ActivityChart days={data.days} locale="id" series={{ skill: 'unduhan' }} noun="unduhan" />
              <p className="dash-note">Pengunjung yang sama dihitung sekali sehari, bot tidak dihitung. Pemasangan lewat perintah npx mengambil berkas dari GitHub, jadi tidak tercatat di sini.</p>
            </section>
            <Ranking title="Alamat API terpakai" items={data.endpoints} empty="Belum ada yang memakai REST API." />
            <Ranking title="Alat MCP terpakai" items={data.tools} empty="Belum ada yang memakai MCP." />
          </div>
        </>
      )}
      <SkillCard locale="id" />
      <ApiKeys locale="id" />
    </>
  )
}
