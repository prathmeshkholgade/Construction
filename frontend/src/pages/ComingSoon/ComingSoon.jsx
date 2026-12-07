import { EmptyState } from '../../components/ui/EmptyState.jsx';

/**
 * A page of the open project whose module is not built yet (Project, Project Structure). Its
 * module replaces this element in AppRoutes.
 */
export function ComingSoon({ title }) {
  return (
    <EmptyState
      headingLevel={2}
      title={title}
      description="This page is not available yet. It comes with its module."
    />
  );
}
