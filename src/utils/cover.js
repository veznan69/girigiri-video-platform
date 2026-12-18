const DEFAULT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#FB7299"/><stop offset="1" stop-color="#00AEEC"/>
  </linearGradient></defs>
  <rect width="640" height="360" fill="url(#g)"/>
  <circle cx="320" cy="150" r="58" fill="rgba(255,255,255,.18)"/>
  <path d="M300 120l52 30-52 30z" fill="#fff"/>
  <text x="320" y="270" text-anchor="middle" fill="#fff" font-size="30" font-family="sans-serif" font-weight="700">girigiri video</text>
</svg>`

export const DEFAULT_COVER = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(DEFAULT_SVG)}`

export function resolveCover(value) {
  return value && String(value).trim() ? value : DEFAULT_COVER
}

export function onCoverError(event) {
  if (event?.target && event.target.src !== DEFAULT_COVER) event.target.src = DEFAULT_COVER
}
