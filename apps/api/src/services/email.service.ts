export async function sendVerificationEmail(to: string, link: string) {
  return sendEmail(to, link, 'Verify your SaveMate email', 'Welcome! Verify your email:');
}

export async function sendPasswordResetEmail(to: string, link: string) {
  return sendEmail(to, link, 'Reset your SaveMate password', 'Use this link to reset your password:');
}

async function sendEmail(to: string, link: string, subject: string, intro: string) {
  if (process.env.EMAIL_PROVIDER === 'resend' && process.env.RESEND_API_KEY) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM ?? 'SaveMate <noreply@savemate.app>', to,
        subject, html: `<p>${intro}</p><p><a href="${link}">${subject}</a></p>` }),
    });
    if (!response.ok) throw new Error(`Email provider returned ${response.status}`);
    return;
  }
  if (process.env.NODE_ENV === 'production') throw new Error('Email provider is not configured');
  console.info(`[email] ${subject} link for ${to}: ${link}`);
}
