import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { userApi } from '../api'
import { BottomNav } from '../components/BottomNav'
import { CommunityBadgeProfileSection } from '../components/CommunityBadgeProfileSection'
import { GenderPicker } from '../components/GenderPicker'
import { AppCard, GradientButton, MomAppBar } from '../components/ui'
import { useBrand } from '../../context/BrandContext'
import { useUserAuth } from '../context/UserAuthContext'
import { useUserProfile } from '../context/UserProfileContext'
import { saveStoredBabyGender } from '../lib/babyGenderStorage'
import { JOURNEY_STAGES, type BabyGender, type JourneyStage } from '../types'
import { appPath } from '../routes'

export function ProfilePage() {
  const brand = useBrand()
  const { user } = useUserAuth()
  const { profile, setProfile, setPreviewBabyGender, refreshProfile } = useUserProfile()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [facilityOptIn, setFacilityOptIn] = useState(true)
  const [journeyStage, setJourneyStage] = useState<JourneyStage | undefined>()
  const [pregnancyWeek, setPregnancyWeek] = useState(20)
  const [babyGender, setBabyGender] = useState<BabyGender | null>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (profile) {
      setName(profile.name)
      setPhone(profile.phone_number ?? '')
      setFacilityOptIn(profile.facility_announcements_opt_in !== false)
      setJourneyStage(profile.journey_stage)
      if (profile.pregnancy_week) setPregnancyWeek(profile.pregnancy_week)
      setBabyGender(profile.baby_gender ?? null)
    }
  }, [profile])

  useEffect(() => () => setPreviewBabyGender(null), [setPreviewBabyGender])

  async function save() {
    setSaving(true)
    setMessage('')
    try {
      const body: Record<string, unknown> = {
        name: name.trim(),
        language: 'en',
        journey_stage: journeyStage,
        phone_number: phone.trim(),
        facility_announcements_opt_in: facilityOptIn,
      }
      if (journeyStage === 'pregnant') {
        body.pregnancy_week = pregnancyWeek
      }
      if (babyGender) {
        body.baby_gender = babyGender
      } else if (journeyStage === 'pregnant') {
        body.baby_gender = ''
      }
      const p = await userApi.updateProfile(body)
      const savedGender = babyGender ?? p.baby_gender
      if (user && savedGender) saveStoredBabyGender(user.id, savedGender)
      else if (user) saveStoredBabyGender(user.id, null)

      const refreshed = await refreshProfile()
      if (user && savedGender && !refreshed?.baby_gender) {
        setProfile({ ...(refreshed ?? p), baby_gender: savedGender })
      }
      setPreviewBabyGender(null)
      setMessage('Saved!')
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  async function onPhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const p = await userApi.uploadProfilePhoto(file)
    setProfile(p)
  }

  const referralUrl =
    profile?.referral_link ||
    (profile?.referral_code
      ? `${window.location.origin}/join?ref=${encodeURIComponent(profile.referral_code)}`
      : '')

  async function copyReferral() {
    if (!referralUrl) return
    try {
      await navigator.clipboard.writeText(referralUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setMessage('Could not copy link')
    }
  }

  async function shareReferral() {
    if (!referralUrl) return
    const shareData = {
      title: `Join me on ${brand.productName}`,
      text: `Join me on ${brand.productName} — gentle support, community, and personalized guidance for your pregnancy journey.`,
      url: referralUrl,
    }
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData)
      } catch {
        // user dismissed the share sheet
      }
    } else {
      copyReferral()
    }
  }

  return (
    <>
      <MomAppBar pageTitle="Your profile" />
      <div className="user-app-content">
        <div style={{ padding: 16 }}>
          <p className="u-caption">Personalization</p>
          <div style={{ marginBottom: 16 }}>
          <AppCard>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 16 }}>
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  background: 'var(--surface-muted)',
                  overflow: 'hidden',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {profile?.profile_photo_url ? (
                  <img src={profile.profile_photo_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <span style={{ fontSize: '2rem' }}>👤</span>
                )}
              </div>
              <div>
                <strong>{profile?.name || 'Your profile'}</strong>
                <p className="u-muted" style={{ margin: 0, fontSize: '0.85rem' }}>{user?.email}</p>
              </div>
            </div>
            <label className="app-btn app-btn--outline app-btn--sm" style={{ cursor: 'pointer' }}>
              Change photo
              <input type="file" accept="image/*" hidden onChange={onPhotoChange} />
            </label>
          </AppCard>
          </div>

          <p className="u-caption">About you</p>
          <div style={{ marginBottom: 16 }}>
          <AppCard>
            <label className="app-label">Name</label>
            <input className="app-input" value={name} onChange={(e) => setName(e.target.value)} />
            <label className="app-label" style={{ marginTop: 12 }}>
              WhatsApp number (optional)
            </label>
            <input
              className="app-input"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+234…"
              autoComplete="tel"
            />
            <p className="u-caption" style={{ marginTop: 8 }}>
              Optional — used for WhatsApp updates and so your health center can reach you.
            </p>
            <label
              className="u-muted"
              style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginTop: 12 }}
            >
              <input
                type="checkbox"
                checked={facilityOptIn}
                onChange={(e) => setFacilityOptIn(e.target.checked)}
                style={{ marginTop: 3 }}
              />
              <span>Allow announcements from my health center admin</span>
            </label>
          </AppCard>
          </div>

          <p className="u-caption">Health center admin</p>
          <div style={{ marginBottom: 16 }}>
            <AppCard>
              <p className="u-muted" style={{ marginTop: 0 }}>
                Work at a clinic or hospital? Claim your center to message people who registered
                there.
              </p>
              <Link to={appPath('facility')} className="app-btn app-btn--outline app-btn--sm">
                Open health center tools
              </Link>
            </AppCard>
          </div>

          <p className="u-caption">Journey</p>
          <div style={{ marginBottom: 16 }}>
          <AppCard>
            <select
              className="app-input"
              value={journeyStage ?? ''}
              onChange={(e) => setJourneyStage(e.target.value as JourneyStage)}
            >
              <option value="">Select stage</option>
              {JOURNEY_STAGES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            {journeyStage === 'pregnant' && (
              <>
                <label className="app-label" style={{ marginTop: 12 }}>Week: {pregnancyWeek}</label>
                <input
                  type="range"
                  min={4}
                  max={42}
                  value={pregnancyWeek}
                  onChange={(e) => setPregnancyWeek(Number(e.target.value))}
                  style={{ width: '100%', accentColor: 'var(--accent)' }}
                />
                <p className="app-label" style={{ marginTop: 16 }}>Baby gender & app colors</p>
                <p className="u-muted" style={{ fontSize: '0.85rem', margin: '0 0 12px' }}>
                  Optional — your whole app shifts to match (rose, blue, or golden surprise).
                </p>
                <GenderPicker
                  value={babyGender}
                  onChange={(gender) => {
                    setBabyGender(gender)
                    setPreviewBabyGender(gender)
                  }}
                />
              </>
            )}
          </AppCard>
          </div>

          <p className="u-caption">Community badges</p>
          <div style={{ marginBottom: 16 }}>
            {journeyStage === 'ttc' && (
              <p className="u-muted" style={{ fontSize: '0.85rem', margin: '0 0 12px' }}>
                Healthcare professional supporting mothers at your clinic? Request your professional
                badge below — workplace, role, and credentials help us verify faster.
              </p>
            )}
            <CommunityBadgeProfileSection />
          </div>

          <p className="u-caption">Local circle</p>
          <div style={{ marginBottom: 16 }}>
            <AppCard>
              <p className="u-muted" style={{ margin: '0 0 12px' }}>
                {profile?.healthcare_facility_name
                  ? `${profile.healthcare_facility_name}${profile.city ? ` · ${profile.city}` : ''}`
                  : 'Set your area and health center for Nearby.'}
              </p>
              {profile?.anc_clinic_days && profile.anc_clinic_days.length > 0 && (
                <p style={{ margin: '0 0 12px' }}>
                  ANC days:{' '}
                  <strong>
                    {profile.anc_clinic_days
                      .map((d) => d.charAt(0).toUpperCase() + d.slice(1, 3))
                      .join(', ')}
                  </strong>
                  {profile.anc_clinic_notes ? (
                    <span className="u-muted"> — {profile.anc_clinic_notes}</span>
                  ) : null}
                </p>
              )}
              <Link to={`${appPath('community/onboarding')}?edit=1`} className="app-btn app-btn--outline app-btn--sm" style={{ textDecoration: 'none' }}>
                Edit community location
              </Link>
            </AppCard>
          </div>

          {profile?.referral_code && (
            <>
              <p className="u-caption">Referrals</p>
              <div style={{ marginBottom: 16 }}>
          <AppCard>
                <p style={{ margin: '0 0 8px' }}>Your code: <strong>{profile.referral_code}</strong></p>
                <p className="u-muted" style={{ fontSize: '0.85rem', margin: '0 0 12px' }}>
                  {profile.total_referrals} referrals · {profile.referral_reward_points} reward points
                </p>

                <label className="app-label">Your invite link</label>
                <input
                  className="app-input"
                  readOnly
                  value={referralUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  style={{ marginBottom: 12 }}
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="app-btn app-btn--outline app-btn--sm"
                    style={{ flex: 1 }}
                    onClick={copyReferral}
                  >
                    {copied ? 'Copied ✓' : 'Copy link'}
                  </button>
                  <button
                    type="button"
                    className="app-btn app-btn--sm"
                    style={{ flex: 1 }}
                    onClick={shareReferral}
                  >
                    Share
                  </button>
                </div>
              </AppCard>
              </div>
            </>
          )}

          {message && <p className={message === 'Saved!' ? 'u-muted' : 'u-alert u-alert--error'}>{message}</p>}
          <GradientButton onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save changes ✓'}
          </GradientButton>
        </div>
      </div>
      <BottomNav />
    </>
  )
}
