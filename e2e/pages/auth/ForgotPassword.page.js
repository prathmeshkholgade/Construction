export class ForgotPasswordPage {
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Forgot Password?' });
    this.email = page.getByLabel('Work email');
    this.sendButton = page.getByRole('button', { name: 'Send Reset Link' });
    this.sentHeading = page.getByRole('heading', { name: 'Check Your Email' });
    this.resendButton = page.getByRole('button', { name: /^Resend/ });
  }

  open() {
    return this.page.goto('/forgot-password');
  }

  async ask(email) {
    await this.email.fill(email);
    await this.sendButton.click();
  }
}
