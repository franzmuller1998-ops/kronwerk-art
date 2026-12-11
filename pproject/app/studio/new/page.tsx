import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import FlowBackdrop from '@/components/FlowBackdrop'
import UploadForm from '@/components/UploadForm'
import Footer from '@/components/Footer'
import BackLink from '@/components/BackLink'
import { currentUser } from '@/lib/auth'

export const metadata: Metadata = { title: 'Новая работа' }

export default async function NewWork() {
  if (!(await currentUser())) redirect('/login?next=/studio/new')
  return (
    <div className="relative">
      <FlowBackdrop speed={0.15} intensity={0.7} vignette={1.0} />
      <main className="relative z-10 min-h-[100svh] px-6 pb-24 pt-32 md:px-10">
        <BackLink fallback="/studio" className="mb-8" />
        <h1 className="font-display text-5xl tracking-tight md:text-7xl">Новая работа</h1>
        <div className="mt-12 max-w-2xl"><UploadForm /></div>
      </main>
      <Footer />
    </div>
  )
}
