import { env, useResend } from '../config/env.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapLayout(title, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:24px;background:#f7f6f2;font-family:Poppins,Arial,sans-serif;color:#14213d;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e4ea;border-radius:16px;overflow:hidden;">
    <div style="background:#0b1b3a;padding:24px 28px;color:#ffffff;">
      <div style="font-size:11px;letter-spacing:0.2em;color:#c9a24b;font-weight:700;">MAA AKSHARA PUBLICATIONS</div>
      <h1 style="margin:8px 0 0;font-family:Georgia,serif;font-size:22px;color:#ffffff;">${escapeHtml(title)}</h1>
    </div>
    <div style="padding:26px 28px;font-size:14px;line-height:1.65;color:#334155;">
      ${bodyHtml}
    </div>
    <div style="background:#f7f6f2;border-top:1px solid #e2e4ea;padding:16px 28px;font-size:11px;color:#64748b;text-align:center;">
      © ${new Date().getFullYear()} Maa Akshara Group of Publications — We bring author and reader together.
    </div>
  </div>
</body>
</html>`;
}

export async function sendEmail({ to, subject, html, text }) {
  if (!useResend) {
    return { sent: false, skipped: true, reason: 'RESEND_API_KEY not configured' };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.resendFromEmail,
        to: Array.isArray(to) ? to : [to],
        subject,
        html,
        ...(text ? { text } : {}),
        reply_to: env.mailFrom,
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.warn('[Resend] Email delivery rejected:', response.status, data?.message || data);
      return { sent: false, status: response.status, error: data?.message || 'Resend API error' };
    }
    return { sent: true, id: data?.id || null };
  } catch (err) {
    console.warn('[Resend] Email send error:', err.message);
    return { sent: false, error: err.message };
  }
}

export async function sendConfirmationEmail({ user, confirmUrl }) {
  const safeName = escapeHtml(user.full_name || 'Reader');
  const html = wrapLayout(
    'Confirm Your Email Address',
    `<p>Namaste <strong>${safeName}</strong>,</p>
     <p>Thank you for registering with <strong>Maa Akshara Publications</strong>. Please confirm your email address to verify your reader account:</p>
     <p style="margin:24px 0;">
       <a href="${escapeHtml(confirmUrl)}" style="display:inline-block;background:#c9a24b;color:#0b1b3a;text-decoration:none;font-weight:700;padding:12px 24px;border-radius:8px;">
         Confirm Email Address
       </a>
     </p>
     <p style="font-size:12px;color:#64748b;word-break:break-all;">If the button does not work, copy and paste this link into your browser:<br>${escapeHtml(confirmUrl)}</p>
     <p style="font-size:12px;color:#64748b;">Registered Email: ${escapeHtml(user.email)}</p>`
  );

  return sendEmail({
    to: user.email,
    subject: 'Confirm your email — Maa Akshara Publications',
    html,
    text: `Namaste ${user.full_name}, please confirm your email address for Maa Akshara Publications: ${confirmUrl}`,
  });
}

export async function sendWelcomeEmail(user) {
  const safeName = escapeHtml(user.full_name);
  const loginUrl = `${env.clientUrl.split(',')[0].trim()}/journals`;
  const html = wrapLayout(
    'Welcome to Maa Akshara Publications',
    `<p>Namaste <strong>${safeName}</strong>,</p>
     <p>Your reader account has been created successfully. You can now inspect free Index/Table of Contents previews across our peer-reviewed journal library and unlock complete issues inside our secure browser-based reader.</p>
     <p style="margin:22px 0;">
       <a href="${escapeHtml(loginUrl)}" style="display:inline-block;background:#c9a24b;color:#0b1b3a;text-decoration:none;font-weight:700;padding:11px 22px;border-radius:8px;">
         Explore Journal Library
       </a>
     </p>
     <p style="font-size:12px;color:#64748b;">Registered Email: ${escapeHtml(user.email)}</p>`
  );

  return sendEmail({
    to: user.email,
    subject: 'Welcome to Maa Akshara Publications',
    html,
    text: `Namaste ${user.full_name}, your Maa Akshara Publications reader account (${user.email}) is now active.`,
  });
}

export async function sendPaymentReceiptEmail({ user, payment, itemTitle }) {
  const amountInr = (Number(payment.amount_paise || 0) / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const dashboardUrl = `${env.clientUrl.split(',')[0].trim()}/dashboard`;
  const html = wrapLayout(
    'Payment Verified — Access Activated',
    `<p>Namaste <strong>${escapeHtml(user.full_name)}</strong>,</p>
     <p>Your payment has been verified and your digital access is now active.</p>
     <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:13px;">
       <tr><td style="padding:8px 0;border-bottom:1px solid #e2e4ea;color:#64748b;">Item</td><td style="padding:8px 0;border-bottom:1px solid #e2e4ea;text-align:right;font-weight:600;color:#0b1b3a;">${escapeHtml(itemTitle)}</td></tr>
       <tr><td style="padding:8px 0;border-bottom:1px solid #e2e4ea;color:#64748b;">Amount Paid</td><td style="padding:8px 0;border-bottom:1px solid #e2e4ea;text-align:right;font-weight:700;color:#0a7d3c;">₹${escapeHtml(amountInr)}</td></tr>
       <tr><td style="padding:8px 0;border-bottom:1px solid #e2e4ea;color:#64748b;">Order ID</td><td style="padding:8px 0;border-bottom:1px solid #e2e4ea;text-align:right;font-family:monospace;">${escapeHtml(payment.razorpay_order_id)}</td></tr>
       <tr><td style="padding:8px 0;color:#64748b;">Payment ID</td><td style="padding:8px 0;text-align:right;font-family:monospace;">${escapeHtml(payment.razorpay_payment_id || '—')}</td></tr>
     </table>
     <p style="margin:22px 0;">
       <a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;background:#c9a24b;color:#0b1b3a;text-decoration:none;font-weight:700;padding:11px 22px;border-radius:8px;">
         Open My Library
       </a>
     </p>`
  );

  return sendEmail({
    to: user.email,
    subject: `Receipt: ${itemTitle} — Maa Akshara Publications`,
    html,
    text: `Payment verified for ${itemTitle} (₹${amountInr}). Order: ${payment.razorpay_order_id}.`,
  });
}
