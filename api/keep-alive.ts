// Vercel Cron: ping Supabase supaya project free tier tidak di-pause
// (Supabase mem-pause project setelah 7 hari tanpa aktivitas database).
// Jadwal diatur di vercel.json -> "crons".

export async function GET(request: Request) {
  // Kalau CRON_SECRET di-set di env Vercel, Vercel Cron otomatis mengirim
  // header "Authorization: Bearer <CRON_SECRET>". Request lain ditolak.
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret && request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  }

  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')
  const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || ''

  if (!url || !key) {
    return Response.json(
      { ok: false, error: 'SUPABASE_URL / SUPABASE_ANON_KEY (atau versi VITE_) belum di-set di env Vercel' },
      { status: 500 },
    )
  }

  const headers = { apikey: key, Authorization: `Bearer ${key}` }

  try {
    // Query ringan ke tabel supaya benar-benar ada aktivitas di database.
    const res = await fetch(`${url}/rest/v1/admin_profiles?select=id&limit=1`, { headers })
    const ok = res.ok

    console.log(`[keep-alive] Supabase status ${res.status}`)

    return Response.json(
      { ok, status: res.status, timestamp: new Date().toISOString() },
      { status: ok ? 200 : 502 },
    )
  } catch (err) {
    console.error('[keep-alive] Gagal menghubungi Supabase:', err)
    return Response.json({ ok: false, error: String(err) }, { status: 502 })
  }
}
