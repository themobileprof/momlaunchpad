import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { userApi } from '../api'
import { MomAppBar } from '../components/ui'
import { appPath } from '../routes'

export function PremiumReturnPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [message, setMessage] = useState('Checking the payment…')

  useEffect(() => {
    const status = params.get('status')
    const reference = params.get('reference') || params.get('trxref') || params.get('transaction_id')
    if (status && status !== 'successful' && status !== 'success') {
      setMessage('The payment was not completed. Premium is still off.')
      return
    }
    if (!reference) {
      setMessage('Paystack did not send a payment reference. If you were charged, Premium turns on when the notification arrives.')
      return
    }
    userApi
      .confirmPremium(reference)
      .then((res) => {
        if (res.ends_at) {
          setMessage(`Premium is on until ${new Date(res.ends_at).toLocaleDateString()}.`)
        } else {
          setMessage('Premium is on for this account.')
        }
      })
      .catch((e) => {
        setMessage(e instanceof Error ? e.message : 'Could not confirm the payment yet.')
      })
  }, [params])

  return (
    <div className="user-app-content--no-nav">
      <MomAppBar pageTitle="Premium" onBack={() => navigate(appPath())} />
      <div style={{ padding: 16 }}>
        <div className="app-card">
          <p className="u-body" style={{ margin: 0 }}>{message}</p>
          <button type="button" className="gradient-btn" style={{ marginTop: 16 }} onClick={() => navigate(appPath())}>
            Back to IGetBelle
          </button>
        </div>
      </div>
    </div>
  )
}
