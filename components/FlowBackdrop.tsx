import ColorFlow, { PALETTES } from './ColorFlow'

/**
 * Цветовое поле на всю страницу: sticky (не fixed, чтобы transform/filter у предков, например переход
 * между страницами, его не ломали) и вынесено из потока отрицательным margin. Секции скроллятся поверх.
 * Это тот же приём, что в app/page.tsx kronwerk-music.
 * По умолчанию палитра photo (сепия главного фото), так что галерея, маркет и остальные страницы в одной гамме с главной.
 */
export default function FlowBackdrop({ palette = 'photo', speed = 0.28, intensity = 1.0, vignette = 1.1 }: { palette?: keyof typeof PALETTES; speed?: number; intensity?: number; vignette?: number }) {
  return (
    <div aria-hidden className="pointer-events-none sticky top-0 z-0 -mb-[100lvh] h-[100lvh]">
      <ColorFlow variant="hero" palette={palette} speed={speed} intensity={intensity} vignette={vignette} className="absolute inset-0" />
    </div>
  )
}
