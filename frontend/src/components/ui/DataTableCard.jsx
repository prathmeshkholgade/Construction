import { LoadFailed } from './LoadFailed.jsx';
import { RowMenu } from './RowMenu.jsx';
import { Spinner } from './Spinner.jsx';

const ALIGN = { start: 'text-left', end: 'text-right' };

/**
 * A white card with a title and a table, as in Figma ("Organizations", "Milestones",
 * "Project Members").
 *
 * - icon, title, description: the header; actions: buttons at its right.
 * - columns: [{ key, header, render(row), align ("start" | "end"), className }]. Without render
 *   the cell shows row[key].
 * - rows and getRowKey(row) (default row.id).
 * - rowMenu(row): { label, items } for the "⋮" menu of RowMenu, in an "Actions" column at the
 *   end. Return null for a row without actions.
 * - isLoading, error (an API error with message) and onRetry, emptyState (shown instead of the
 *   table when there are no rows), footer (a line under the table).
 */
export function DataTableCard({
  icon,
  title,
  description,
  actions,
  columns,
  rows = [],
  getRowKey = (row) => row.id,
  rowMenu,
  isLoading = false,
  error,
  onRetry,
  emptyState,
  footer,
  headingLevel = 2,
}) {
  const Heading = `h${headingLevel}`;
  const allColumns = rowMenu
    ? [...columns, { key: '__actions', header: 'Actions', align: 'end', isMenu: true }]
    : columns;

  let body;
  if (isLoading) {
    body = (
      <div className="flex justify-center p-6 text-primary" role="status">
        <Spinner />
        <span className="sr-only">Loading…</span>
      </div>
    );
  } else if (error) {
    body = (
      <div className="px-4 pb-4">
        <LoadFailed message={error.message} onRetry={onRetry} />
      </div>
    );
  } else if (rows.length === 0 && emptyState) {
    body = <div className="px-4 pb-4">{emptyState}</div>;
  } else {
    body = (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead className="bg-control-soft">
            <tr>
              {allColumns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`px-3 py-3.75 text-table-head font-semibold whitespace-nowrap text-text-muted uppercase first:pl-4 last:pr-4 ${ALIGN[column.align ?? 'start']}`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const menu = rowMenu?.(row);
              return (
                <tr key={getRowKey(row)}>
                  {allColumns.map((column) => (
                    <td
                      key={column.key}
                      className={`px-3 py-3 align-middle text-cell text-text first:pl-4 last:pr-4 ${ALIGN[column.align ?? 'start']} ${column.className ?? ''}`}
                    >
                      {column.isMenu
                        ? menu && (
                            <div className="flex justify-end">
                              <RowMenu label={menu.label} items={menu.items} />
                            </div>
                          )
                        : (column.render?.(row) ?? row[column.key])}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <section className="flex w-full flex-col overflow-hidden rounded-card bg-surface shadow-control">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          {icon && <img className="shrink-0" src={icon} alt="" />}
          <div className="flex min-w-0 flex-col">
            <Heading className="text-section font-semibold text-text">{title}</Heading>
            {description && <p className="text-caption text-text-muted">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex items-center gap-1">{actions}</div>}
      </div>
      {body}
      {footer && <div className="border-t border-divider px-4 py-2 text-caption">{footer}</div>}
    </section>
  );
}
