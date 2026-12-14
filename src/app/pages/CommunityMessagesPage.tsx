import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { userApi } from '../api'
import { MomAppBar } from '../components/ui'
import { PremiumWall, messageWall, useHasFeature } from '../components/PremiumWall'
import { appPath } from '../routes'
import { formatRelative } from '../lib/formatRelative'

export function CommunityMessagesPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const withId = params.get('with') ?? ''
  const feature = params.get('feature') === 'clinician_consult' ? 'clinician_consult' : 'community_dm'
  const access = useHasFeature(withId ? feature : 'community_dm')
  const [threads, setThreads] = useState<
    { user_id: string; display_name: string; body: string; created_at: string; unread: boolean }[]
  >([])
  const [messages, setMessages] = useState<
    { id: string; body: string; created_at: string; mine: boolean }[]
  >([])
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (access !== 'yes') {
      setLoading(false)
      return
    }
    setLoading(true)
    if (!withId) {
      userApi
        .getMessageThreads()
        .then((r) => setThreads(r.threads ?? []))
        .catch((e) => setError(e instanceof Error ? e.message : 'Could not load messages'))
        .finally(() => setLoading(false))
      return
    }
    userApi
      .getCommunityMessages(withId)
      .then((r) => setMessages(r.messages ?? []))
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load this conversation'))
      .finally(() => setLoading(false))
  }, [access, withId])

  async function send() {
    if (!withId || !draft.trim()) return
    setError('')
    try {
      const saved = await userApi.sendMessage(withId, draft.trim())
      setMessages((prev) => [...prev, saved])
      setDraft('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send that message')
    }
  }

  const wall = messageWall(feature)
  const blocked = access === 'no'

  return (
    <div className="user-app-content--no-nav">
      <MomAppBar pageTitle={withId ? 'Message' : 'Messages'} onBack={() => navigate(appPath('community'))} />
      <div style={{ padding: 16 }}>
        {access === 'loading' || loading ? (
          <div className="u-center-page"><div className="u-spinner" /></div>
        ) : blocked ? (
          <PremiumWall title={wall.title} body={wall.body} />
        ) : withId ? (
          <>
            {error && <div className="u-alert u-alert--error">{error}</div>}
            {messages.length === 0 && <p className="u-muted">No messages yet. Write the first one.</p>}
            {messages.map((m) => (
              <div key={m.id} className="app-card app-card--outlined" style={{ marginBottom: 8, marginLeft: m.mine ? 32 : 0, marginRight: m.mine ? 0 : 32 }}>
                <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{m.body}</p>
                <div className="u-caption" style={{ marginTop: 4 }}>{formatRelative(m.created_at)}</div>
              </div>
            ))}
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <input className="app-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a message" style={{ flex: 1 }} />
              <button type="button" className="app-btn app-btn--outline" onClick={send}>Send</button>
            </div>
          </>
        ) : (
          <>
            {error && <div className="u-alert u-alert--error">{error}</div>}
            {threads.length === 0 && <p className="u-muted">You have no messages yet. Open a person’s post and choose Message.</p>}
            {threads.map((t) => (
              <Link key={t.user_id} to={appPath(`community/messages?with=${t.user_id}`)} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div className="app-card app-card--outlined" style={{ marginBottom: 8 }}>
                  <strong>{t.display_name}</strong>
                  {t.unread && <span className="u-caption"> · New</span>}
                  <p className="u-muted" style={{ margin: '4px 0 0' }}>{t.body}</p>
                </div>
              </Link>
            ))}
          </>
        )}
      </div>
    </div>
  )
}
