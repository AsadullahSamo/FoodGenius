import React, { useState, FormEvent, ChangeEvent, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';

const ResetPassword: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [formErrors, setFormErrors] = useState<{ [k: string]: string }>({});
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      navigate('/forgot-password');
    }
  }, [token, navigate]);

  const validateForm = (): boolean => {
    const errors: { [k: string]: string } = {};
    if (!newPassword || newPassword.length < 8) errors.newPassword = 'Password must be at least 8 characters';
    if (newPassword !== confirmPassword) errors.confirmPassword = 'Passwords do not match';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword })
      });
      let data = null;
      try { data = await res.json(); } catch (_) { data = null; }
      if (res.ok) {
        navigate('/login');
      } else {
        setFormErrors({ general: data?.message || 'Failed to reset password' });
      }
    } catch (err) {
      console.error(err);
      setFormErrors({ general: 'Network error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center max-w-md w-full p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Reset Password</h1>
        <p className="text-gray-600 mb-6">Choose a new password for your account.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            name="newPassword"
            value={newPassword}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setNewPassword(e.target.value)}
            placeholder="New password"
            className="w-full px-4 py-3 border border-gray-200 rounded-lg"
            required
          />
          {formErrors.newPassword && (
            <p className="mt-2 text-sm text-red-600" role="alert">{formErrors.newPassword}</p>
          )}

          <input
            type="password"
            name="confirmPassword"
            value={confirmPassword}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setConfirmPassword(e.target.value)}
            placeholder="Confirm password"
            className="w-full px-4 py-3 border border-gray-200 rounded-lg"
            required
          />
          {formErrors.confirmPassword && (
            <p className="mt-2 text-sm text-red-600" role="alert">{formErrors.confirmPassword}</p>
          )}

          {formErrors.general && (
            <p className="mt-2 text-sm text-red-600" role="alert">{formErrors.general}</p>
          )}

          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-green-600 text-white rounded-lg disabled:opacity-50"
            >
              {loading ? 'Resetting...' : 'Reset password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;
