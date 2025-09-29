import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Leaf,
  Utensils,
  ChartPie,
  Star,
  Recycle,
  Shield,
  TrendingUp,
} from 'lucide-react';
import useAuthStore from '../../stores/authStore';

const features = [
  {
    icon: Utensils,
    title: 'Smart Meal Plans',
    text: 'Personalized, budget-friendly plans tailored to your taste and health goals.',
    color: 'text-emerald-900',
    bgColor: 'bg-emerald-50',
  },
  {
    icon: Recycle,
    title: 'Sustainable Choices',
    text: 'Track CO₂ impact and choose greener ingredient swaps effortlessly.',
    color: 'text-teal-600',
    bgColor: 'bg-teal-50',
  },
  {
    icon: ChartPie,
    title: 'Nutrition Insights',
    text: 'Macro breakdowns and daily targets that adapt to your progress.',
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
  },
];

const tips = [
  { icon: TrendingUp, title: 'Save More', text: 'Optimize grocery lists and reduce waste.' },
  { icon: Shield, title: 'Stay On Track', text: 'Set goals with reminders to stay consistent.' },
  { icon: Star, title: 'Community', text: 'Share wins and inspire others.' },
];

const Onboarding: React.FC = () => {
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);

  const StepContent = useMemo(() => {
    const FeatureIcon = features[step].icon;
    return (
      <div className="max-w-2xl mx-auto px-4 text-center ">
        <div className="relative mb-8 ">
          <div className={`inline-flex h-14 w-14 items-center justify-center rounded-xl ${features[step].bgColor} ${features[step].color} shadow-md transition-transform duration-300 hover:scale-110 shadow-green-900/50 border border-green-100/50`}>
            <FeatureIcon className="h-7 w-7" />
          </div>
        </div>
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">{features[step].title}</h2>
        <p className="text-gray-600 text-base md:text-md mb-8">{features[step].text}</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 ">
          {tips.map((t, i) => {
            const Icon = t.icon;
            return (
              <div
                key={i}
                className="bg-white rounded-lg p-4 shadow hover:shadow-md transition-shadow duration-300 shadow-green-900/50 border border-green-100/50"
              >
                <div className="flex items-start space-x-3">
                  <div className={`h-8 w-8 rounded-md ${features[step].bgColor} ${features[step].color} flex items-center justify-center`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{t.title}</p>
                    <p className="text-sm text-gray-600">{t.text}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }, [step]);

  const next = () => setStep((s) => Math.min(s + 1, features.length - 1));
  const prev = () => setStep((s) => Math.max(s - 1, 0));

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-100 via-emerald-50 to-orange-100 relative pb-8">
      {/* Header */}
      <div className="flex justify-between items-center max-w-6xl mx-auto py-6 px-4 -mt-8">
        <img src="/src/assets/AffordableMeals.svg" alt="AffordableMeals" className="h-32 w-32" />
        <button
          className="text-gray-600 hover:text-gray-800 text-sm font-medium transition-colors"
          onClick={() => {
            localStorage.setItem('seenOnboarding', '1');
            navigate(isAuthenticated ? '/dashboard' : '/login');
          }}
        >
          Skip
        </button>
      </div>

      {/* Hero */}
      <div className="text-center max-w-3xl mx-auto px-4 mb-12 -mt-6">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 tracking-tight">
          Your Journey to Better Eating
        </h1>
        <p className="mt-3 text-gray-600 text-base md:text-lg max-w-xl mx-auto">
          Smarter meal planning, sustainable choices, and personalized nutrition insights.
        </p>
      </div>

      {/* Slides */}
      <div className="mb-12">{StepContent}</div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-6 max-w-xl mx-auto px-4 relative z-10">
        <div className="flex space-x-2">
          {features.map((_, i) => (
            <button
              key={i}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-2 w-2 rounded-full transition-all duration-300 ${i === step ? 'w-6 bg-emerald-600' : 'bg-gray-300 hover:bg-gray-400'}`}
              onClick={() => setStep(i)}
            />
          ))}
        </div>
        <div className="flex gap-3">
          <button
            onClick={prev}
            disabled={step === 0}
            className="px-4 py-2 bg-white border border-gray-300 text-gray-600 hover:text-gray-800 hover:bg-gray-50 text-sm font-medium disabled:opacity-50 disabled:bg-gray-100 rounded-lg shadow-sm transition-colors"
          >
            Back
          </button>
          <button
            onClick={step < features.length - 1 ? next : () => {
              localStorage.setItem('seenOnboarding', '1');
              navigate(isAuthenticated ? '/dashboard' : '/signup');
            }}
            className="inline-flex items-center px-5 py-2 rounded-lg bg-emerald-600 text-white font-medium shadow-md hover:bg-emerald-700 transition-colors"
          >
            {step < features.length - 1 ? 'Next' : 'Get Started'}
            <ArrowRight className="h-4 w-4 ml-2" />
          </button>
        </div>
      </div>

      {/* Decorative Elements */}
      <Leaf className="h-8 w-8 text-emerald-400/30 absolute top-20 left-10 animate-pulse pointer-events-none" />
      <svg
        className="absolute bottom-0 left-0 w-full h-16 text-gray-100 pointer-events-none -z-10"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        aria-hidden
      >
        <path
          fill="currentColor"
          d="M0,60L60,55C120,50,240,40,360,50C480,60,600,80,720,90C840,100,960,90,1080,85C1200,80,1320,80,1380,80L1440,80L1440,120L0,120Z"
        />
      </svg>
    </div>
  );
};

export default Onboarding;