# Plan for dark mode

## Files that change

- `frontend/src/theme.ts` and `frontend/src/main.tsx` will initialize the theme on the document root and read and save the browser preference. `frontend/src/App.tsx` will host the toggle in the shared sidebar and pass the mode to the Dashboard.
- `frontend/index.html` will use the selected theme for browser chrome in place of its fixed light `theme-color` value.
- `frontend/src/styles/theme.css` will define the shared color tokens and both palettes. `frontend/src/styles/base.css`, `dashboard.css`, `pipeline.css` and `activities.css` will use those tokens for surfaces, states and controls.
- `frontend/src/features/dashboard/Dashboard.tsx` will use resolved token values for the Chart.js canvas and update the chart when the mode changes.
- Add `frontend/src/theme.test.ts`, `frontend/src/App.test.tsx` and `e2e/dark-mode.spec.ts`. Extend `frontend/src/features/dashboard/Dashboard.test.tsx` for the chart update. Reuse the existing Playwright service fixture and sample data.
- Save `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png` alongside this plan. Record implementation and verification in `docs/STATUS.md`.

## Order of work

1. **Phase 1. Capture the light baseline and centralize colors.** Capture the current Dashboard and Pipeline in desktop Chrome with seeded data, a fixed viewport and loaded fonts. Inventory literal colors in styles, HTML and Chart.js. Move them into tokens using the existing light values, including state tints and chart defaults. Check that the light screens still match before introducing dark values.
2. **Phase 2. Add the preference and toggle.** Use native browser storage scoped to the app origin. Apply a valid saved mode to the document root before the first app render, with light as the fallback. Keep the toggle keyboard accessible with a visible focus indicator and an announced state. Place it in the shared sidebar so record details and the unknown-route page get the same control. Keep browser chrome and native controls in sync with the selected mode.
3. **Phase 3. Apply the dark palette.** Use the brand's dark background, black panels and Sea Mist text. Keep the stage and alert color meanings. Check tables, forms, chart labels and tooltips, dialog backdrops, messages, and pipeline drag and drop states. Resolve CSS tokens to concrete colors for Chart.js and update the canvas in place so the selected month survives a switch. Use the existing React, CSS and Chart.js stack.
4. **Phase 4. Verify and capture.** Run the tests in Proof, walk through all sections in both modes and verify WCAG 2.2 AA text contrast on rendered backgrounds. Compare light mode with the baseline, then capture the four screenshots with the same viewport and data in both modes. Run `npm run check` from the repository root and record the result.

## Risks

- **Light-mode drift.** Token consolidation can change a tint, shadow or native control. Preserve the existing light values and compare screenshots at the same viewport with the same data. Check the laptop layout for sidebar or board overflow.
- **First-paint mismatch or blocked storage.** Reading the saved preference after rendering can flash the wrong mode. Initialize before rendering and handle denied storage reads and writes. The control should still work for the current page session when storage is unavailable.
- **Canvas and dialog colors can lag behind the page.** Chart.js draws its own labels and tooltip. Native controls and dialog backdrops also need explicit checks. Exercise those surfaces immediately after switching modes and after a reload.
- **Brand accents can fail text contrast.** White normal text on solid Cerulean or Raspberry falls below 4.5:1. Verify the actual foreground against its rendered background, including tinted and translucent surfaces. Adjust the dark-mode tokens for any failing pair.

## Proof

### Unit tests

- **Theme preference.** Vitest covers light for a missing or invalid preference, restoring either valid value, saving changes and handling blocked storage.
- **Shared toggle.** React Testing Library covers the toggle's accessible name and announced state, changing the applied theme, and access from an unknown route.
- **Dashboard chart.** Extend the Dashboard test to verify that changing mode updates the chart colors and preserves the selected month and displayed total.

### End-to-end tests

- In `e2e/dark-mode.spec.ts`, emulate a dark device preference in a fresh Chrome context and verify the app starts light. Use the keyboard to enable dark mode, check an actual rendered surface as well as the control state, and reload. Confirm both still indicate dark mode. Visit the Pipeline, a record detail page and an unknown route, then switch back to light and verify it persists after reload.
- Run the existing browser suite to check dashboard, pipeline, record and activity workflows in the default mode. Reuse the isolated test database for the new browser scenario.

### Visual and manual checks

- Close the tab and restart Chrome with the same profile and app URL to verify the saved preference. Check the toggle and representative content across all five sections, record details and the unknown-route page.
- Check WCAG 2.2 AA text contrast, including chart axes and tooltips, dialog text, and loading, error and validation messages. Save the four comparison screenshots under `docs/changes/dark-mode/`.
