import React from 'react';
import { Compass } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface QuickActionsProps {
  className?: string;
}

const QuickActions: React.FC<QuickActionsProps> = ({ className = '' }) => {
  const navigate = useNavigate();
  return (
    <div className={`grid grid-cols-1 gap-3 ${className}`}>
      <button
        onClick={() => navigate('/community-recipes')}
        className="group flex items-center justify-between rounded-xl border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-4 text-left transition hover:shadow-md"
      >
        <div className="flex items-center space-x-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-blue-600 ring-1 ring-blue-200">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-blue-800">Explore Community Recipes</p>
            <p className="text-xs text-blue-700/80">Discover budget-friendly meal ideas</p>
          </div>
        </div>
        <Compass className="h-4 w-4 text-blue-700 opacity-70 group-hover:opacity-100" />
      </button>
    </div>
  );
};

export default QuickActions;
