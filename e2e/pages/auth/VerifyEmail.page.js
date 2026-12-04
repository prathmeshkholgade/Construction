export class VerifyEmailPage {
  constructor(page) {
    this.page = page;
    this.code = page.getByRole('textbox', { name: 'Enter 6-digit verification code' });
    this.submitButton = page.getByRole('button', { name: 'Verify & Continue' });
    this.resendButton = page.getByRole('button', { name: /^Resend/ });
  }

  async verify(code) {
    await this.code.fill(code);
    await this.submitButton.click();
  }
}
