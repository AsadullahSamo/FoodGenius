import { useMemo, useRef, useState, useEffect } from 'react';
import { Settings, LogOut, Trash2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../stores/authStore';
import api from '../../services/api';
import { useToast } from '../../hooks/useToast';

function stringToHslColor(str: string, s = 65, l = 55) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
    hash = hash & hash;
  }
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, ${s}%, ${l}%)`;
}

export default function UserMenu() {
  const navigate = useNavigate();
  const { user, logout, initializeAuth } = useAuthStore();
  const { show } = useToast();
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  useEffect(() => {
    setName(user?.name ?? '');
  }, [user?.name]);

  const initial = useMemo(() => (user?.name?.[0] || user?.email?.[0] || '?').toUpperCase(), [user]);
  const color = useMemo(() => stringToHslColor(user?.id || user?.email || 'user'), [user?.id, user?.email]);

  async function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  function handleAuthError(err: any) {
    const status = err?.response?.status;
    const backendMsg = (err?.response?.data?.message || '').toString();
    if (status === 401 || /missing authorization token|invalid or expired token/i.test(backendMsg)) {
      show('Your session has expired. Please log in again.', 'error');
      logout();
      navigate('/login', { replace: true });
      return true;
    }
    return false;
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    try {
      setSaving(true);
      if (name && name !== user?.name) {
        await api.patch('/auth/profile', { name });
        await initializeAuth();
        show('Name updated', 'success');
      }
      if (currentPassword && newPassword) {
        try {
          await api.post('/auth/change-password', { currentPassword, newPassword });
          setCurrentPassword('');
          setNewPassword('');
          show('Password updated', 'success');
        } catch (err: any) {
          if (handleAuthError(err)) return; // already handled
          const backendMsg = (err?.response?.data?.message || '').toString();
          if (/current password is incorrect/i.test(backendMsg)) {
            show('Current password is incorrect.', 'error');
          } else if (/at least 8 characters/i.test(backendMsg)) {
            show('New password must be at least 8 characters.', 'error');
          } else {
            show('Failed to update password. Please try again.', 'error');
          }
          return; // stop closing settings if password change failed
        }
      }
      setSettingsOpen(false);
    } catch (err: any) {
      if (handleAuthError(err)) return;
      const msg = err?.response?.data?.message || 'Update failed. Please try again.';
      show(msg, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    try {
      setDeleting(true);
      await api.delete('/auth/profile');
      show('Account deleted', 'success');
      logout();
      navigate('/login', { replace: true });
    } catch (err: any) {
      if (handleAuthError(err)) return;
      const msg = err?.response?.data?.message || 'Deletion failed.';
      show(msg, 'error');
    } finally {
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  if (!user) return null;

  return (
    <div className="relative" ref={menuRef}>
      <button
        aria-label="User account"
        className="relative w-10 h-10 rounded-full flex items-center justify-center text-white shadow ring-2 ring-white/40 hover:ring-white/70 transition"
        style={{ backgroundColor: color }}
        onClick={() => setOpen(o => !o)}
      >
        <span className="font-semibold select-none">{initial}</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-lg ring-1 ring-black/5 z-40">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-xs text-gray-500">Signed in as</p>
            <p className="mt-1 font-medium text-gray-900 truncate" title={user.name || user.email}>{user.name || user.email}</p>
          </div>
          <div className="py-1">
            <button
              className="w-full flex items-center gap-3 px-4 py-2 text-left text-gray-700 hover:bg-gray-50"
              onClick={() => { setSettingsOpen(true); setOpen(false); }}
            >
              <Settings className="w-4 h-4 text-gray-500" />
              <span>Settings</span>
            </button>
            <button
              className="w-full flex items-center gap-3 px-4 py-2 text-left text-red-700 hover:bg-red-50 hover:text-red-800"
              onClick={() => setConfirmOpen(true)}
              disabled={deleting}
            >
              <Trash2 className="w-4 h-4" />
              <span>{deleting ? 'Deleting…' : 'Delete account'}</span>
            </button>
            <button
              className="w-full flex items-center gap-3 px-4 py-2 text-left text-gray-700 hover:bg-gray-50"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4 text-gray-500" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-gray-500/70 backdrop-blur-sm" onClick={() => setConfirmOpen(false)} />
          <div className="relative z-10 w-full max-w-md bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl p-6 border border-red-100/60">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xl font-semibold text-red-700">Delete account</h3>
              <button onClick={() => setConfirmOpen(false)} className="p-1 rounded hover:bg-gray-100">
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <p className="text-sm text-gray-700 mb-5">This action is permanent and will remove your account. Are you sure you want to continue?</p>
            <div className="flex justify-end gap-2">
              <button type="button" className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 bg-white hover:bg-gray-50" onClick={() => setConfirmOpen(false)}>Cancel</button>
              <button type="button" onClick={handleDelete} disabled={deleting} className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-60">{deleting ? 'Deleting…' : 'Delete account'}</button>
            </div>
          </div>
        </div>
      )}

      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-gray-500/70 backdrop-blur-sm" onClick={() => setSettingsOpen(false)} />
          <div className="relative z-10 w-full max-w-md bg-white to-orange-100 backdrop-blur-sm rounded-2xl shadow-2xl shadow-green-900/50 p-6 border border-green-100/50">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-2xl font-bold text-green-900">Account Settings</h3>
              <button onClick={() => setSettingsOpen(false)} className="p-1 rounded hover:bg-gray-100">
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <form onSubmit={handleSaveSettings} className="space-y-4" noValidate>
              <div>
                <label className="block text-sm font-medium text-gray-700">Name</label>
                <input
                  type="text"
                  className="mt-1 block w-full px-4 py-2 rounded-lg border-2 border-green-200 bg-green-50/30 hover:border-green-300 focus:border-green-500 focus:ring-green-500/20 focus:outline-none focus:ring-4 transition"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                />
              </div>
              <div className="pt-2">
                <p className="text-sm font-medium text-gray-700">Change Password</p>
                <div className="mt-2 grid grid-cols-1 gap-3">
                  <input
                    type="password"
                    placeholder="Current password"
                    className="block w-full px-4 py-2 rounded-lg border-2 border-green-200 bg-green-50/30 hover:border-green-300 focus:border-green-500 focus:ring-green-500/20 focus:outline-none focus:ring-4 transition"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  <input
                    type="password"
                    placeholder="New password"
                    className="block w-full px-4 py-2 rounded-lg border-2 border-green-200 bg-green-50/30 hover:border-green-300 focus:border-green-500 focus:ring-green-500/20 focus:outline-none focus:ring-4 transition"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 bg-white hover:bg-gray-50" onClick={() => setSettingsOpen(false)}>Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-60">{saving ? 'Saving…' : 'Save changes'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
