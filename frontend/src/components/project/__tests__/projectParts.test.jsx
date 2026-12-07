import { render, screen, within } from '@testing-library/react';
import { InfoCallout } from '../InfoCallout.jsx';
import { InfoText, InfoTile, InfoTileGrid } from '../InfoTile.jsx';
import { KeyValueCard, KeyValueColumn, KeyValueRow } from '../KeyValueCard.jsx';
import {
  MilestoneCountdown,
  countdownText,
  daysUntil,
  localToday,
} from '../MilestoneCountdown.jsx';
import { MilestoneName } from '../MilestoneName.jsx';
import { RolePill } from '../MemberPills.jsx';
import { NumberedFormCard } from '../NumberedFormCard.jsx';

describe('NumberedFormCard', () => {
  test('a section named by its title, with the zero-padded part number and the fields', () => {
    render(
      <NumberedFormCard part={1} icon="org.svg" title="Organization Information" description="Core">
        <label>
          Name <input />
        </label>
      </NumberedFormCard>,
    );
    const card = screen.getByRole('region', { name: 'Organization Information' });
    expect(within(card).getByRole('heading', { level: 3 })).toHaveTextContent(
      'Organization Information',
    );
    expect(within(card).getByText('Part 01')).toHaveClass('uppercase');
    expect(within(card).getByText('Core')).toBeInTheDocument();
    expect(within(card).getByLabelText('Name')).toBeInTheDocument();
  });

  test.each([
    ['primary', 'bg-primary'],
    ['soft', 'bg-tint'],
  ])('icon tone %s', (tone, className) => {
    const { container } = render(<NumberedFormCard part={2} icon="c.svg" tone={tone} title="T" />);
    expect(container.querySelector('img').parentElement).toHaveClass(className);
    expect(screen.getByText('Part 02')).toBeInTheDocument();
  });
});

test('InfoCallout is a note with a decorative icon', () => {
  const { container } = render(<InfoCallout>Primary contacts are representatives.</InfoCallout>);
  expect(screen.getByRole('note')).toHaveTextContent('Primary contacts are representatives.');
  expect(container.querySelector('img')).toHaveAttribute('alt', '');
});

describe('InfoTile', () => {
  test('a label and its value in a description list, with an optional icon', () => {
    const { container } = render(
      <InfoTileGrid>
        <InfoTile label="Project Owner" value="ABC Enterprise" />
        <InfoTile label="Location" value="Bhopal" icon="pin.svg" />
      </InfoTileGrid>,
    );
    expect(screen.getByText('Project Owner').tagName).toBe('DT');
    expect(screen.getByText('ABC Enterprise').closest('dd')).toHaveClass('text-body');
    expect(container.querySelectorAll('img')).toHaveLength(1);
    expect(container.querySelector('dl')).toHaveClass('lg:grid-cols-4', 'sm:grid-cols-2');
  });

  test.each([null, undefined, '', '   '])('an empty value (%j) reads "—"', (value) => {
    render(<InfoTile label="Project Manager" value={value} />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  test('emphasis makes the value bold and larger', () => {
    render(<InfoTile label="Project Value" value="₹25,00,00,000" emphasis />);
    expect(screen.getByText('₹25,00,00,000').closest('dd')).toHaveClass('font-bold');
  });

  test('InfoText shows the text, or "—" when empty', () => {
    const { rerender } = render(<InfoText label="Description" value="A tower." />);
    expect(screen.getByText('A tower.')).toBeInTheDocument();
    rerender(<InfoText label="Description" value={null} />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});

describe('KeyValueCard', () => {
  function renderCard(rowProps) {
    return render(
      <KeyValueCard title="Organization Information">
        <KeyValueColumn>
          <KeyValueRow label="Organization Name" {...rowProps} />
        </KeyValueColumn>
      </KeyValueCard>,
    );
  }

  test('a section named by its title; the row pairs the label with its value', () => {
    renderCard({ value: 'ABC Construction', strong: true });
    expect(screen.getByRole('region', { name: 'Organization Information' })).toBeInTheDocument();
    expect(screen.getByText('Organization Name').tagName).toBe('DT');
    expect(screen.getByText('ABC Construction')).toHaveClass('font-semibold', 'text-right');
  });

  test('an email is a mailto link', () => {
    renderCard({ value: 'contact@abc.com', email: true });
    expect(screen.getByRole('link', { name: 'contact@abc.com' })).toHaveAttribute(
      'href',
      'mailto:contact@abc.com',
    );
  });

  test('an empty value reads "—", with no link and no note', () => {
    renderCard({ value: '', email: true, note: '(Site Lead)' });
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByText('(Site Lead)')).not.toBeInTheDocument();
  });

  test('a note follows the value in smaller grey text', () => {
    renderCard({ value: 'Rahul Sharma', note: '(Project Manager)' });
    expect(screen.getByText('(Project Manager)')).toHaveClass('text-caption', 'text-text-muted');
  });
});

describe('milestone countdown', () => {
  test.each([
    ['2026-11-30', '2026-10-03', 58],
    ['2026-10-03', '2026-10-03', 0],
    ['2026-10-01', '2026-10-03', -2],
    ['2027-03-01', '2027-02-28', 1],
    ['2028-03-01', '2028-02-28', 2],
  ])('daysUntil(%s) from %s is %i', (date, today, days) => {
    expect(daysUntil(date, today)).toBe(days);
  });

  test.each([
    [5, 'in 5 days'],
    [1, 'in 1 day'],
    [0, 'today'],
    [-1, '1 day ago'],
    [-3, '3 days ago'],
  ])('countdownText(%i) is "%s"', (days, text) => {
    expect(countdownText(days)).toBe(text);
  });

  test('localToday is the local calendar date', () => {
    expect(localToday(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });

  test('a future date: the formatted date and "in N days" in blue', () => {
    render(<MilestoneCountdown plannedDate="2026-11-30" status="upcoming" today="2026-10-03" />);
    expect(screen.getByText('30 Nov 2026')).toBeInTheDocument();
    expect(screen.getByText('in 58 days')).toHaveClass('text-brand-glow');
  });

  test('a past date reads "N days ago" in red', () => {
    render(<MilestoneCountdown plannedDate="2026-10-01" status="delayed" today="2026-10-03" />);
    expect(screen.getByText('2 days ago')).toHaveClass('text-danger');
  });

  test('a completed milestone has no countdown', () => {
    render(<MilestoneCountdown plannedDate="2026-10-01" status="completed" today="2026-10-03" />);
    expect(screen.getByText('01 Oct 2026')).toBeInTheDocument();
    expect(screen.queryByText(/ago|today|in \d/)).not.toBeInTheDocument();
  });
});

describe('MilestoneName', () => {
  test('a critical path gate shows the diamond, named for screen readers', () => {
    render(<MilestoneName name="Foundation Completion" code="GATE-01" isCriticalPath />);
    expect(screen.getByRole('img', { name: 'Critical path gate' })).toBeInTheDocument();
    expect(screen.getByText('Foundation Completion')).toBeInTheDocument();
    expect(screen.getByText('GATE-01')).toHaveClass('uppercase');
  });

  test('another milestone keeps the space empty, with no image', () => {
    const { container } = render(
      <MilestoneName name="Roof" code="GATE-02" isCriticalPath={false} />,
    );
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(container.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
  });
});

describe('RolePill', () => {
  test("the primary contact's role has the navy dot, another role none", () => {
    const { container, rerender } = render(<RolePill hasDot>Project Manager</RolePill>);
    expect(screen.getByText('Project Manager')).toBeInTheDocument();
    expect(container.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
    rerender(<RolePill>Site Engineer</RolePill>);
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeInTheDocument();
  });

  test('no role reads "—"', () => {
    render(<RolePill>{null}</RolePill>);
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});
