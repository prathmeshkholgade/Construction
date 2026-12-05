export class SelectProjectPage {
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Projects', exact: true });
    this.cards = page.getByRole('listitem');
    this.activeCount = page.getByText(/^\d+ Active Projects?$/);
    this.createProjectLink = page.getByRole('link', { name: 'Create Project' });
    this.pages = page.getByRole('navigation', { name: 'Pages' });
  }

  /** The card of a project, by its name. */
  card(name) {
    return this.cards.filter({ has: this.page.getByRole('heading', { name, exact: true }) });
  }
}
