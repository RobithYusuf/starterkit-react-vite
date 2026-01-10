import { useState } from 'react';
import { useLogin } from '@refinedev/core';
import { Mail, Lock, Eye, EyeOff, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import { useSiteSettings } from '@/contexts/site-settings';

export function LoginPage() {
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('password');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { mutate: login, isLoading } = useLogin();
  const { settings, getImageUrl } = useSiteSettings();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    login(
      { email, password },
      {
        onSuccess: () => {
          window.location.href = '/';
        },
        onError: (err) => {
          setError(err?.message || 'Login failed');
        },
      }
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4" style={{ backgroundColor: '#18181b' }}>
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2">
            {settings.site_logo ? (
              <>
                <img 
                  src={getImageUrl(settings.site_logo)} 
                  alt={settings.site_name}
                  className="h-12 w-12 rounded-xl object-contain"
                />
                {settings.site_logo_style === 'icon_name' && (
                  <span className="text-2xl font-bold text-white">
                    {settings.site_name}
                  </span>
                )}
              </>
            ) : (
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl text-white font-bold text-xl" style={{ backgroundColor: '#0EA5E9' }}>
                  {settings.site_name.charAt(0)}
                </div>
                <span className="text-2xl font-bold text-white">
                  {settings.site_name}
                </span>
              </>
            )}
            <span className="ml-1 px-2 py-0.5 text-xs font-medium rounded" style={{ backgroundColor: 'rgba(14, 165, 233, 0.2)', color: '#0EA5E9' }}>
              Admin
            </span>
          </div>
          <h1 className="text-xl font-semibold mt-6 mb-2 text-white">Welcome!</h1>
          <p className="text-gray-400 text-sm">Sign in to admin panel</p>
        </div>

        {/* Login Form */}
        <div className="border rounded-2xl p-6" style={{ backgroundColor: '#27272a', borderColor: '#3f3f46' }}>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Demo Credentials */}
            <div className="p-3 rounded-lg" style={{ backgroundColor: 'rgba(14, 165, 233, 0.1)', border: '1px solid rgba(14, 165, 233, 0.3)' }}>
              <p className="text-xs text-sky-400">Demo: Use any email/password to login</p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-start gap-3 p-3 rounded-lg" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-400">Login Failed</p>
                  <p className="text-xs text-red-300 mt-0.5">{error}</p>
                </div>
              </div>
            )}

            {/* Email */}
            <div>
              <label className="block text-sm text-gray-400 mb-2">Email</label>
              <div className="relative">
                <Mail className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="email"
                  placeholder="admin@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-xl py-3 px-4 pl-12 text-white placeholder-gray-500 focus:outline-none transition-colors"
                  style={{ backgroundColor: '#18181b', border: '1px solid #3f3f46' }}
                  onFocus={(e) => e.target.style.borderColor = '#0EA5E9'}
                  onBlur={(e) => e.target.style.borderColor = '#3f3f46'}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm text-gray-400 mb-2">Password</label>
              <div className="relative">
                <Lock className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full rounded-xl py-3 px-4 pl-12 pr-12 text-white placeholder-gray-500 focus:outline-none transition-colors"
                  style={{ backgroundColor: '#18181b', border: '1px solid #3f3f46' }}
                  onFocus={(e) => e.target.style.borderColor = '#0EA5E9'}
                  onBlur={(e) => e.target.style.borderColor = '#3f3f46'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ backgroundColor: '#0EA5E9' }}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-5 h-5" />
                  Sign In
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <p className="text-center text-gray-500 text-sm mt-6">
          &copy; {new Date().getFullYear()} {settings.site_name}. All rights reserved.
        </p>
      </div>
    </div>
  );
}
