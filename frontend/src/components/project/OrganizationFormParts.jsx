import { COUNTRIES, PARTNER_ROLES, PARTNER_TYPES } from '@construction/shared';
import phoneIcon from '../../assets/icons/phone.svg';
import userIcon from '../../assets/icons/user.svg';
import atIcon from '../../assets/project/at-sign-muted.svg';
import briefcaseIcon from '../../assets/project/briefcase-muted.svg';
import cityIcon from '../../assets/project/city-muted.svg';
import contactIcon from '../../assets/project/contact-card.svg';
import mailIcon from '../../assets/project/mail-muted.svg';
import mobileIcon from '../../assets/project/mobile-muted.svg';
import organizationIcon from '../../assets/project/organization-light.svg';
import { FormInput, FormPhone, FormSelect } from '../form/index.js';
import { InfoCallout } from './InfoCallout.jsx';
import { NumberedFormCard } from './NumberedFormCard.jsx';

const COUNTRY_OPTIONS = COUNTRIES.map(({ code, name }) => ({ value: code, label: name }));

/**
 * Part 01 of Add and Edit Organization (Figma 2019:35280): the partner and its role on this
 * project. nameNote goes under Organization Name (the "Choose the existing organization" link).
 */
export function OrganizationInfoCard({ control, nameNote }) {
  return (
    <NumberedFormCard
      part={1}
      icon={organizationIcon}
      title="Organization Information"
      description="Core company profile, legal classification, and headquarters address."
    >
      <div className="grid gap-x-6 gap-y-4 pt-1 text-sm text-text md:grid-cols-2 xl:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-1">
          <FormInput
            name="name"
            control={control}
            label="Organization Name"
            placeholder="e.g. Apex Infra & Engineering Pvt Ltd"
            autoComplete="organization"
          />
          {nameNote}
        </div>
        <FormSelect
          name="type"
          control={control}
          label="Organization Type"
          options={PARTNER_TYPES}
          placeholder="Select classification type..."
        />
        <FormSelect
          name="partnerRole"
          control={control}
          label="Organization Role"
          options={PARTNER_ROLES}
          placeholder="Select Role...."
        />
        <FormInput
          name="email"
          control={control}
          label="Company Email"
          type="email"
          icon={mailIcon}
          placeholder="e.g. contact@apexinfra.com"
        />
        <FormPhone
          countryName="phoneCountry"
          numberName="phoneNumber"
          control={control}
          label="Company Phone"
          optional
          icon={phoneIcon}
          placeholder="98765 43210"
          compact
        />
        <FormInput
          name="city"
          control={control}
          label="City"
          icon={cityIcon}
          placeholder="e.g. Bhopal"
        />
        <FormSelect name="country" control={control} label="Country" options={COUNTRY_OPTIONS} />
        <div className="min-w-0 md:col-span-2">
          <FormInput
            name="registeredAddress"
            control={control}
            label="Company Registered Address"
            optional
            placeholder="Registered office or fabrication yard address, street, postal code, district..."
          />
        </div>
      </div>
    </NumberedFormCard>
  );
}

/**
 * Part 02: the primary contact's details. before goes ahead of the fields (Edit's contact
 * choice), after behind them (Add's Project Role).
 */
export function PrimaryContactCard({ control, before, after }) {
  return (
    <NumberedFormCard
      part={2}
      icon={contactIcon}
      tone="soft"
      title="Primary Contact Details"
      description="Designated point of contact for this organization in the registry."
    >
      <InfoCallout>
        Primary contacts are registered as organizational representatives. Project membership and
        permission assignments occur when allocating this organization to specific projects.
      </InfoCallout>
      <div className="grid gap-x-6 gap-y-4 pt-1 text-sm text-text md:grid-cols-2">
        {before}
        <FormInput
          name="primaryContact.fullName"
          control={control}
          label="Full Name"
          icon={userIcon}
          placeholder="e.g. Rajesh Kumar"
        />
        <FormInput
          name="primaryContact.email"
          control={control}
          label="Email Address"
          type="email"
          icon={atIcon}
          placeholder="e.g. rajesh.kumar@apexinfra.com"
        />
        <FormPhone
          countryName="primaryContact.phoneCountry"
          numberName="primaryContact.phoneNumber"
          control={control}
          label="Direct Phone Number"
          optional
          icon={mobileIcon}
          placeholder="98111 22334"
          compact
        />
        <FormInput
          name="primaryContact.designation"
          control={control}
          label="Designation"
          optional
          icon={briefcaseIcon}
          placeholder="e.g. Director of Operations / Managing Partner"
        />
        {after}
      </div>
    </NumberedFormCard>
  );
}
