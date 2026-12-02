import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { userApi } from '../api'
import { MomAppBar } from '../components/ui'
import type { AppNotification } from '../types'
import { appPath } from '../routes'

type InboxFilter = 'all' | 'facility' | 'rewards'

function isFacilityNotification(n: AppNotification): boolean {
  return n.type === 'facility_announcement' || n.type === 'facility_direct'
}

function isRewardNotification(n: AppNotification): boolean {
  return n.type === 'reward' || n.type === 'referral_reward'
}

function notificationIcon(n: AppNotification): string {
  if (n.type === 'facility_announcement') return '🏥'
  if (n.type === 'facility_direct') return '💬'
  if (n.type === 'referral_reward') return '🎁'
  switch (n.payload?.reward_kind) {
    case 'topup_code':
      return '📱'
    case 'store_discount':
      return '🏷️'
    default:
      return n.type === 'reward' ? '🎁' : '🔔'
  }
}

function facilityName(n: AppNotification): string | undefined {
  const raw = n.payload?.facility_name
  return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined
}

function RewardDetails({ n }: { n: AppNotification }) {
  const { code, value, provider, expires_at: expiresAt } = n.payload || {}
  const [copied, setCopied] = useState(false)

  if (!code && !value && !provider && !expiresAt) return null

  async function copyCode() {
    if (!code) return
    try {
      await navigator.clipboard.writeText(String(code))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <div className="inbox-reward" onClick={(e) => e.stopPropagation()} role="presentation">
      {(value || provider) && (
        <p className="inbox-reward-meta">
          {[value, provider].filter(Boolean).join(' · ')}
        </p>
      )}
      {code && (
        <div className="inbox-reward-code">
          <code>{String(code)}</code>
          <button type="button" className="app-btn app-btn--outline app-btn--sm" onClick={copyCode}>
            {copied ? 'Copied ✓' : 'Copy'}
          </button>
        </div>
      )}
      {expiresAt && (
        <p className="u-caption" style={{ marginTop: 6 }}>
          Expires {new Date(String(expiresAt)).toLocaleDateString()}
        </p>
      )}
    </div>
  )
}

export function InboxPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const initial = searchParams.get('tab')
  const [filter, setFilter] = useState<InboxFilter>(
    initial === 'facility' || initial === 'rewards' ? initial : 'all',
  )
  const [items, setItems] = useState<AppNotification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    userApi
      .getInboxNotifications()
      .then((r) => setItems(r.notifications ?? []))
      .finally(() => setLoading(false))
  }, [])

  function selectFilter(next: InboxFilter) {
    setFilter(next)
    if (next === 'all') setSearchParams({}, { replace: true })
    else setSearchParams({ tab: next }, { replace: true })
  }

  async function markRead(n: AppNotification) {
    if (n.read_at) return
    await userApi.markInboxRead(n.id)
    setItems((prev) =>
      prev.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)),
    )
  }

  async function markAllRead() {
    await userApi.markAllInboxRead()
    const now = new Date().toISOString()
    setItems((prev) => prev.map((x) => ({ ...x, read_at: x.read_at ?? now })))
  }

  const filtered = useMemo(() => {
    if (filter === 'facility') return items.filter(isFacilityNotification)
    if (filter === 'rewards') return items.filter(isRewardNotification)
    return items
  }, [filter, items])

  const hasUnread = items.some((n) => !n.read_at)
  const facilityUnread = items.filter((n) => isFacilityNotification(n) && !n.read_at).length
  const rewardUnread = items.filter((n) => isRewardNotification(n) && !n.read_at).length

  const emptyCopy =
    filter === 'facility'
      ? 'No health center messages yet. When your clinic sends an update, it will show up here.'
      : filter === 'rewards'
        ? 'No rewards yet. When you earn airtime or a discount, it will show up here.'
        : 'No updates yet. Health center messages and rewards will show up here.'

  return (
    <div className="user-app-content--no-nav">
      <MomAppBar
        pageTitle="Updates"
        onBack={() => navigate(appPath())}
        actions={
          hasUnread ? (
            <button
              type="button"
              className="app-btn app-btn--ghost app-btn--sm"
              onClick={markAllRead}
            >
              Mark all read
            </button>
          ) : undefined
        }
      />
      <div style={{ padding: 16 }}>
        <div className="inbox-tabs" role="tablist" aria-label="Update categories">
          {(
            [
              ['all', 'All', 0],
              ['facility', 'Health center', facilityUnread],
              ['rewards', 'Rewards', rewardUnread],
            ] as const
          ).map(([id, label, badge]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={filter === id}
              className={`inbox-tab${filter === id ? ' inbox-tab--active' : ''}`}
              onClick={() => selectFilter(id)}
            >
              {label}
              {badge > 0 && <span className="inbox-tab__badge">{badge > 99 ? '99+' : badge}</span>}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="u-center-page">
            <div className="u-spinner" />
          </div>
        ) : filtered.length === 0 ? (
          <p className="u-muted" style={{ textAlign: 'center', padding: 48 }}>
            {emptyCopy}
          </p>
        ) : (
          filtered.map((n) => {
            const center = facilityName(n)
            return (
              <button
                key={n.id}
                type="button"
                className="app-card app-card--tap app-card--outlined inbox-item"
                style={{
                  width: '100%',
                  textAlign: 'left',
                  marginBottom: 8,
                  border: 'none',
                  opacity: n.read_at ? 0.75 : 1,
                  background: n.read_at ? 'var(--surface)' : 'var(--mint-soft)',
                }}
                onClick={() => markRead(n)}
              >
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <span style={{ fontSize: '1.5rem', lineHeight: 1 }} aria-hidden>
                    {notificationIcon(n)}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {isFacilityNotification(n) && (
                      <p className="u-caption" style={{ margin: '0 0 4px' }}>
                        {n.type === 'facility_direct' ? 'Direct message' : 'Broadcast'}
                        {center ? ` · ${center}` : ' · Your health center'}
                      </p>
                    )}
                    <strong>{n.title}</strong>
                    <p className="u-muted" style={{ margin: '4px 0 0', fontSize: '0.88rem' }}>
                      {n.body}
                    </p>
                    <RewardDetails n={n} />
                    <span className="u-caption">{new Date(n.created_at).toLocaleString()}</span>
                  </div>
                  {!n.read_at && <span className="inbox-unread-dot" aria-label="Unread" />}
                </div>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}
