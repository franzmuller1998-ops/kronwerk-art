// Стек посещённых в этой вкладке страниц. Нужен кнопке «Назад»: если до текущей страницы мы дошли внутри сайта,
// возвращаемся по истории браузера, а если человек пришёл по прямой ссылке, ведём на запасную страницу, а не уводим с сайта.
const KEY = 'kw-stack'
const read = (): string[] => { try { return JSON.parse(sessionStorage.getItem(KEY) || '[]') } catch { return [] } }

export function trackPage(path: string) {
  try {
    const s = read()
    if (s[s.length - 1] === path) return
    if (s[s.length - 2] === path) s.pop() // вернулись назад
    else s.push(path)
    sessionStorage.setItem(KEY, JSON.stringify(s.slice(-50)))
  } catch {}
}
export const canGoBack = () => read().length > 1
