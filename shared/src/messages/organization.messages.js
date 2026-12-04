import { LIMITS } from '../limits.js';

const { organization } = LIMITS;

// The messages of email and phone fields are in auth.messages.js.
export const organizationMessages = {
  name: {
    required: 'Organization name is required',
    max: `Organization name must be at most ${organization.name} characters`,
  },
  type: { invalid: 'Select an organization type' },
  country: { invalid: 'Select a country' },
  state: {
    required: 'State or region is required',
    max: `State or region must be at most ${organization.state} characters`,
  },
  city: {
    required: 'City is required',
    max: `City must be at most ${organization.city} characters`,
  },
  streetAddress: {
    required: 'Street address is required',
    max: `Street address must be at most ${organization.streetAddress} characters`,
  },
  website: {
    invalid: 'Enter a full website address, such as https://www.example.com',
    max: `Website must be at most ${organization.website} characters`,
  },
};
