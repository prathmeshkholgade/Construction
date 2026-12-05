export class ChangeEmailPage {
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Change Your Email' });
    this.email = page.getByRole('textbox', { name: 'New work email' });
    this.sendButton = page.getByRole('button', { name: 'Send code' });
    this.cancelLink = page.getByRole('link', { name: 'Cancel' });
  }

  async change(email) {
    await this.email.fill(email);
    await this.sendButton.click();
  }
}
