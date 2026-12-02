import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { userApi } from '../api'
import { appPath } from '../routes'

/** Home prompt when the mom has unread health-center messages. */
export function FacilityInboxBanner() {
  const [count, setCount] = useState(0)

  useEffect(() => {
    let cancelled = false
    userApi
      .getInboxUnreadCount()
      .then((r) => {
        if (!cancelled) setCount(r.facility_unread ?? 0)
      })
      .catch(() => {
        if (!cancelled) setCount(0)
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (count <= 0) return null

  return (
    <div className="glass home-prompt-card facility-inbox-banner">
      <p className="u-caption">Health center</p>
      <strong>
        {count === 1
          ? 'You have a new message from your health center'
          : `You have ${count} new messages from your health center`}
      </strong>
      <p className="u-muted home-prompt-card__body" style={{ marginTop: 8 }}>
        Open Updates to read broadcasts and direct notes from your clinic.
      </p>
      <div className="home-prompt-card__actions">
        <Link
          to={`${appPath('inbox')}?tab=facility`}
          className="gradient-btn app-btn--sm"
          style={{ textDecoration: 'none', width: 'auto', flex: '0 0 auto' }}
        >
          Read messages
        </Link>
      </div>
    </div>
  )
}
