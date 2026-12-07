import { useOutletContext } from 'react-router';

/**
 * For a page inside ProjectRoute: { project, reloadProject }. The project is loaded before the
 * page is shown; reloadProject() loads it again, for example after it was edited.
 */
export const useOpenProject = () => useOutletContext();
