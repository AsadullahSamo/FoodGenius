import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, X } from 'lucide-react';
import api from '../../services/api';
import useAuthStore from '../../stores/authStore';

const CompleteProfile: React.FC = () => {
  const navigate = useNavigate();
  const { initializeAuth, user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.profile_completed) {
      navigate('/dashboard', {replace: true});
    }
  }, [user, navigate]);

  const [form, setForm] = useState({
    weight: '',
    height: '',
    age: '',
    gender: '',
    originRegion: '',
    areaRegion: '',
    dailyCalorieTarget: '',
    dietaryPreferences: '',
    healthConditions: '',
    sustainabilityGoal: '',
    currency: 'USD',
  });

  const [countries, setCountries] = useState<{ name: string; code: string; currencies: { code: string; name: string }[] }[]>([]);
  const [currencies, setCurrencies] = useState<{ code: string; name: string }[]>([]);
  const [countrySearch, setCountrySearch] = useState('');
  const [currencySearch, setCurrencySearch] = useState('');
  const [locales, setLocales] = useState<string[]>([]);
  const [localeSearch, setLocaleSearch] = useState('');
  const [localeLoading, setLocaleLoading] = useState(false);
  const [showCountryMenu, setShowCountryMenu] = useState(false);
  const [showCurrencyMenu, setShowCurrencyMenu] = useState(false);
  const [showLocaleMenu, setShowLocaleMenu] = useState(false);
  const countryRef = useRef<HTMLDivElement | null>(null);
  const currencyRef = useRef<HTMLDivElement | null>(null);
  const localeRef = useRef<HTMLDivElement | null>(null);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter(c => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q));
  }, [countries, countrySearch]);

  const filteredCurrencies = useMemo(() => {
    const q = currencySearch.trim().toLowerCase();
    if (!q) return currencies;
    return currencies.filter(c => c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q));
  }, [currencies, currencySearch]);

  const filteredLocales = useMemo(() => {
    const q = localeSearch.trim().toLowerCase();
    if (!q) return locales;
    return locales.filter(name => name.toLowerCase().includes(q));
  }, [locales, localeSearch]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setError(null);
  };

  const toJsonArray = (s: string) => {
    return s.split(',').map((x) => x.trim()).filter(Boolean);
  };

  useEffect(() => {
    const loadCountries = async () => {
      try {
        const res = await fetch('https://restcountries.com/v3.1/all?fields=name,currencies,cca2');
        const data = await res.json();
        const mapped = data.map((c: any) => ({
          name: c?.name?.common as string,
          code: c?.cca2 as string,
          currencies: Object.entries(c?.currencies || {}).map(([code, cur]: any) => ({ code, name: cur?.name }))
        })) as { name: string; code: string; currencies: { code: string; name: string }[] }[];
        mapped.sort((a, b) => a.name.localeCompare(b.name));
        setCountries(mapped);
        const uniqueCurrencies = new Map<string, string>();
        mapped.forEach(c => c.currencies.forEach(cur => { if (!uniqueCurrencies.has(cur.code)) uniqueCurrencies.set(cur.code, cur.name); }));
        const allCurrencies = Array.from(uniqueCurrencies.entries()).map(([code, name]) => ({ code, name })).sort((a, b) => a.code.localeCompare(b.code));
        setCurrencies(allCurrencies);
      } catch (err) {
        console.error('Failed to load countries/currencies', err);
      }
    };
    loadCountries();
  }, []);

  // Load locales (cities) when country changes
  useEffect(() => {
    const country = form.originRegion?.trim();
    setLocales([]);
    setLocaleSearch('');
    setLocaleLoading(false);
    setShowLocaleMenu(false);
    if (!country) { return; }

    const exactMatch = countries.find(c => c.name.toLowerCase() === country.toLowerCase());
    if (!exactMatch) { return; }

    const controller = new AbortController();
    const schedule = (cb: () => void) => {
      if (typeof (window as any).requestIdleCallback === 'function') {
        (window as any).requestIdleCallback(cb);
      } else {
        setTimeout(cb, 0);
      }
    };

    const loadLocales = async () => {
      try {
        setLocaleLoading(true);
        const res = await fetch('https://countriesnow.space/api/v0.1/countries/cities', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ country: exactMatch.name }),
          signal: controller.signal
        });
        const data = await res.json();
        const citiesRaw: string[] = Array.isArray(data?.data) ? data.data : [];
        const initial = citiesRaw.slice(0, 100);
        setLocales(initial);
        let idx = 100;
        const appendChunk = () => {
          if (idx >= citiesRaw.length) {
            setLocaleLoading(false);
            return;
          }
          const next = citiesRaw.slice(idx, idx + 500);
          idx += 500;
          setLocales(prev => prev.concat(next));
          if (idx < citiesRaw.length) schedule(appendChunk);
          else setLocaleLoading(false);
        };
        if (citiesRaw.length > 100) schedule(appendChunk);
        else setLocaleLoading(false);
      } catch (err) {
        console.error('Failed to load locales for country', country, err);
        setLocales([]);
        setLocaleLoading(false);
      }
    };
    loadLocales();
    return () => controller.abort();
  }, [form.originRegion, countries]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const payload: any = {};
    if (form.weight) payload.weight = parseFloat(form.weight);
    if (form.height) payload.height = parseFloat(form.height);
    if (form.age) payload.age = parseInt(form.age, 10);
    if (form.gender) payload.gender = form.gender;
    if (form.originRegion) payload.originRegion = form.originRegion;
    if (form.areaRegion) payload.areaRegion = form.areaRegion;
    if (form.dailyCalorieTarget) payload.dailyCalorieTarget = parseInt(form.dailyCalorieTarget, 10);
    if (form.dietaryPreferences) payload.dietaryPreferences = toJsonArray(form.dietaryPreferences);
    if (form.healthConditions) payload.healthConditions = toJsonArray(form.healthConditions);
    if (form.sustainabilityGoal) payload.sustainabilityGoal = parseInt(form.sustainabilityGoal, 10);
    if (form.currency) payload.currency = form.currency;

    try {
      await api.patch('/auth/profile', payload);
      await initializeAuth();
      navigate('/dashboard');
    } catch (err: any) {
      if (err?.code === 'ECONNREFUSED' || err?.message?.toLowerCase()?.includes('networkerror') || err?.message?.toLowerCase()?.includes('net::err_connection_refused')) {
        setError('Cannot connect to the server. Please check if the backend is running.');
      } else if (err?.response) {
        const status = err.response.status;
        const message = (err.response.data?.message || err.response.data || 'Failed to save profile.');
        setError(`Error ${status}: ${message}`);
      } else {
        setError(err?.message || 'An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-100 via-emerald-50 to-orange-100 flex items-center justify-center py-8 px-4">
      <div className="max-w-2xl w-full rounded-xl shadow-lg p-6 md:p-8 bg-white/80 backdrop-blur-sm rounded-2xl shadow-2xl shadow-green-900/50 p-8 border border-green-100/50">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Complete Your Profile</h2>
            <p className="text-sm text-gray-500 mt-1">Personalize your meal plans and nutrition goals.</p>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="text-gray-500 hover:text-gray-700 hover:underline text-sm font-medium transition-colors"
          >
            Skip
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8" autoComplete="off">
          {/* Body Metrics */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Weight (kg)</label>
              <input
                name="weight"
                type="number"
                value={form.weight}
                onChange={handleChange}
                placeholder="72.5"
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
              />
              <p className="text-xs text-gray-400 mt-1">Helps estimate calorie needs.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Height (cm)</label>
              <input
                name="height"
                type="number"
                value={form.height}
                onChange={handleChange}
                placeholder="170"
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Age</label>
              <input
                name="age"
                type="number"
                value={form.age}
                onChange={handleChange}
                placeholder="29"
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
              />
            </div>
          </section>

          {/* Personal Details */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Gender</label>
              <select
                name="gender"
                value={form.gender}
                onChange={handleChange}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
              >
                {/* <option value="">Prefer not to say</option> */}
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Daily Calorie Target</label>
              <input
                name="dailyCalorieTarget"
                type="number"
                value={form.dailyCalorieTarget}
                onChange={handleChange}
                placeholder="2000"
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
              />
              <p className="text-xs text-gray-400 mt-1">Your daily calorie goal.</p>
            </div>
          </section>

          {/* Region & Currency */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Country</label>
              <div className="relative" ref={countryRef}>
                <input
                  name="originRegion"
                  value={form.originRegion}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  autoCapitalize="off"
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((f) => ({ ...f, originRegion: val }));
                    setCountrySearch(val);
                    setShowCountryMenu(true);
                  }}
                  onFocus={() => setShowCountryMenu(true)}
                  onBlur={() => setTimeout(() => setShowCountryMenu(false), 150)}
                  placeholder="Select your country"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
                />
                {showCountryMenu && (
                  <div className="absolute z-20 mt-1 w-full max-h-56 overflow-auto rounded-md border border-gray-200 bg-white shadow-lg">
                    {filteredCountries.length === 0 && (
                      <div className="px-3 py-2 text-sm text-gray-500">No matches</div>
                    )}
                    {filteredCountries.map((c) => (
                      <button
                        type="button"
                        key={c.code}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-emerald-50"
                        onMouseDown={() => {
                          setForm((f) => ({ ...f, originRegion: c.name }));
                          setCountrySearch(c.name);
                          setShowCountryMenu(false);
                          if (c.currencies.length > 0) {
                            setForm((f) => ({ ...f, currency: c.currencies[0].code }));
                            setCurrencySearch(c.currencies[0].code);
                          }
                        }}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <p className="text-xs text-gray-400 mt-1">Start typing to search.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Area / Locale</label>
              <div className="relative" ref={localeRef}>
                <input
                  name="areaRegion"
                  value={form.areaRegion}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  autoCapitalize="off"
                  onChange={(e) => {
                    setForm((f) => ({ ...f, areaRegion: e.target.value }));
                    setLocaleSearch(e.target.value);
                    setShowLocaleMenu(true);
                  }}
                  onFocus={() => { if (!localeLoading) setShowLocaleMenu(true); }}
                  onBlur={() => setTimeout(() => setShowLocaleMenu(false), 150)}
                  placeholder="Type to search city/locale"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors pr-10"
                />
                {localeLoading && (
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs">Loading…</div>
                )}
                {showLocaleMenu && (
                  <div className={`absolute z-20 mt-1 w-full max-h-56 overflow-auto rounded-md border border-gray-200 bg-white shadow-lg ${localeLoading ? 'pointer-events-none opacity-70' : ''}`}>
                    {localeLoading && (
                      <div className="px-3 py-2 text-sm text-gray-500">Loading locales…</div>
                    )}
                    {!localeLoading && filteredLocales.length === 0 && (
                      <div className="px-3 py-2 text-sm text-gray-500">No matches</div>
                    )}
                    {!localeLoading && filteredLocales.map((loc) => (
                      <button
                        type="button"
                        key={loc}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-emerald-50"
                        onMouseDown={() => {
                          setForm((f) => ({ ...f, areaRegion: loc }));
                          setLocaleSearch(loc);
                          setShowLocaleMenu(false);
                        }}
                      >
                        {loc}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <p className="text-xs text-gray-400 mt-1">Based on selected country.</p>
            </div>
          </section>

          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Preferred Currency</label>
              <div className="relative" ref={currencyRef}>
                <input
                  name="currency"
                  value={form.currency}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  autoCapitalize="off"
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setForm((f) => ({ ...f, currency: val }));
                    setCurrencySearch(val);
                    setShowCurrencyMenu(true);
                  }}
                  onFocus={() => setShowCurrencyMenu(true)}
                  onBlur={() => setTimeout(() => setShowCurrencyMenu(false), 150)}
                  placeholder="Type to search e.g., USD"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
                />
                {showCurrencyMenu && (
                  <div className="absolute z-20 mt-1 w-full max-h-56 overflow-auto rounded-md border border-gray-200 bg-white shadow-lg">
                    {filteredCurrencies.length === 0 && (
                      <div className="px-3 py-2 text-sm text-gray-500">No matches</div>
                    )}
                    {filteredCurrencies.map((cur) => (
                      <button
                        type="button"
                        key={cur.code}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-emerald-50"
                        onMouseDown={() => {
                          setForm((f) => ({ ...f, currency: cur.code }));
                          setCurrencySearch(cur.code);
                          setShowCurrencyMenu(false);
                        }}
                      >
                        {cur.code} — {cur.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Preferences */}
          <section className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Dietary Preferences</label>
              <textarea
                name="dietaryPreferences"
                value={form.dietaryPreferences}
                onChange={handleChange}
                placeholder="e.g., vegetarian, lactose-free"
                rows={3}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
              />
              <p className="text-xs text-gray-400 mt-1">Comma-separated list for tailored recipes.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Health Conditions</label>
              <textarea
                name="healthConditions"
                value={form.healthConditions}
                onChange={handleChange}
                placeholder="e.g., hypertension, diabetes"
                rows={3}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Sustainability Goal (1-100)</label>
              <input
                name="sustainabilityGoal"
                type="number"
                min="1"
                max="100"
                value={form.sustainabilityGoal}
                onChange={handleChange}
                placeholder="80"
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
              />
              <p className="text-xs text-gray-400 mt-1">Your target sustainability score.</p>
            </div>
          </section>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200 text-sm font-medium transition-colors"
            >
              <X className="h-4 w-4 mr-2" /> Skip
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 transition-colors"
            >
              <Save className="h-4 w-4 mr-2" /> {loading ? 'Saving...' : 'Save & Continue'}
            </button>
          </div>

          {error && (
            <div className="mt-4 text-sm text-red-500 bg-red-50 p-3 rounded-md">{error}</div>
          )}
        </form>
      </div>
    </div>
  );
};

export default CompleteProfile;