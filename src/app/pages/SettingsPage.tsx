import { Link } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { MomAppBar } from '../components/ui'
import { useUserAuth } from '../context/UserAuthContext'
import { appPath } from '../routes'
import { PremiumCheckout, useHasFeature } from '../components/PremiumWall'

export function SettingsPage() {
  const { logout, user } = useUserAuth()
  const premium = useHasFeature('community_events')

  return (
    <>
      <MomAppBar pageTitle="Settings" />
      <div className="user-app-content">
        <div style={{ padding: 16 }}>
          <div className="app-card" style={{ marginBottom: 16 }}>
            <p className="u-caption">Account</p>
            <strong>{user?.name || user?.email}</strong>
            <p className="u-muted" style={{ margin: '4px 0 0', fontSize: '0.85rem' }}>{user?.email}</p>
          </div>

          <div className="app-card" style={{ marginBottom: 16 }}>
            <p className="u-caption">Premium</p>
            {premium === 'yes' ? (
              <p className="u-body" style={{ margin: '8px 0 0' }}>Premium is on for this account.</p>
            ) : premium === 'loading' ? (
              <p className="u-muted">Checking your plan…</p>
            ) : (
              <PremiumCheckout />
            )}
          </div>

          <div className="app-card" style={{ marginBottom: 16 }}>
            <p className="u-caption">App</p>
            <Link to="/" className="sheet-item" style={{ padding: '8px 0', display: 'block' }}>Marketing site</Link>
            <Link to={`${appPath('community/onboarding')}?edit=1`} className="sheet-item" style={{ padding: '8px 0', display: 'block' }}>
              Edit community location
            </Link>
            <Link to={appPath('symptoms')} className="sheet-item" style={{ padding: '8px 0', display: 'block' }}>
              Health tracker (symptoms)
            </Link>
            <Link to={appPath('nest')} className="sheet-item" style={{ padding: '8px 0', display: 'block' }}>
              Delivery nest
            </Link>
            <Link to={appPath('facility')} className="sheet-item" style={{ padding: '8px 0', display: 'block' }}>
              Health center admin
            </Link>
            <Link to={appPath('visits')} className="sheet-item" style={{ padding: '8px 0', display: 'block' }}>
              Doctor visit records
            </Link>
          </div>

          <button type="button" className="app-btn app-btn--outline" style={{ width: '100%' }} onClick={logout}>
            Sign out
          </button>
        </div>
      </div>
      <BottomNav />
    </>
  )
}
