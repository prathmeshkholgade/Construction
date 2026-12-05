export class ProfilePage {
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Complete Your Profile' });
    this.firstName = page.getByRole('textbox', { name: /^First Name/ });
    this.lastName = page.getByRole('textbox', { name: /^Last Name/ });
    this.displayName = page.getByRole('textbox', { name: /^Display Name/ });
    this.email = page.getByRole('textbox', { name: 'Work Email' });
    this.phoneCountry = page.getByRole('combobox', { name: 'Phone Number: country code' });
    this.phoneNumber = page.getByRole('textbox', { name: 'Phone Number' });
    this.jobTitle = page.getByRole('textbox', { name: /^Job Title/ });
    this.department = page.getByRole('combobox', { name: /^Department/ });
    this.photoInput = page.getByLabel('Profile photo', { exact: true });
    this.preview = page.getByRole('img', { name: 'Profile photo: preview' });
    this.uploadButton = page.getByRole('button', { name: 'Upload Photo' });
    this.removeButton = page.getByRole('button', { name: 'Remove profile photo' });
    this.continueButton = page.getByRole('button', { name: 'Continue to Organization Setup' });
  }

  /** file: { name, mimeType, buffer } */
  choosePhoto(file) {
    return this.photoInput.setInputFiles(file);
  }

  async logOut() {
    await this.page.getByRole('button', { name: 'Log out' }).click();
    await this.page.getByRole('dialog').getByRole('button', { name: 'Log out' }).click();
  }
}
