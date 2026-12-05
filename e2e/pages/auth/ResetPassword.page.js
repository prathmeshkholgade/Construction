export class ResetPasswordPage {
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Set a New Password' });
    this.password = page.getByLabel('New password', { exact: true });
    this.confirmPassword = page.getByLabel('Confirm password', { exact: true });
    this.submitButton = page.getByRole('button', { name: 'Reset Password' });
    this.invalidHeading = page.getByRole('heading', { name: 'Link Not Valid' });
    this.newLinkButton = page.getByRole('link', { name: 'Request a New Link' });
    this.successHeading = page.getByRole('heading', { name: 'Password Changed' });
  }

  open(token) {
    return this.page.goto(`/reset-password?token=${token}`);
  }

  async reset(password, confirmPassword = password) {
    await this.password.fill(password);
    await this.confirmPassword.fill(confirmPassword);
    await this.submitButton.click();
  }
}
