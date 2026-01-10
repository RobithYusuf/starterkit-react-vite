import { Outlet } from 'react-router-dom';
import { Sidebar } from './sidebar';
import { Header } from './header';
import { SidebarProvider } from '@/contexts/sidebar-context';

export function Layout() {
  return (
    <SidebarProvider>
      <div className="min-h-screen bg-background overflow-x-hidden">
        <Sidebar />
        <div className="lg:ml-64 min-w-0">
          <Header />
          <main className="p-3 sm:p-4 md:p-6 overflow-x-hidden">
            <div className="max-w-full">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
