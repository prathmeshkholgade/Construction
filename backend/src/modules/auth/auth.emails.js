// Nothing that a person typed goes into these emails. Anyone can sign up with someone else's
// address, and could otherwise send them a message in our name.

const layout = (content) =>
  `<div style="max-width:480px;margin:0 auto;padding:24px;font-family:Arial,sans-serif;font-size:15px;line-height:22px;color:#0b1c30">${content}</div>`;

export function verificationEmail({ to, code }) {
  const intro = 'Use this code to verify your email address:';
  const validity = 'The code is valid for 10 minutes. Do not share it with anyone.';
  const ignore = 'If you did not create an account, you can ignore this email.';
  return {
    to,
    subject: 'Your Real Construction verification code',
    text: [intro, code, validity, ignore].join('\n\n'),
    html: layout(
      `<p>${intro}</p><p style="font-size:32px;line-height:40px;font-weight:bold;letter-spacing:8px;color:#002270">${code}</p><p>${validity}</p><p style="color:#444651">${ignore}</p>`,
    ),
  };
}
