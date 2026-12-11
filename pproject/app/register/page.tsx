import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import FlowBackdrop from '@/components/FlowBackdrop'
import { RegisterForm } from '@/components/AuthForms'
import Footer from '@/components/Footer'
import BackLink from '@/components/BackLink'
import { currentUser } from '@/lib/auth'
import { safeNext } from '@/lib/validate'

export const metadata: Metadata = { title: 'Присоединиться' }

export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next, '')
  if (await currentUser()) redirect(next || '/studio')
  return (
    <div className="relative">
      <FlowBackdrop speed={0.2} intensity={0.9} vignette={1.0} />
      <main className="relative z-10 min-h-[100svh] px-6 pb-24 pt-32 md:flex md:flex-col md:items-center md:px-10">
        <BackLink fallback="/" className="mb-8 md:self-start" />
        <h1 className="font-display text-5xl tracking-tight md:text-center md:text-7xl">Присоединиться</h1>
        <div className="mt-12 w-full max-w-xl"><RegisterForm next={next || undefined} /></div>
      </main>
      <Footer />
    </div>
  )
}
