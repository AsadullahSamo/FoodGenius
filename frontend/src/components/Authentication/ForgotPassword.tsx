import React, { useState, ChangeEvent, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../hooks/useToast';

const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const { show } = useToast();
  const [formErrors, setFormErrors] = useState<{ [k: string]: string }>({});
  const navigate = useNavigate();

  const validateEmail = (value: string) => /[^\s@]+@[^\s@]+\.[^\s@]+/.test(value);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validateEmail(email)) {
      setFormErrors({ email: 'Please enter a valid email address' });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      let data = null;
      try { data = await res.json(); } catch (_) { data = null; }
      if (res.ok) {
        show('If an account exists, a reset link was sent', 'success');
        navigate('/login');
      } else {
        if (res.status === 404) {
          setFormErrors({ email: data?.message || 'No account found with that email address' });
        } else {
          show(data?.message || 'Failed to request reset', 'error');
        }
      }
    } catch (err) {
      console.error(err);
  show('Network error', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center max-w-md w-full p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Forgot Password</h1>
        <p className="text-gray-600 mb-6">Enter your email and we'll send a link to reset your password.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            name="email"
            value={email}
            onChange={handleChange}
            placeholder="you@example.com"
            className="w-full px-4 py-3 border border-gray-200 rounded-lg"
            required
          />
          {formErrors.email && (
            <p className="mt-2 text-sm text-red-600" role="alert">{formErrors.email}</p>
          )}
          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-green-600 text-white rounded-lg disabled:opacity-50"
            >
              {loading ? 'Sending...' : 'Send reset link'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ForgotPassword;
