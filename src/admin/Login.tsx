import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Crest } from '../components/Logo'
import { Button } from '../components/ui'
import { gym } from '../lib/gym'
import { DEMO_KEY } from './AdminLayout'

export default function AdminLogin() {
  const nav = useNavigate()
  const loc = useLocation() as { state?: { from?: string } }
  const enter = () => {
    // DEVELOPMENT ONLY — NOT SECURE FOR PRODUCTION. A demo gate, not authentication.
    sessionStorage.setItem(DEMO_KEY, '1')
    nav(loc.state?.from && loc.state.from !== '/admin/login' ? loc.state.from : '/admin', { replace: true })
  }
  return (
    <div className="min-h-dvh grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="relative hidden lg:flex items-end p-12 bg-panel border-r border-line overflow-hidden steel-tex">
        <p className="display text-[80px] leading-[0.88] max-w-[9ch]">Run the club,<br /><span className="text-crest">not the</span> register.</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-[400px]">
          <Crest size={64} glow />
          <h1 className="display text-[44px] mt-5">{gym.brand.ownerTitle}</h1>
          <p className="text-mute mt-3">Renewals, payments, leads, class batches, the kids camp, staff, equipment and WhatsApp reminders for {gym.name}, {gym.area}.</p>
          <Button variant="primary" size="lg" className="w-full mt-8 h-14" onClick={enter} autoFocus>
            Enter as Owner <ArrowRight size={18} />
          </Button>
          <p className="text-xs text-mute mt-4 leading-relaxed">
            <span className="text-warn font-bold">Demo: sample data. DEVELOPMENT ONLY, NOT SECURE FOR PRODUCTION.</span> No password, fictional members, nothing is really sent. The live version uses OTP login for the owner and each staff member, with role-based access.
          </p>
        </div>
      </div>
    </div>
  )
}
