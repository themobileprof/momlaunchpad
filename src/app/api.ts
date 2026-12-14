import { ApiError } from '../api/client'
import type {
  AppNotification,
  AppUser,
  ChatMessage,
  CommunityCountry,
  CommunityHealthcareFacility,
  FacilitySettings,
  CommunityBadgeRequest,
  CommunityEvent,
  MyCommunityBadges,
  CommunityFeedFilter,
  CommunityInterestGroup,
  CommunityNotification,
  CommunityPost,
  CommunityReply,
  CommunityStatus,
  CommunityThreadEvaluation,
  Conversation,
  DoctorVisit,
  FacilityAdminClaim,
  FacilityAdminPeer,
  FacilityAnnouncement,
  FacilityMember,
  QuotaInfo,
  Reminder,
  Nest,
  NestContribution,
  NestContributor,
  NestInterestResponse,
  Symptom,
  SymptomStats,
  UserProfile,
  VisitDebriefPayload,
  WelcomeMessage,
} from './types'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? ''
const USER_TOKEN_KEY = 'user_token'

export function getUserToken(): string | null {
  return localStorage.getItem(USER_TOKEN_KEY)
}

export function setUserToken(token: string | null) {
  if (token) localStorage.setItem(USER_TOKEN_KEY, token)
  else localStorage.removeItem(USER_TOKEN_KEY)
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }
  const token = getUserToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })
  if (!res.ok) {
    let message = res.statusText
    try {
      const body = await res.json()
      message = body.error ?? body.message ?? message
    } catch {
      /* ignore */
    }
    throw new ApiError(res.status, message)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const userApi = {
  register: (body: {
    email: string
    password: string
    name: string
    phone_number?: string
    referral_code?: string
  }) =>
    request<{ token: string; user: AppUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ ...body, language: 'en' }),
    }),

  login: (email: string, password: string) =>
    request<{ token: string; user: AppUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  /** Fire-and-forget usage ping (mobile vs web comparison). Never throws. */
  trackUsage: (event = 'home_view') =>
    request<void>('/api/usage/track', {
      method: 'POST',
      body: JSON.stringify({ event, platform: 'web' }),
    }).catch(() => {}),

  googleSignIn: (idToken: string, referralCode?: string) =>
    request<{ token: string; user: AppUser }>('/api/auth/google/token', {
      method: 'POST',
      body: JSON.stringify({
        id_token: idToken,
        ...(referralCode ? { referral_code: referralCode } : {}),
      }),
    }),

  refresh: () =>
    request<{ token: string; user: AppUser }>('/api/auth/refresh', { method: 'POST' }),

  me: () => request<AppUser>('/api/auth/me'),

  getProfile: () => request<UserProfile>('/api/users/me/profile'),

  completeOnboarding: (body: Record<string, unknown>) =>
    request<UserProfile>('/api/users/me/onboarding', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  updateProfile: (body: Record<string, unknown>) =>
    request<UserProfile>('/api/users/me/profile', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  uploadProfilePhoto: async (file: File) => {
    const token = getUserToken()
    const form = new FormData()
    form.append('photo', file)
    const res = await fetch(`${API_BASE}/api/users/me/profile-photo`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    })
    if (!res.ok) {
      let message = res.statusText
      try {
        const body = await res.json()
        message = body.error ?? message
      } catch {
        /* ignore */
      }
      throw new ApiError(res.status, message)
    }
    return res.json() as Promise<UserProfile>
  },

  getWelcome: () => request<WelcomeMessage>('/api/users/me/welcome'),

  getQuota: (feature: string) =>
    request<{ feature: string; quota: QuotaInfo }>(`/api/subscription/quota/${feature}`),

  getMyFeatures: () =>
    request<{ features: { feature_key: string; name: string; description: string }[] }>(
      '/api/subscription/features',
    ),

  startPremium: (interval: 'month' | 'year') =>
    request<{ link: string; amount_ngn: number; interval: string }>('/api/subscription/checkout', {
      method: 'POST',
      body: JSON.stringify({ interval }),
    }),

  confirmPremium: (transactionId: string) =>
    request<{ premium: boolean; ends_at?: string | null }>('/api/subscription/confirm', {
      method: 'POST',
      body: JSON.stringify({ transaction_id: transactionId }),
    }),

  uploadCommunityImage: async (file: File) => {
    const token = getUserToken()
    const form = new FormData()
    form.append('image', file)
    const res = await fetch(`${API_BASE}/api/community/uploads`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    })
    if (!res.ok) {
      let message = res.statusText
      try {
        const body = await res.json()
        message = body.error ?? message
      } catch {
        /* ignore */
      }
      throw new ApiError(res.status, message)
    }
    return res.json() as Promise<{ url: string }>
  },

  // Conversations
  listConversations: (limit = 50, offset = 0) =>
    request<Conversation[]>(`/api/conversations?limit=${limit}&offset=${offset}`),

  createConversation: (title: string) =>
    request<Conversation>('/api/conversations', {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),

  getConversation: (id: string) => request<Conversation>(`/api/conversations/${id}`),

  updateConversation: (id: string, body: { title?: string; is_starred?: boolean }) =>
    request(`/api/conversations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  deleteConversation: (id: string) =>
    request(`/api/conversations/${id}`, { method: 'DELETE' }),

  getMessages: (conversationId: string) =>
    request<ChatMessage[]>(`/api/conversations/${conversationId}/messages`).then((rows) =>
      rows.map((m) => ({
        ...m,
        is_user: (m as { role?: string }).role === 'user' || m.is_user,
        timestamp: (m as { created_at?: string }).created_at ?? m.timestamp,
      })),
    ),

  // Reminders
  listReminders: () => request<Reminder[]>('/api/reminders'),

  createReminder: (body: {
    title: string
    description?: string
    reminder_time: string
    priority: string
  }) =>
    request<Reminder>('/api/reminders', { method: 'POST', body: JSON.stringify(body) }),

  updateReminder: (
    id: string,
    body: Partial<{
      title: string
      description: string
      reminder_time: string
      priority: string
      is_completed: boolean
      google_calendar_event_id: string
    }>,
  ) => request<Reminder>(`/api/reminders/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  deleteReminder: (id: string) => request(`/api/reminders/${id}`, { method: 'DELETE' }),

  // Doctor visits
  listDoctorVisits: () => request<DoctorVisit[]>('/api/doctor-visits'),

  createDoctorVisit: (body: Record<string, unknown>) =>
    request<DoctorVisit>('/api/doctor-visits', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateDoctorVisit: (id: string, body: Record<string, unknown>) =>
    request<DoctorVisit>(`/api/doctor-visits/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  debriefDoctorVisit: (id: string, body: VisitDebriefPayload) =>
    request<DoctorVisit>(`/api/doctor-visits/${id}/debrief`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Symptoms (chat-extracted; resolve from tracker)
  getSymptomHistory: async (params?: { limit?: number; type?: string }) => {
    const q = new URLSearchParams()
    if (params?.limit != null) q.set('limit', String(params.limit))
    if (params?.type) q.set('type', params.type)
    const qs = q.toString()
    const data = await request<{ symptoms: Symptom[] }>(
      `/api/symptoms/history${qs ? `?${qs}` : ''}`,
    )
    return data.symptoms ?? []
  },

  getRecentSymptoms: async (limit = 40) => {
    const data = await request<{ symptoms: Symptom[] }>(
      `/api/symptoms/recent?limit=${limit}`,
    )
    return data.symptoms ?? []
  },

  getSymptomStats: () => request<SymptomStats>('/api/symptoms/stats'),

  resolveSymptom: (id: string) =>
    request<{ message?: string }>(`/api/symptoms/${id}/resolve`, { method: 'PUT' }),

  // Delivery nest (interest survey while feature is gated)
  getNestInterest: () =>
    request<{ response: NestInterestResponse | null; feature_live: boolean }>(
      '/api/nests/interest',
    ),

  submitNestInterest: (body: { interested: string; more_info?: string }) =>
    request<{ response: NestInterestResponse }>('/api/nests/interest', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getMyNest: () => request<{ nest: Nest | null }>('/api/nests/me'),

  createNest: (body: {
    title?: string
    goal_amount?: number
    monthly_target_amount?: number
    currency?: string
    expected_delivery_date?: string
    reminder_day_of_month?: number
  }) =>
    request<{ nest: Nest }>('/api/nests', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateNest: (
    id: string,
    body: Partial<{
      title: string
      goal_amount: number
      monthly_target_amount: number | null
      currency: string
      expected_delivery_date: string | null
      reminder_day_of_month: number
      status: string
    }>,
  ) =>
    request<{ nest: Nest }>(`/api/nests/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  rotateNestInvite: (id: string) =>
    request<{ invite_token: string; invite_link: string }>(`/api/nests/${id}/invite`, {
      method: 'POST',
    }),

  listNestActivity: (id: string) =>
    request<{ contributions: NestContribution[]; contributors: NestContributor[] }>(
      `/api/nests/${id}/contributions`,
    ),

  recordNestContribution: (
    id: string,
    body: { display_name: string; amount: number; note?: string; status?: string },
  ) =>
    request<{ contribution: NestContribution }>(`/api/nests/${id}/contributions`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Community
  getCommunityStatus: () => request<CommunityStatus>('/api/community/status'),

  getCommunityInterests: () =>
    request<{ groups: CommunityInterestGroup[] }>('/api/community/interests'),

  getCommunityCountries: () =>
    request<{ countries: CommunityCountry[] }>('/api/community/locations/countries'),

  getCommunityStates: (countryCode: string) => {
    const q = new URLSearchParams({ country_code: countryCode })
    return request<{ states: { code: string; name: string }[] }>(
      `/api/community/locations/states?${q}`,
    )
  },

  getCommunityCities: (countryCode: string, stateProvince: string) => {
    const q = new URLSearchParams({
      country_code: countryCode,
      state_province: stateProvince,
    })
    return request<{ cities: { id: string; name: string; state_province: string }[] }>(
      `/api/community/locations/cities?${q}`,
    )
  },

  getLocationSuggestions: (params: {
    country_code: string
    field: string
    q: string
    state_province?: string
  }) => {
    const q = new URLSearchParams({
      country_code: params.country_code,
      field: params.field,
      q: params.q,
    })
    if (params.state_province) q.set('state_province', params.state_province)
    return request<{ suggestions: string[] }>(
      `/api/community/locations/suggestions?${q}`,
    )
  },

  getHealthcareFacilities: (params: {
    country_code: string
    state_province: string
    city?: string
    q?: string
    limit?: number
  }) => {
    const q = new URLSearchParams({
      country_code: params.country_code,
      state_province: params.state_province,
    })
    if (params.city?.trim()) q.set('city', params.city.trim())
    if (params.q?.trim()) q.set('q', params.q.trim())
    if (params.limit != null) q.set('limit', String(params.limit))
    return request<{ facilities: CommunityHealthcareFacility[] }>(
      `/api/community/locations/healthcare-facilities?${q}`,
    )
  },

  completeCommunityOnboarding: (body: {
    country_code: string
    state_province: string
    city: string
    healthcare_facility_id?: string
    healthcare_facility_name?: string
    /** Optional; omitted or empty skips interest save on first join. */
    interests?: string[]
  }) =>
    request<CommunityStatus>('/api/community/onboarding', {
      method: 'POST',
      body: JSON.stringify({ ...body, interests: body.interests ?? [] }),
    }),

  getMessageThreads: () =>
    request<{
      threads: { user_id: string; display_name: string; body: string; created_at: string; unread: boolean }[]
    }>('/api/community/messages/threads'),

  getCommunityMessages: (withUserId: string) =>
    request<{
      messages: { id: string; sender_id: string; body: string; created_at: string; mine: boolean }[]
    }>(`/api/community/messages?with=${encodeURIComponent(withUserId)}`),

  sendMessage: (recipientId: string, body: string) =>
    request<{ id: string; body: string; created_at: string; mine: boolean }>('/api/community/messages', {
      method: 'POST',
      body: JSON.stringify({ recipient_id: recipientId, body }),
    }),

  getCommunityFeed: (filter: CommunityFeedFilter, cursor?: string, limit = 20) => {
    const q = new URLSearchParams({ filter, limit: String(limit) })
    if (cursor) q.set('cursor', cursor)
    return request<{ posts: CommunityPost[]; next_cursor?: string }>(
      `/api/community/feed?${q}`,
    )
  },

  createPost: (body: {
    body: string
    is_anonymous?: boolean
    image_urls?: string[]
    event?: {
      event_type: string
      title: string
      description?: string
      venue?: string
      starts_at: string
      ends_at?: string
    }
  }) =>
    request<CommunityPost>('/api/community/posts', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getPost: (id: string) => request<CommunityPost>(`/api/community/posts/${id}`),

  getReplies: (postId: string) =>
    request<{ replies: CommunityReply[] }>(`/api/community/posts/${postId}/replies`),

  createReply: (postId: string, body: string, isAnonymous = false) =>
    request<CommunityReply>(`/api/community/posts/${postId}/replies`, {
      method: 'POST',
      body: JSON.stringify({ body, is_anonymous: isAnonymous }),
    }),

  togglePostLike: (postId: string) =>
    request<{ liked: boolean; like_count: number }>(
      `/api/community/posts/${postId}/like`,
      { method: 'POST' },
    ),

  toggleReplyLike: (replyId: string) =>
    request<{ liked: boolean; like_count: number }>(
      `/api/community/replies/${replyId}/like`,
      { method: 'POST' },
    ),

  evaluateForMe: (postId: string, replyId?: string) =>
    request<CommunityThreadEvaluation>(
      `/api/community/posts/${postId}/evaluate-for-me`,
      {
        method: 'POST',
        body: JSON.stringify(replyId ? { reply_id: replyId } : {}),
      },
    ),

  getEvent: (postId: string) =>
    request<CommunityEvent>(`/api/community/posts/${postId}/event`).catch((e) => {
      if (e instanceof ApiError && e.status === 404) return null
      throw e
    }),

  toggleEventInterest: (eventId: string) =>
    request<{ interested: boolean; interested_count: number }>(
      `/api/community/events/${eventId}/interested`,
      { method: 'POST' },
    ),

  hidePost: (postId: string) =>
    request(`/api/community/posts/${postId}/hide`, { method: 'POST' }),

  reportPost: (postId: string, reason: string, details?: string) =>
    request(`/api/community/posts/${postId}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason, details }),
    }),

  reportReply: (replyId: string, reason: string, details?: string) =>
    request(`/api/community/replies/${replyId}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason, details }),
    }),

  blockUser: (userId: string) =>
    request(`/api/community/users/${userId}/block`, { method: 'POST' }),

  getNotifications: () =>
    request<{ notifications: CommunityNotification[] }>('/api/community/notifications'),

  markNotificationRead: (id: string) =>
    request(`/api/community/notifications/${id}/read`, { method: 'PUT' }),

  getEventTypes: () =>
    request<{ event_types: { key: string; label: string }[] }>(
      '/api/community/event-types',
    ),

  getMyCommunityBadges: () =>
    request<MyCommunityBadges>('/api/community/me/badges'),

  createCommunityBadgeRequest: (
    badge_type: string,
    details: import('./types').BadgeRequestDetails,
    message?: string,
  ) =>
    request<{ request: CommunityBadgeRequest }>('/api/community/me/badge-requests', {
      method: 'POST',
      body: JSON.stringify({
        badge_type,
        details: {
          workplace: details.workplace.trim(),
          role_title: details.role_title.trim(),
          ...(details.credential_id?.trim()
            ? { credential_id: details.credential_id.trim() }
            : {}),
          ...(details.verification_url?.trim()
            ? { verification_url: details.verification_url.trim() }
            : {}),
        },
        ...(message?.trim() ? { message: message.trim() } : {}),
      }),
    }),

  getMyFacilityAdmin: () =>
    request<{
      claims: FacilityAdminClaim[]
      approved: FacilityAdminClaim[]
    }>('/api/community/facility-admin/me'),

  createFacilityAdminClaim: (body: {
    healthcare_facility_id: string
    role_title?: string
    proof_note?: string
    proof_url?: string
  }) =>
    request<{ claim: FacilityAdminClaim }>('/api/community/facility-admin/claims', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  listFacilityMembers: (facilityId: string, limit = 50, offset = 0) =>
    request<{ members: FacilityMember[]; total: number }>(
      `/api/community/facility-admin/facilities/${facilityId}/members?limit=${limit}&offset=${offset}`,
    ),

  listFacilityAdmins: (facilityId: string) =>
    request<{ admins: FacilityAdminPeer[] }>(
      `/api/community/facility-admin/facilities/${facilityId}/admins`,
    ),

  listFacilityAnnouncements: (facilityId: string) =>
    request<{ announcements: FacilityAnnouncement[] }>(
      `/api/community/facility-admin/facilities/${facilityId}/announcements`,
    ),

  sendFacilityDirectMessage: (
    facilityId: string,
    memberUserId: string,
    title: string,
    body: string,
  ) =>
    request<{ ok: boolean }>(
      `/api/community/facility-admin/facilities/${facilityId}/members/${memberUserId}/messages`,
      { method: 'POST', body: JSON.stringify({ title, body }) },
    ),

  createFacilityAnnouncement: (facilityId: string, title: string, body: string) =>
    request<{ announcement: FacilityAnnouncement }>(
      `/api/community/facility-admin/facilities/${facilityId}/announcements`,
      {
        method: 'POST',
        body: JSON.stringify({ title, body }),
      },
    ),

  getFacilitySettings: (facilityId: string) =>
    request<{ settings: FacilitySettings }>(
      `/api/community/facility-admin/facilities/${facilityId}/settings`,
    ),

  updateFacilitySettings: (
    facilityId: string,
    body: { anc_clinic_days: string[]; anc_clinic_notes?: string },
  ) =>
    request<{ settings: FacilitySettings }>(
      `/api/community/facility-admin/facilities/${facilityId}/settings`,
      { method: 'PATCH', body: JSON.stringify(body) },
    ),

  // General notification / reward inbox
  getInboxNotifications: () =>
    request<{ notifications: AppNotification[] }>('/api/notifications'),

  getInboxUnreadCount: () =>
    request<{ unread: number; facility_unread?: number }>('/api/notifications/unread-count'),

  markInboxRead: (id: string) =>
    request(`/api/notifications/${id}/read`, { method: 'PUT' }),

  markAllInboxRead: () =>
    request('/api/notifications/read-all', { method: 'POST' }),
}

export function getWsChatUrl(conversationId?: string): string {
  const apiBase = import.meta.env.VITE_API_BASE_URL ?? ''
  let origin: string
  if (apiBase) {
    const u = new URL(apiBase)
    origin = `${u.protocol === 'https:' ? 'wss:' : 'ws:'}//${u.host}`
  } else {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    origin = `${proto}//${window.location.host}`
  }
  const token = getUserToken()
  const params = new URLSearchParams()
  if (token) params.set('token', token)
  if (conversationId) params.set('conversation_id', conversationId)
  return `${origin}/ws/chat?${params}`
}
