import {
  KeyValueCard,
  KeyValueColumn,
  KeyValueRow,
} from '../../../components/project/KeyValueCard.jsx';
import {
  allocatedText,
  countryLabel,
  partnerRoleLabel,
  partnerTypeLabel,
  phoneText,
} from '../../../components/project/labels.js';
import { Badge } from '../../../components/ui/Badge.jsx';

/** "Address": the registered address (if any), then "City, Country" (design answer 8). */
const addressOf = (partner) =>
  [partner.registeredAddress, `${partner.city}, ${countryLabel(partner.country)}`]
    .filter(Boolean)
    .join(', ');

/** The partner and its primary contact in two columns (Figma 2057:46418). */
export function OrganizationInformation({ partner }) {
  const contact = partner.primaryContact;
  const activeMembers = partner.members.filter((member) => member.status === 'active').length;
  return (
    <KeyValueCard title="Organization Information">
      <KeyValueColumn>
        <KeyValueRow label="Organization Name" value={partner.name} strong />
        <KeyValueRow
          label="Organization Type"
          value={<Badge variant="type">{partnerTypeLabel(partner.type)}</Badge>}
        />
        <KeyValueRow label="Organization Role" value={partnerRoleLabel(partner.partnerRole)} />
        <KeyValueRow label="Company Email" value={partner.email} email />
        <KeyValueRow
          label="Company Contact No."
          value={phoneText(partner.phoneCountry, partner.phoneNumber)}
        />
        <KeyValueRow label="Address" value={addressOf(partner)} />
      </KeyValueColumn>
      <KeyValueColumn>
        <KeyValueRow
          label="Primary Contact"
          value={contact.fullName}
          note={contact.projectRole ? `(${contact.projectRole})` : undefined}
        />
        <KeyValueRow label="Email" value={contact.email} email />
        <KeyValueRow label="Phone" value={phoneText(contact.phoneCountry, contact.phoneNumber)} />
        <KeyValueRow label="Designation" value={contact.designation} strong />
        <KeyValueRow label="Assigned Personnel" value={allocatedText(activeMembers)} strong />
      </KeyValueColumn>
    </KeyValueCard>
  );
}
