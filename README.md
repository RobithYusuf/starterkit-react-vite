# React Vite Admin Panel Starterkit

Admin Panel dengan React, Vite, dan Refine.dev. Dilengkapi User Management, Role Management, Settings, serta integrasi dengan DummyJSON API.

## 🚀 Fitur Utama

- **Dashboard** - Overview dengan statistik dari API
- **User Management** - CRUD Users dengan pagination & search
- **Role Management** - Kelola roles (super-admin, admin, user)
- **Settings** - Pengaturan aplikasi
- **Dark/Light Mode** - Toggle tema
- **Responsive** - Mobile friendly sidebar

## 🛠️ Tech Stack

- React 19
- Vite 7
- TypeScript 5
- Tailwind CSS 4
- Refine.dev (React Admin Framework)
- TanStack Query
- Zustand (State Management)
- Radix UI (Accessible Components)
- Lucide React (Icons)

## 📋 Requirements

- Node.js >= 18
- npm / pnpm

## ⚡ Instalasi

### 1. Clone Repository

```bash
git clone https://github.com/RobithYusuf/starterkit-react-vite.git
cd starterkit-react-vite
```

### 2. Install Dependencies

```bash
npm install
# atau
pnpm install
```

### 3. Setup Environment

```bash
cp .env.example .env
```

### 4. Jalankan Server

```bash
npm run dev
# atau
pnpm dev
```

Buka browser: `http://localhost:3002`

## 🔐 Demo Credentials

- **Email**: admin@example.com
- **Password**: any password (demo mode)

## 📁 Struktur Folder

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
│   └── settings/        # Settings page
├── providers/           # Refine providers
├── stores/              # Zustand stores
├── App.tsx              # Main app with routes
├── config.ts            # Configuration
└── main.tsx             # Entry point
```

## 🌐 API Integration

Menggunakan [DummyJSON](https://dummyjson.com) sebagai public API untuk demo:
- `/users` - 100 sample users
- `/products` - 100 sample products
- `/posts` - 150 sample posts

Ganti dengan Laravel backend API Anda sendiri untuk production.

## 🔧 Customization

### Menambah Menu Sidebar

Edit file `src/components/layout/sidebar.tsx`

### Menambah Halaman Baru

1. Buat folder halaman di `src/pages/`
2. Tambah route di `App.tsx`
3. Tambah menu item di sidebar

## 📄 License

MIT License - Silakan gunakan untuk project pribadi maupun komersial.

## 👤 Author

**Sanggar Koding**
- GitHub: [@RobithYusuf](https://github.com/RobithYusuf)
- Website: [sanggarkoding.com](https://sanggarkoding.com)
