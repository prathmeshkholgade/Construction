export class SignUpPage {
  constructor(page) {
    this.page = page;
    this.fields = {
      fullName: page.getByLabel('Full name'),
      email: page.getByLabel('Work email'),
      phoneNumber: page.getByLabel('Phone number', { exact: true }),
      password: page.getByLabel('Password', { exact: true }),
      confirmPassword: page.getByLabel('Confirm password', { exact: true }),
    };
    this.submitButton = page.getByRole('button', { name: 'Sign Up' });
  }

  open() {
    return this.page.goto('/signup');
  }

  async signUp(values) {
    for (const [name, value] of Object.entries(values)) await this.fields[name].fill(value);
    await this.submitButton.click();
  }
}
