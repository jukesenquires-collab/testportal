import { useState } from 'react'
import s from './Page.module.css'
import Button from '../ui/Button.jsx'
import { Field } from '../ui/Field.jsx'
import { useModal } from '../ui/Modal.jsx'
import { useStore, save } from '../lib/state.js'
import { acct, nick, sLvl, slog } from '../lib/staff.js'
import { toast } from '../lib/toast.js'
import { hm } from '../lib/format.js'

function PostForm({ onDone }) {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const S = useStore()
  const submit = (e) => {
    e.preventDefault()
    const a = acct()
    if (sLvl(a) < 2) { toast('Development Team and above can post.', true); return }
    S.news.push({ id: Math.max(0, ...S.news.map((x) => +x.id || 0)) + 1, title: title.trim(), body: body.trim(), ts: Date.now(), by: nick(a) })
    slog(`Posted "${title.trim()}"`)
    save(); onDone(); toast('Post published.')
  }
  return (
    <form onSubmit={submit}>
      <Field label="Title"><input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={90} /></Field>
      <Field label="Message"><textarea rows={6} value={body} onChange={(e) => setBody(e.target.value)} required maxLength={2000} /></Field>
      <Button type="submit">Publish post</Button>
    </form>
  )
}

export default function Development() {
  const S = useStore()
  const modal = useModal()
  const a = acct()
  const posts = S.news.slice().sort((x, y) => y.ts - x.ts)

  const del = (p) => modal.confirm({
    title: 'Delete post', message: 'This removes the post from the site.', danger: true,
    action: () => {
      if (!(sLvl(a) >= 4 || p.by === nick(a))) { toast('You cannot delete this post.', true); return }
      S.news = S.news.filter((x) => x.id !== p.id)
      slog(`Deleted post "${p.title}"`)
      save(); toast('Post deleted.')
    },
  })

  return (
    <div className={s.page}>
      <h1 className={s.h}>Development</h1>
      <p className={s.lead}>News and updates from the team.</p>
      {sLvl(a) >= 2 && <p><Button onClick={() => modal.open({ title: 'New post', body: <PostForm onDone={modal.close} /> })}>New post</Button></p>}
      {posts.length ? posts.map((p) => (
        <article key={p.id} className={s.post}>
          <h3>{p.title}</h3>
          <p style={{ color: 'var(--muted)', fontSize: '.9rem', margin: '0 0 6px' }}>{hm(p.ts)} &middot; {p.by}</p>
          <p className={s.body}>{p.body}</p>
          {a && (sLvl(a) >= 4 || p.by === nick(a)) && <p><Button variant="red" small onClick={() => del(p)}>Delete post</Button></p>}
        </article>
      )) : <p style={{ color: 'var(--muted)' }}>No updates have been posted yet.</p>}
    </div>
  )
}
