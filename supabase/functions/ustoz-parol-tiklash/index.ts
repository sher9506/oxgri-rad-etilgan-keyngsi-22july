import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

// ustoz-parol-tiklash — server-side teacher password reset (verify_jwt = false)
// Handles all three steps so TELEGRAM_TOKEN and OTP codes never reach the browser.

const RESET_TTL_MINUTES = 10;
const RESEND_COOLDOWN_SECONDS = 30;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function saltedSha256(parol: string): Promise<string> {
  return sha256Hex(parol + 'juris_salt_2024');
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { action, login_id, kod, yangi_parol } = await req.json();
    if (!action || !login_id) {
      return json({ ok: false, error: "Ma'lumotlar to'liq emas" }, 400);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const loginVariants = [login_id, '+' + login_id];
    const { data: ustoz, error: ustozErr } = await supabase
      .from('ustoz')
      .select('id, full_name, phone, username, telegram_chat_id, status')
      .or(`phone.in.(${loginVariants.map((v) => `"${v}"`).join(',')}),username.in.(${loginVariants.map((v) => `"${v}"`).join(',')})`)
      .maybeSingle();

    if (ustozErr) {
      console.error('ustoz lookup failed', ustozErr);
      return json({ ok: false, error: 'Server xatosi' }, 500);
    }

    if (action === 'yubor') {
      if (!ustoz) return json({ ok: false, error: 'Bu telefon raqam bilan ustoz topilmadi' }, 404);
      if (!ustoz.telegram_chat_id) return json({ ok: false, error: 'Telegram ulanmagan' }, 400);

      // Resend cooldown: rate limit straight from the database
      const { data: lastKod } = await supabase
        .from('parol_reset_kodlar')
        .select('created_at')
        .eq('login_id', login_id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (lastKod && Date.now() - new Date(lastKod.created_at).getTime() < RESEND_COOLDOWN_SECONDS * 1000) {
        return json({ ok: false, error: 'Kod qayta yuborish uchun biroz kuting' }, 429);
      }

      const { data: tokenRow } = await supabase
        .from('settings')
        .select('text_value')
        .eq('key', 'TELEGRAM_TOKEN')
        .maybeSingle();
      if (!tokenRow?.text_value) {
        console.error('TELEGRAM_TOKEN missing in settings');
        return json({ ok: false, error: 'Bot sozlanmagan' }, 500);
      }

      const otpKod = Math.floor(10000 + Math.random() * 90000).toString();
      const expiresAt = new Date(Date.now() + RESET_TTL_MINUTES * 60 * 1000).toISOString();
      const { error: insertErr } = await supabase
        .from('parol_reset_kodlar')
        .insert({ login_id, kod: otpKod, faol: true, expires_at: expiresAt });
      if (insertErr) {
        console.error('otp insert failed', insertErr);
        return json({ ok: false, error: 'Server xatosi' }, 500);
      }

      const tgRes = await fetch(`https://api.telegram.org/bot${tokenRow.text_value}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: ustoz.telegram_chat_id,
          text: `🔐 <b>Parolni tiklash kodi (Ustoz)</b>\n\nKodingiz: <code>${otpKod}</code>\n\n⚠️ ${RESET_TTL_MINUTES} daqiqa amal qiladi.`,
          parse_mode: 'HTML',
        }),
      });
      const tgData = await tgRes.json();
      if (!tgData?.ok) {
        console.error('telegram sendMessage failed', tgData?.description);
        return json({ ok: false, error: 'Kod yuborilmadi — botga yozib tekshiring' }, 500);
      }

      return json({ ok: true });
    }

    if (action === 'tasdiq') {
      if (!kod) return json({ ok: false, error: "Kodni kiriting" }, 400);
      const { data: mosKod } = await supabase
        .from('parol_reset_kodlar')
        .select('id')
        .eq('login_id', login_id)
        .eq('kod', kod)
        .eq('faol', true)
        .gte('expires_at', new Date().toISOString())
        .maybeSingle();
      if (!mosKod) return json({ ok: false, error: "Kod noto'g'ri yoki muddati o'tgan" }, 400);
      return json({ ok: true });
    }

    if (action === 'saqlash') {
      if (!kod) return json({ ok: false, error: "Kodni kiriting" }, 400);
      if (!yangi_parol || yangi_parol.length < 8 || !/[A-Z]/.test(yangi_parol) || !/[0-9]/.test(yangi_parol)) {
        return json({ ok: false, error: 'Parol kamida 8 belgi, katta harf va raqamdan iborat bo\\u2019lsin' }, 400);
      }
      if (!ustoz) return json({ ok: false, error: 'Ustoz topilmadi' }, 404);

      // Atomic single-use claim: check and deactivate in one statement
      const { data: claimed } = await supabase
        .from('parol_reset_kodlar')
        .update({ faol: false })
        .eq('login_id', login_id)
        .eq('kod', kod)
        .eq('faol', true)
        .gte('expires_at', new Date().toISOString())
        .select('id')
        .maybeSingle();
      if (!claimed) return json({ ok: false, error: "Kod noto'g'ri yoki muddati o'tgan" }, 400);

      // New password matches both login checks (salted hash + legacy unsalted)
      const salted = await saltedSha256(yangi_parol);
      const eski = await sha256Hex(yangi_parol);
      const { error: updErr } = await supabase
        .from('ustoz')
        .update({ parol_hash: salted, password_hash: eski })
        .eq('id', ustoz.id);
      if (updErr) {
        console.error('parol update failed', updErr);
        return json({ ok: false, error: 'Server xatosi' }, 500);
      }
      return json({ ok: true });
    }

    return json({ ok: false, error: "Noma'lum amal" }, 400);
  } catch (e: any) {
    console.error('ustoz-parol-tiklash error', e);
    return json({ ok: false, error: 'Server xatosi' }, 500);
  }
});
