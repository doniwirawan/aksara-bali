import { contributorPath } from '../../utils/contributorPath'
import { useState } from 'react'
import { Confirm, Dialog, Empty, Field, Filters, Head2, day, has, number, useLoad } from './shared'

export default function Accounts({ report, send, me }) {
  const { data, busy, reload } = useLoad('/api/admin-users', report)
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState('all')
  const [removing, setRemoving] = useState(null)
  const [naming, setNaming] = useState(null)

  const users = data || []
  const groups = {
    all: () => true,
    applied: (u) => !!u.maintainer_applied_at,
    maintainer: (u) => u.role === 'maintainer',
    unverified: (u) => !u.email_confirmed_at,
  }
  const count = (g) => users.filter(groups[g]).length
  const shown = users.filter(u => groups[group](u) && has(`${u.email} ${u.display_name || ''}`, search))
  const setRole = async (u, role, done) => { if (await send('/api/admin-users', 'PUT', { id: u.id, role }, done)) reload() }

  return (
    <>
      <Head2 title="Pengguna" busy={busy} onReload={reload}
        note={<>Pengelola meninjau usulan kata di <a href="/contribute/">halaman kontribusi</a>. Orang harus mendaftar dulu sebelum bisa dijadikan pengelola, dan hanya yang punya nama publik tampil di halaman itu.</>} />
      <Filters search={search} onSearch={setSearch} placeholder="Cari email atau nama" value={group} onChange={setGroup}
        options={[['all', 'Semua', users.length], ['applied', 'Lamaran', count('applied')], ['maintainer', 'Pengelola', count('maintainer')], ['unverified', 'Belum verifikasi', count('unverified')]]} />
      {!data ? busy && <Empty>Memuat...</Empty> : shown.length === 0 ? <Empty>{group === 'applied' && !search ? 'Tidak ada lamaran pengelola yang menunggu.' : 'Tidak ada akun yang cocok.'}</Empty> : (
        <ul className="adm-list">
          {shown.map(u => {
            const name = u.display_name || u.email
            return (
              <li key={u.id}>
                <div className="adm-list__main">
                  <h2>{name}</h2>
                  <p>
                    {u.email === me ? <span className="adm-tag is-ok">Anda, admin</span> : <span className={`adm-tag ${u.role === 'maintainer' ? 'is-ok' : ''}`}>{u.role === 'maintainer' ? 'Pengelola' : 'Pendukung'}</span>}
                    {!u.email_confirmed_at && <> <span className="adm-tag is-warn">Email belum diverifikasi</span></>}
                    {!u.display_name && <> <span className="adm-tag">Tanpa nama publik</span></>}
                    {u.display_name && ` ${u.email}`}
                  </p>
                  <p>{number(u.conversions)} konversi · {number(u.quizzes)} kuis · {number(u.writings)} latihan tulis · bergabung {day(u.created_at)} · {u.last_sign_in_at ? `masuk terakhir ${day(u.last_sign_in_at)}` : 'belum pernah masuk'}</p>
                  {u.maintainer_applied_at && <p className="adm-quote">Melamar jadi pengelola {day(u.maintainer_applied_at)}{u.maintainer_reason ? `: ${u.maintainer_reason}` : ', tanpa alasan.'}</p>}
                </div>
                <div className="adm-actions">
                  {u.display_name && <a className="dash-button is-quiet" href={contributorPath(u.display_name)} target="_blank" rel="noreferrer">Lihat halaman</a>}
                  <button type="button" className="dash-button is-quiet" onClick={() => setNaming({ ...u, name: u.display_name || '' })}>Ubah nama</button>
                  {u.email !== me && <>
                    {u.role === 'maintainer'
                      ? <button type="button" className="dash-button is-quiet" onClick={() => setRole(u, 'supporter', `${name} bukan pengelola lagi.`)}>Cabut peran pengelola</button>
                      : <button type="button" className={`dash-button${u.maintainer_applied_at ? '' : ' is-quiet'}`} onClick={() => setRole(u, 'maintainer', `${name} sekarang pengelola.`)}>Jadikan pengelola</button>}
                    {u.maintainer_applied_at && <button type="button" className="dash-button is-quiet" onClick={() => setRole(u, 'supporter', 'Lamaran ditolak.')}>Tolak lamaran</button>}
                    <button type="button" className="dash-button is-quiet adm-remove" onClick={() => setRemoving(u)}>Hapus akun</button>
                  </>}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {naming && (
        <Dialog title="Ubah nama publik" onClose={() => setNaming(null)}>
          <form onSubmit={async (e) => {
            e.preventDefault()
            if (await send('/api/admin-users', 'PUT', { id: naming.id, displayName: naming.name }, 'Nama publik tersimpan.')) { setNaming(null); reload() }
          }}>
            <Field label="Nama publik" hint={`Untuk ${naming.email}. Kosongkan agar tidak tampil di halaman kontribusi.`}>
              <input className="adm-input" value={naming.name} minLength={2} maxLength={40} autoFocus onChange={e => setNaming({ ...naming, name: e.target.value })} />
            </Field>
            <div className="adm-actions">
              <button type="button" className="dash-button is-quiet" onClick={() => setNaming(null)}>Batal</button>
              <button type="submit" className="dash-button">Simpan</button>
            </div>
          </form>
        </Dialog>
      )}
      {removing && <Confirm title="Hapus akun?" text={`Akun ${removing.email} dan kunci API-nya dihapus permanen. Usulan kata yang sudah diterima tetap ada tanpa nama.`} action="Hapus akun" onClose={() => setRemoving(null)}
        onConfirm={async () => { if (await send('/api/admin-users', 'DELETE', { id: removing.id }, 'Akun dihapus.')) reload() }} />}
    </>
  )
}
