import locationIcon from '../../../assets/project/location-muted.svg';
import { InfoText, InfoTile, InfoTileGrid } from '../../../components/project/InfoTile.jsx';
import { executionStageLabel, projectTypeLabel } from '../../../components/project/labels.js';
import { formatAmount } from '../../../utils/formatAmount.js';
import { formatDate } from '../../../utils/formatDate.js';

const money = (value) => (value ? `₹${formatAmount(value).replace(/\.00$/, '')}` : null);

/** "Project Information": eight tiles and the description. */
export function ProjectInformation({ project }) {
  return (
    <section
      aria-labelledby="project-information"
      className="flex w-full flex-col gap-4 rounded-card bg-surface p-4"
    >
      <div className="flex flex-col gap-0.5">
        <h3
          id="project-information"
          className="text-section font-semibold tracking-[-0.375px] text-primary-strong"
        >
          Project Information
        </h3>
        <p className="text-caption tracking-[0.12px] text-text-muted">
          Core metadata, commercial value, and schedule boundaries.
        </p>
      </div>
      <InfoTileGrid>
        <InfoTile label="Project Owner" value={project.clientName} />
        <InfoTile label="Project Type" value={projectTypeLabel(project.type)} />
        <InfoTile label="Location" value={project.location} icon={locationIcon} />
        <InfoTile label="Project Manager" value={project.projectManagerName} />
        <InfoTile label="Project Value" value={money(project.value)} emphasis />
        <InfoTile label="Start Date" value={formatDate(project.startDate)} />
        <InfoTile label="Expected Completion" value={formatDate(project.expectedCompletionDate)} />
        <InfoTile label="Execution Stage" value={executionStageLabel(project.executionStage)} />
      </InfoTileGrid>
      <InfoText label="Description" value={project.description} />
    </section>
  );
}
