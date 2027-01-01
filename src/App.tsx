import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { STORE_KEY, useStore } from './lib/store'
import { Toasts, PhonePreview } from './components/Overlays'
import Home from './site/Home'
const AdminLayout = lazy(() => import('./admin/AdminLayout'))
const AdminLogin = lazy(() => import('./admin/Login'))
const Today = lazy(() => import('./admin/Today'))
const Renewals = lazy(() => import('./admin/Renewals'))
const Payments = lazy(() => import('./admin/Payments'))
const Offers = lazy(() => import('./admin/Offers'))
const ClassesAdmin = lazy(() => import('./admin/Classes'))
const Camp = lazy(() => import('./admin/Camp'))
const Leads = lazy(() => import('./admin/Leads'))
const Members = lazy(() => import('./admin/Members'))
const MemberDetail = lazy(() => import('./admin/MemberDetail'))
const CheckIns = lazy(() => import('./admin/CheckIns'))
const StaffPage = lazy(() => import('./admin/Staff'))
const EquipmentPage = lazy(() => import('./admin/Equipment'))
const Messages = lazy(() => import('./admin/Messages'))
const MemberLayout = lazy(() => import('./member/MemberLayout'))
const MHome = lazy(() => import('./member/Home'))
const MClasses = lazy(() => import('./member/Book'))
const MWorkout = lazy(() => import('./member/Workout'))
const MProgress = lazy(() => import('./member/Progress'))

/** Keep tabs in sync: book a trial on the site tab, watch it land in the admin tab. */
function useCrossTabSync() {
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORE_KEY) void useStore.persist.rehydrate()
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])
}

export default function App() {
  useCrossTabSync()
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="min-h-dvh grid place-items-center text-mute">Loading…</div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Today />} />
            <Route path="renewals" element={<Renewals />} />
            <Route path="payments" element={<Payments />} />
            <Route path="offers" element={<Offers />} />
            <Route path="classes" element={<ClassesAdmin />} />
            <Route path="camp" element={<Camp />} />
            <Route path="leads" element={<Leads />} />
            <Route path="members" element={<Members />} />
            <Route path="members/:id" element={<MemberDetail />} />
            <Route path="checkins" element={<CheckIns />} />
            <Route path="staff" element={<StaffPage />} />
            <Route path="equipment" element={<EquipmentPage />} />
            <Route path="automations" element={<Messages />} />
          </Route>
          <Route path="/member" element={<MemberLayout />}>
            <Route index element={<MHome />} />
            <Route path="classes" element={<MClasses />} />
            <Route path="workout" element={<MWorkout />} />
            <Route path="progress" element={<MProgress />} />
          </Route>
          <Route path="/app/*" element={<Navigate to="/member" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <Toasts />
      <PhonePreview />
    </BrowserRouter>
  )
}
