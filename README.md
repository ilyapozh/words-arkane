### words-arkane

# Project structure

├── node_modules/          # Installed dependencies
├── public/                # Public assets (favicon, etc.)
├── index.html             # Vite entry HTML
├── package.json           # Dependencies + scripts
├── tsconfig.json          # TypeScript config
├── vite.config.ts         # Vite config
├── .eslintrc.cjs          # (optional) ESLint config
├── .prettierrc            # (optional) Prettier config
└── src/                   # Source code
    ├── main.tsx           # React entry point
    ├── App.tsx            # Root component (layout)
    │
    ├── game/              # Game-related logic
    │   ├── GameCanvas.tsx # Main game canvas with loop
    │   ├── constants.ts   # Sizes, speeds, layout constants
    │   └── types.ts       # Shared type definitions
    │
    └── ui/                # UI-only components
    │    └── WordBar.tsx    # Right-side collected words bar
    │
    └── hooks/                    # Hooks
        └── useElementSize.tsx    # Responsive components sizes