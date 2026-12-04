export class LoginPage {
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Welcome Back' });
    this.email = page.getByLabel('Work email');
    this.password = page.getByLabel('Password', { exact: true });
    this.signIn = page.getByRole('button', { name: 'Sign In' });
    this.alert = page.getByRole('alert');
  }

  open() {
    return this.page.goto('/login');
  }

  async logIn(email, password) {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.signIn.click();
  }
}
