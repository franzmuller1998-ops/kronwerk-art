import type { Metadata } from 'next'
import FlowBackdrop from '@/components/FlowBackdrop'
import Footer from '@/components/Footer'
import BackLink from '@/components/BackLink'

export const metadata: Metadata = { title: 'Правила платформы' }

// ЧЕРНОВИК. Перед запуском текст должен проверить юрист: персональные данные (152-ФЗ), оферта, правила удаления контента.
const rules: [string, string][] = [
  ['Авторство и права', 'Публикуйте только свои работы или работы, на публикацию которых у вас есть права. Плагиат и чужие работы удаляются, аккаунт может быть заблокирован.'],
  ['Продажа', 'KRONWERK Art не участвует в сделках: оплату, доставку и условия возврата автор и покупатель согласовывают между собой. Платформа показывает цену и статус работы, но не гарантирует сделку.'],
  ['Возраст и контент', 'Платформа только для совершеннолетних. Запрещены контент, нарушающий закон, материалы с насилием над людьми и животными, дискриминацией и призывами к ненависти.'],
  ['Лайки и просмотры', 'Один лайк с аккаунта на работу. Накрутка (боты, обмены, мульти-аккаунты) приводит к обнулению показателей и блокировке.'],
  ['Жалобы', 'Нашли нарушение — нажмите «Пожаловаться» на странице работы или напишите на kronwerk-art@gmail.com.'],
]

export default function Rules() {
  return (
    <div className="relative">
      <FlowBackdrop speed={0.12} intensity={0.6} vignette={1.0} />
      <main className="relative z-10 min-h-[100svh] px-6 pb-24 pt-32 md:px-10">
        <BackLink fallback="/" className="mb-8" />
        <h1 className="font-display text-5xl tracking-tight md:text-7xl">Правила</h1>
        <dl className="mt-12 grid max-w-2xl gap-8">
          {rules.map(([t, d]) => <div key={t}><dt className="font-display text-xl tracking-tight">{t}</dt><dd className="mt-2 text-sm leading-relaxed text-white/75">{d}</dd></div>)}
        </dl>
      </main>
      <Footer />
    </div>
  )
}
