# Frontend Rules (React)

## Layout
```
frontend/src/
  app/                    # store.js (makeStore(): one line per slice), App.jsx (checks the session, then shows the pages)
  config/env.js           # the only place that reads import.meta.env
  constants/              # apiEndpoints.js, routePaths.js, requestStatus.js
  services/               # axiosClient.js, setupInterceptors.js, <module>Service.js (one function per endpoint)
  slices/<module>Slice.js # state, createAsyncThunk calls, selectors
  hooks/                  # useAppForm.js and other shared hooks
  routes/                 # AppRoutes.jsx, ProtectedRoute.jsx (logged-in users), GuestRoute.jsx (visitors), OnboardingRoute.jsx (one onboarding step)
  components/form/        # FormController.jsx (reusable Controller), FormInput, FormSelect, FormTextarea
  components/ui/          # shared design-system components (Button, ...)
  components/layout/      # page layouts
  components/<module>/    # components used only by one module
  pages/<module>/<PageName>/  # one folder per Figma page: PageName.jsx, __tests__ (app-level: pages/Home, pages/NotFound)
  styles/                 # index.css (Tailwind entry), tokens.css (Tailwind @theme from Figma variables)
  assets/<module>/        # assets downloaded from Figma
  utils/                  # toApiError.js, applyServerErrors.js
  test/                   # MSW server, renderWithProviders
```

## State and data
- Server calls always go page -> thunk in `slices/` -> function in `services/` -> `axiosClient`. Never import axios or call `fetch` in a component or slice. Thunks return `rejectWithValue(toApiError(error))`. `slices/healthSlice.js` is the example to copy.
- URLs live in `constants/apiEndpoints.js` and page paths in `constants/routePaths.js`.
- Auth: the access token and user live only in Redux memory (`auth` slice); the refresh token is an httpOnly cookie. Never store tokens in localStorage.
- `ProtectedRoute` is UX only; the API enforces authorization.

## Figma fidelity
- The Figma frame is the source of truth for layout, spacing, typography, colors, radii, shadows and assets. Use `/figma-to-module`.
- Style with Tailwind classes. Colors, fonts and radii come from the `@theme` tokens in `styles/tokens.css` (from Figma variables); no hardcoded hex or arbitrary values (`bg-[#...]`) where a token exists. No CSS modules or inline styles unless Tailwind cannot express it.
- Reuse `components/ui/` before creating new components. A Figma component used on more than one page belongs in `components/ui/`.
- Every page must be checked against the Figma screenshot at the frame's width (plus mobile if the design has a mobile frame).
- Every page is responsive, even when Figma has only a desktop frame. It must work from 375 px wide up to the frame width and on short laptop screens (1366x768, 1280x720), with no overlap, no horizontal scroll and no vertical scroll when the content fits. Do not use fixed pixel positions from Figma for page layout. Details: `/figma-to-module` step 3.

## Forms
- `useAppForm({ schema, defaultValues })` with the Joi schema imported from `@construction/shared`, and the `components/form/` fields (`<FormInput name control label />`). Never use `<Controller>` or `register` directly in a page: add a new field type on top of `FormController`. On a failed thunk call `applyServerErrors(error, form)` and show the returned form-level message.
- Show the error message exactly as produced by the schema or returned in `error.fields` by the API. Do not rephrase.
- Disable submit while submitting; show API errors that are not field errors in a form-level alert.

## Accessibility and quality
- Inputs have associated labels; errors are linked with `aria-describedby`; interactive elements are keyboard-reachable.
- Prefer `getByRole`/`getByLabelText` in tests, so tests also guard accessibility.
