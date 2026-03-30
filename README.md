# HarcamaTakip v2

A modern expense tracking Progressive Web App featuring iOS 26 Liquid Glass design principles and enhanced accessibility.

## What's New in v2

This version is a complete redesign of HarcamaTakip with a focus on:

### Design System
- **Liquid Glass Effects**: Web implementation of iOS 26's signature visual style
- **Concentric Design**: Mathematical corner radius relationships
- **Dynamic Theming**: Light/Dark mode with proper glass adaptations
- **HIG Typography Scale**: SF Pro-inspired typography hierarchy

### Accessibility First
- **WCAG 2.1 AA Compliance**: Minimum 4.5:1 contrast ratios
- **Reduced Motion Support**: Respects `prefers-reduced-motion`
- **Reduced Transparency Support**: Respects `prefers-reduced-transparency`
- **Keyboard Navigation**: Full keyboard accessibility
- **Screen Reader Support**: Comprehensive ARIA labels and live regions
- **Touch Targets**: Minimum 44×44px interactive elements

### Component System
- **GlassEffect**: Reusable glass container component
- **GlassButton**: Primary and secondary action buttons
- **AccessibleIcon**: Icons with proper accessibility
- **Typography Components**: Semantic heading and text components

## Tech Stack

- **React 18** - UI Framework
- **TypeScript** - Type Safety
- **Vite** - Build Tool
- **Tailwind CSS** - Styling with custom iOS 26 utilities
- **Recharts** - Data Visualization
- **Lucide React** - Icons

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## Design Resources

- [iOS 26 Master Design Guide](./iOS_26_Master_Design_Guide.md) - Comprehensive design reference
- [Apple iOS 26 Figma UI Kit](https://www.figma.com/community/file/1527721578857867021/ios-and-ipados-26) - Official Apple design resources

## Features

### Core Features (from v1)
- YNAB API Integration
- Category-based spending breakdown
- Pie chart visualizations
- AI-powered insights (Gemini)
- Transaction search
- Offline support (PWA)

### v2 Enhancements
- Redesigned UI with Liquid Glass
- Improved accessibility throughout
- New component architecture
- Enhanced data visualization
- Better mobile experience

## Project Structure

```
HarcamaTakip-v2/
├── components/
│   ├── ui/                    # Core UI components (new)
│   │   ├── GlassEffect.tsx
│   │   ├── GlassButton.tsx
│   │   ├── Typography.tsx
│   │   └── AccessibleIcon.tsx
│   ├── layout/                # Layout components (new)
│   │   ├── TabBar.tsx
│   │   └── NavigationBar.tsx
│   └── [existing components]
├── hooks/
│   ├── useReducedMotion.ts    # Accessibility hook (new)
│   └── [existing hooks]
├── services/
│   └── [existing services]
├── styles/
│   └── glass.css              # Glass effect styles (new)
├── App.tsx
├── index.css
└── iOS_26_Master_Design_Guide.md
```

## Contributing

This is v2 experimental branch. Please test thoroughly before deploying to production.

## License

MIT
