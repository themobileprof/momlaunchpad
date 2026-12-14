import { useEffect, useState } from 'react'
import { userApi } from '../api'

export function PremiumCheckout() {
  const [busy, setBusy] = useState<'month' | 'year' | null>(null)
  const [error, setError] = useState('')

  async function pay(interval: 'month' | 'year') {
    setBusy(interval)
    setError('')
    try {
      const res = await userApi.startPremium(interval)
      window.location.href = res.link
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start the payment')
      setBusy(null)
    }
  }

  return (
    <div style={{ marginTop: 12 }}>
      <p className="u-body" style={{ margin: '0 0 12px' }}>
        Premium is ₦2,000 a month, or ₦20,000 a year. You pay on Flutterwave, and the plan starts when the payment succeeds.
      </p>
      {error && <div className="u-alert u-alert--error" style={{ marginBottom: 12 }}>{error}</div>}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="gradient-btn" style={{ width: 'auto' }} disabled={busy !== null} onClick={() => pay('month')}>
          {busy === 'month' ? 'Opening…' : '₦2,000 monthly'}
        </button>
        <button type="button" className="app-btn app-btn--outline" disabled={busy !== null} onClick={() => pay('year')}>
          {busy === 'year' ? 'Opening…' : '₦20,000 yearly'}
        </button>
      </div>
    </div>
  )
}

export function PremiumWall({ title, body }: { title: string; body: string }) {
  return (
    <div className="app-card" style={{ marginTop: 8 }}>
      <p className="u-caption">Premium</p>
      <h2 className="u-heading-sm" style={{ margin: '4px 0 8px' }}>{title}</h2>
      <p className="u-body" style={{ margin: 0 }}>{body}</p>
      <PremiumCheckout />
    </div>
  )
}

export function useHasFeature(featureKey: string) {
  const [state, setState] = useState<'loading' | 'yes' | 'no'>('loading')
  useEffect(() => {
    let live = true
    userApi
      .getMyFeatures()
      .then((r) => {
        if (!live) return
        const has = (r.features ?? []).some((f) => f.feature_key === featureKey)
        setState(has ? 'yes' : 'no')
      })
      .catch(() => {
        if (live) setState('no')
      })
    return () => {
      live = false
    }
  }, [featureKey])
  return state
}

const CLINICAL = new Set(['doctor', 'midwife', 'pediatrician', 'lactation_consultant'])

export function messageFeature(badges: string[] | undefined) {
  if ((badges ?? []).some((b) => CLINICAL.has(b))) return 'clinician_consult'
  return 'community_dm'
}

export function messageWall(feature: string) {
  if (feature === 'clinician_consult') {
    return {
      title: 'Talk with a verified clinician',
      body: 'A conversation with a verified clinician at your health center is part of Premium.',
    }
  }
  return {
    title: 'Message your community',
    body: 'Messages to other people at your health center are part of Premium.',
  }
}
