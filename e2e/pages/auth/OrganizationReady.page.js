export class OrganizationReadyPage {
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Your Organization Is Ready!' });
    this.copyButton = page.getByRole('button', { name: 'Copy organization ID' });
    this.status = page.getByRole('status');
    this.publicId = page.getByText(/^ORG-\d{6}$/);
    this.createdDate = page.locator('dt', { hasText: 'Created date' }).locator('+ dd');
    this.createProjectLink = page.getByRole('link', { name: 'Create Project' });
    this.backHomeLink = page.getByRole('link', { name: 'Back to home' });
  }

  /** The value of one detail, such as "Organization owner". */
  detail(label) {
    return this.page.locator('dt', { hasText: label }).locator('+ dd');
  }
}
