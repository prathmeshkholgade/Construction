import { configureStore } from '@reduxjs/toolkit';
import { authReducer } from '../slices/authSlice.js';
import { healthReducer } from '../slices/healthSlice.js';
import { projectReducer } from '../slices/projectSlice.js';
import { projectStructureReducer } from '../slices/projectStructureSlice.js';

export function makeStore(preloadedState) {
  return configureStore({
    // One line per slice.
    reducer: {
      auth: authReducer,
      health: healthReducer,
      project: projectReducer,
      projectStructure: projectStructureReducer,
    },
    preloadedState,
  });
}
