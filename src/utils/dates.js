const dateTime = new Intl.DateTimeFormat('en-CA', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

// ISO time → "Dec 23, 2026, 3:05 p.m."
export function formatDateTime(iso) {
  return dateTime.format(new Date(iso))
}

// Today as "2026-12-23", in the user's own time zone.
export function todayStamp() {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
