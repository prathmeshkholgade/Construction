export class CreateProjectPage {
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Create Project' });
    this.name = page.getByRole('textbox', { name: /^Project Name/ });
    this.type = page.getByRole('combobox', { name: /^Project Type/ });
    this.location = page.getByRole('textbox', { name: /^Location/ });
    this.value = page.getByRole('textbox', { name: /^Project Value/ });
    this.startDate = page.getByLabel(/^Start Date/);
    this.expectedCompletionDate = page.getByLabel(/^Expected Completion/);
    this.description = page.getByRole('textbox', { name: /^Description/ });
    this.backLink = page.getByRole('link', { name: 'Back' });
    this.submitButton = page.getByRole('button', { name: 'Create' });
  }

  /** Fills every field with the values of the Figma frame; `changes` overrides by name. */
  async fillIn(changes = {}) {
    const values = {
      name: 'ABC Residential Tower',
      location: 'Bhopal, Madhya Pradesh',
      value: '250000000',
      startDate: '2026-10-01',
      expectedCompletionDate: '2028-09-30',
      description:
        'Construction of a multi-storey residential development including residential towers, common facilities, parking, and supporting infrastructure.',
      ...changes,
    };
    await this.type.selectOption(changes.type ?? 'residential');
    for (const [name, value] of Object.entries(values)) {
      if (name !== 'type') await this[name].fill(value);
    }
  }
}
