export class CreateOrganizationPage {
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Create Your Organization' });
    this.name = page.getByRole('textbox', { name: /^Organization Name/ });
    this.type = page.getByRole('combobox', { name: /^Organization Type/ });
    this.businessEmail = page.getByRole('textbox', { name: /^Business Email/ });
    this.phoneCountry = page.getByRole('combobox', { name: 'Contact Number: country code' });
    this.phoneNumber = page.getByRole('textbox', { name: 'Contact Number' });
    this.website = page.getByRole('textbox', { name: /^Company Website/ });
    this.country = page.getByRole('combobox', { name: /^Country/ });
    this.state = page.getByRole('textbox', { name: /^State/ });
    this.city = page.getByRole('textbox', { name: /^City/ });
    this.streetAddress = page.getByRole('textbox', { name: /^Complete Street Address/ });
    this.logoInput = page.getByLabel('Organization logo', { exact: true });
    this.preview = page.getByRole('img', { name: 'Organization logo: preview' });
    this.chooseButton = page.getByRole('button', { name: 'Choose File' });
    this.backLink = page.getByRole('link', { name: 'Back' });
    this.submitButton = page.getByRole('button', { name: 'Setup Organization' });
  }

  /** Fills every required field; `changes` overrides one by its name in this page object. */
  async fillIn(changes = {}) {
    const values = {
      name: 'Acme Technologies Inc.',
      businessEmail: 'contact@acme.test',
      phoneNumber: '5550192834',
      state: 'Maharashtra',
      city: 'Pune',
      streetAddress: '1 Example Road',
      ...changes,
    };
    await this.type.selectOption({ label: changes.typeLabel ?? 'Company' });
    for (const [name, value] of Object.entries(values)) {
      if (name !== 'typeLabel') await this[name].fill(value);
    }
  }
}
