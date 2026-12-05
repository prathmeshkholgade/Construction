export class DashboardPage {
  constructor(page) {
    this.page = page;
    this.header = page.getByRole('banner');
    this.projectName = page.getByRole('heading', { level: 1 });
    this.sidebar = page.getByRole('complementary');
    this.nav = page.getByRole('navigation', { name: 'Main' });
    this.menuButton = page.getByRole('button', { name: 'Open menu' });
    this.menu = page.getByRole('dialog', { name: 'Menu' });
    this.alert = page.getByRole('alert');
  }

  open(projectId) {
    return this.page.goto(`/projects/${projectId}/dashboard`);
  }

  /** Log out with the icon at the bottom of the sidebar (or of the open menu), and confirm. */
  async logOut(within = this.sidebar) {
    await within.getByRole('button', { name: 'Log out' }).click();
    await this.page
      .getByRole('dialog', { name: 'Log out?' })
      .getByRole('button', { name: 'Log out' })
      .click();
  }
}
