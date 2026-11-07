// Transactional email sending through Resend (server-only).
const RESEND_URL = "https://connector-gateway.lovable.dev/resend/emails";

export type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
};

export async function sendEmail({ to, subject, html }: SendEmailInput): Promise<void> {
  const apiKey = process.env["RESEND_API_KEY"];
  if (!apiKey) throw new Error("RESEND_API_KEY is not configured");
  const gatewayKey = process.env["LOVABLE_API_KEY"];
  if (!gatewayKey) throw new Error("LOVABLE_API_KEY is not configured");

  const from = process.env["RESEND_FROM"] || "AHO <noreply@aho-eg.com>";

  const res = await fetch(RESEND_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${gatewayKey}`,
      "X-Connection-Api-Key": apiKey,
    },
    body: JSON.stringify({ from, to: [to], subject, html }),
  });

  if (!res.ok) {
    const body = await res.text();
    console.error(`Resend send failed [${res.status}]: ${body}`);
    throw new Error(`Resend send failed [${res.status}]`);
  }
}

export function otpEmailHtml(code: string, minutes: number) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
  <body style="margin:0;background:#ffffff;font-family:Tahoma,Arial,sans-serif;color:#0f172a;">
    <div style="max-width:480px;margin:0 auto;padding:32px 24px;">
      <h1 style="margin:0 0 4px;font-size:26px;color:#1D4ED8;">AHO</h1>
      <p style="margin:0 0 24px;font-size:12px;letter-spacing:3px;color:#F59E0B;font-weight:bold;">ALL HOME ORDERS</p>
      <h2 style="margin:0 0 8px;font-size:18px;">كود التحقق الخاص بك</h2>
      <p style="margin:0 0 20px;font-size:14px;color:#475569;">استخدم الكود ده لإكمال الدخول إلى حسابك.</p>
      <div style="font-size:34px;font-weight:bold;letter-spacing:10px;text-align:center;background:#f1f5f9;border-radius:14px;padding:18px 0;direction:ltr;">${code}</div>
      <p style="margin:20px 0 0;font-size:13px;color:#64748b;">الكود صالح لمدة ${minutes} دقائق. لو مش إنت اللي طلبته، تجاهل الرسالة دي.</p>
    </div>
  </body>
</html>`;
}
