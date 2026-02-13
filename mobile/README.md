# HarcamaTakip Mobile 📱

React Native mobile companion app for YNAB (You Need A Budget) - Built with Expo and TypeScript.

## Features ✨

### 📊 Rapor (Report Tab)
- **Spending Analysis**: View your spending by category
- **Pie Chart Visualization**: Interactive pie chart for top 8 categories
- **Cash Flow Stats**: Track income, expenses, and net cash flow
- **Category Breakdown**: Detailed list with amounts and percentages
- **Pull-to-Refresh**: Swipe down to refresh your data

### 📅 Gelecek (Future Tab)
- **Scheduled Transactions**: View all upcoming scheduled payments
- **Monthly Projections**: See projections for 3, 6, or 12 months ahead
- **Next 30 Days**: Quick view of upcoming payments
- **Recurring Badges**: Identify recurring vs one-time payments
- **Category Breakdown**: Expandable monthly breakdowns by category

### ⚙️ Ayarlar (Config Tab)
- **Secure Token Storage**: Encrypted YNAB API token storage
- **Budget Selection**: Choose from your YNAB budgets
- **Auto-Loading**: Automatically load budgets on token save
- **Token Management**: Update or clear your token anytime

## Tech Stack 🛠

- **Framework**: React Native via Expo 54
- **Language**: TypeScript 5.9
- **Navigation**: Expo Router 6
- **Charts**: react-native-chart-kit + react-native-svg
- **Storage**: expo-secure-store (encrypted)
- **UI**: React Native components with haptic feedback
- **State**: React hooks (useState, useEffect, useMemo)

## Installation 🚀

### Prerequisites
- Node.js 18+ and npm
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator (Mac) or Android Emulator

### Setup

```bash
# Navigate to mobile directory
cd mobile

# Install dependencies
npm install

# Start development server
npm start
```

### Running on Simulators

```bash
# iOS (Mac only)
npm run ios

# Android
npm run android

# Web (for testing)
npm run web
```

## Project Structure 📁

```
mobile/
├── app/                    # Expo Router screens
│   ├── (tabs)/            # Tab navigation
│   │   ├── index.tsx      # Report tab
│   │   ├── future.tsx     # Future tab
│   │   └── config.tsx     # Config tab
│   └── _layout.tsx        # Root layout
├── components/            # Reusable components
│   └── Themed.tsx         # Themed components
├── hooks/                 # Custom React hooks
│   ├── useReportData.ts   # Report data hook
│   ├── useFutureData.ts   # Future data hook
│   └── useTransactionSearch.ts
├── services/              # API services
│   └── ynabService.ts     # YNAB API client
├── types/                 # TypeScript types
│   ├── ynab.ts           # YNAB types
│   └── index.ts          # Re-exports
├── utils/                 # Utility functions
│   ├── index.ts          # Formatters, helpers
│   └── storage.ts        # Secure storage wrapper
├── assets/               # Images, fonts
├── app.json             # Expo configuration
├── package.json         # Dependencies
└── tsconfig.json        # TypeScript config
```

## Configuration 🔧

### YNAB API Token

1. Open the app
2. Go to **Ayarlar** (Settings) tab
3. Get your Personal Access Token from [app.ynab.com/settings](https://app.ynab.com/settings)
4. Enter the token and tap **Kaydet** (Save)
5. Your budgets will load automatically

### App Configuration

Edit `app.json` to customize:
- App name and slug
- Bundle identifiers (iOS/Android)
- Splash screen colors
- App icons
- Permissions

## Building 📦

### Development Build

```bash
# Install Expo Application Services CLI
npm install -g eas-cli

# Login to Expo
eas login

# Configure project
eas build:configure

# Build for Android
eas build --platform android --profile development

# Build for iOS (Mac only)
eas build --platform ios --profile development
```

### Production Build

```bash
# Android APK
eas build --platform android --profile production

# iOS IPA (requires Apple Developer account)
eas build --platform ios --profile production
```

## Features Detail 🎯

### Pull-to-Refresh
- Available on Report and Future tabs
- Light haptic feedback on pull
- Smooth refresh animation
- Fetches latest data from YNAB

### Haptic Feedback
- **Light Impact**: Pull-to-refresh, toggles
- **Medium Impact**: Buttons, saves
- **Selection**: Picker changes
- **Warning**: Destructive actions

### Secure Storage
- YNAB token encrypted with expo-secure-store
- Platform-specific secure storage (Keychain on iOS, Keystore on Android)
- Automatic token persistence

### Error Handling
- Network error recovery
- Invalid token detection
- Empty state guidance
- Retry functionality

## Development 💻

### Type Checking

```bash
npm run test
# or
npx tsc --noEmit --skipLibCheck
```

### Code Structure

- **Hooks**: Custom hooks for data fetching and state management
- **Services**: YNAB API integration
- **Utils**: Formatting, caching, storage
- **Types**: Full TypeScript coverage

### Best Practices

- TypeScript strict mode
- React hooks for state
- Memoization for performance
- Secure token storage
- Error boundaries
- Loading states
- Empty states

## Troubleshooting 🔍

### Common Issues

**Token not saving:**
- Check network connection
- Verify token is valid (from YNAB settings)
- Check console for errors

**Data not loading:**
- Pull to refresh
- Check token is saved
- Verify YNAB API is accessible
- Check console for API errors

**Build errors:**
- Clear cache: `npx expo start -c`
- Reinstall deps: `rm -rf node_modules && npm install`
- Check Node version: `node --version` (should be 18+)

## Performance ⚡

- **Caching**: Prevents duplicate API calls
- **Memoization**: useMemo for expensive calculations
- **Lazy Loading**: Data loads on demand
- **Optimized Rendering**: React.memo where needed

## Security 🔒

- Encrypted token storage (expo-secure-store)
- HTTPS-only API calls
- No token logging
- Secure platform storage (Keychain/Keystore)

## Localization 🌍

- Turkish language (TR)
- Turkish currency formatting (₺)
- Turkish month names
- Turkish date formatting

## Version History 📝

### v1.0.0 (2026-02-13)
- ✅ Initial release
- ✅ Report tab with pie chart
- ✅ Future tab with projections
- ✅ Config tab with secure storage
- ✅ Pull-to-refresh
- ✅ Haptic feedback
- ✅ Turkish localization

## Credits 👏

- Built with [Expo](https://expo.dev)
- Charts by [react-native-chart-kit](https://github.com/indiespirit/react-native-chart-kit)
- Icons by [FontAwesome](https://fontawesome.com)
- API by [YNAB](https://api.ynab.com)

## License 📄

See main project LICENSE file.

## Support 💬

For issues, questions, or feature requests, please open an issue on the main repository.

---

**Built with ❤️ using React Native & Expo**
