import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { REQUEST_STATUS } from '../../constants/requestStatus.js';
import { loadStructure, selectStructureState } from '../../slices/projectStructureSlice.js';

/**
 * Loads the structure of the open project on every visit, and keeps the view state of the tree:
 * which rows are open and the search text. The structure of this project that is already in
 * the store shows at once while it loads again. Level 1 rows start open.
 */
export function useStructure(projectId) {
  const dispatch = useDispatch();
  const state = useSelector(selectStructureState);
  const structure = state.projectId === projectId ? state.structure : null;
  const [expandedIds, setExpandedIds] = useState(null);
  const [search, setSearch] = useState('');

  const reload = useCallback(() => dispatch(loadStructure(projectId)), [dispatch, projectId]);
  useEffect(() => {
    reload();
  }, [reload]);

  const levelOneIds = () =>
    new Set(structure.items.filter(({ level }) => level === 1).map(({ id }) => id));
  // Until the user opens or closes a row, the level 1 rows of the structure are open.
  const shownIds = expandedIds ?? (structure ? levelOneIds() : new Set());

  const toggle = (id) => {
    const next = new Set(shownIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedIds(next);
  };
  /** Opens one row, for example after an item was added under it. */
  const open = (id) => {
    if (!shownIds.has(id)) setExpandedIds(new Set(shownIds).add(id));
  };
  const expandAll = () => setExpandedIds(new Set(structure.items.map(({ id }) => id)));
  const collapseAll = () => setExpandedIds(new Set());

  return {
    structure,
    status: state.projectId === projectId ? state.status : REQUEST_STATUS.loading,
    error: state.projectId === projectId ? state.error : null,
    reload,
    expandedIds: shownIds,
    toggle,
    open,
    expandAll,
    collapseAll,
    search,
    setSearch,
  };
}
