# Branching strategy

This repository now maintains a dedicated **ios** branch, created from the **main** line, to host native SwiftUI work separately from the web app. Use the following guidance when working with branches:

## Long-lived branches
- **main**: Stable line for the web application. Protect with CI and reviews.
- **ios**: Long-lived branch for the native iOS app. Keep history focused on Swift/SwiftUI sources and platform tooling.

## How to start iOS work
1. Make sure you are on `main`, then create a short-lived feature branch off it (e.g., `ios/onboarding`, `ios/charts-budget`).
2. Open pull requests back into `ios` for review and CI before merging.
3. Tag releases independently (e.g., `web-v1.4.0` on `main`, `ios-v0.1.0` on `ios`).

## Tips
- Keep shared docs such as the iOS design system at the repo root so both platforms can reference them.
- Avoid mixing web and iOS changes in the same PR; pick the appropriate long-lived branch for the platform.
- If you ever need to split the iOS app into its own repository, start from the `ios` branch to preserve its focused history.
