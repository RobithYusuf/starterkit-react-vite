# Admin Panel Starterkit

React + Vite + TypeScript admin panel starterkit with Refine.js, Tailwind CSS, and Radix UI.

## Features

- **Authentication** - Cookie-based auth with Sanctum
- **User Management** - CRUD users with roles
- **Role Management** - Spatie Permission integration
- **Settings** - Dynamic site settings
- **Responsive** - Mobile-friendly sidebar
- **Dark/Light Mode** - Theme support ready

## Tech Stack

- React 19 + TypeScript
- Vite 7
- Refine.js (data provider, auth, routing)
- Tailwind CSS 4
- Radix UI (accessible components)
- Zustand (state management)
- Lucide React (icons)

## Getting Started

1. Copy `.env.example` to `.env` and configure:
```bash
cp .env.example .env
```

2. Install dependencies:
```bash
npm install
```

3. Start development server:
```bash
npm run dev
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API URL | `http://localhost:8000/api/v1` |
| `VITE_BACKEND_URL` | Backend base URL | `http://localhost:8000` |

## Project Structure

```
src/
├── components/
│   ├── layout/          # Sidebar, Header
│   └── ui/              # Radix UI components
├── contexts/            # React contexts
├── hooks/               # Custom hooks
├── lib/                 # Utilities
├── pages/
│   ├── dashboard/       # Dashboard page
│   ├── login/           # Login page
│   ├── users/           # User CRUD
│   ├── roles/           # Role management
│   ├── settings/        # Settings page
│   └── docs/            # Documentation
├── providers/           # Refine providers
├── stores/              # Zustand stores
├── App.tsx              # Main app with routes
├── config.ts            # Configuration
└── main.tsx             # Entry point
```

## Adding New Pages

1. Create page folder in `src/pages/`
2. Add route in `App.tsx`
3. Add menu item in `src/components/layout/sidebar.tsx`
4. Register resource in Refine config (optional)

## Backend Requirements

This admin panel expects a Laravel backend with:
- Laravel Sanctum (cookie auth)
- Spatie Laravel Permission
- API endpoints: `/api/v1/auth/*`, `/api/v1/admin/*`

## License

MIT
