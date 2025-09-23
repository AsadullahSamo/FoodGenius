import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import QuickPlanningModal from '../QuickPlanningModal';
import useDashboardStore from '../../../stores/dashboardStore';
import useAuthStore from '../../../stores/authStore';
import { culturalRecipeFilterService } from '../../../services/culturalRecipeFilterService';
import { recipeApi } from '../../../services/dashboardApiService';

// Mock the stores
vi.mock('../../../stores/dashboardStore');
vi.mock('../../../stores/authStore');
vi.mock('../../../services/culturalRecipeFilterService');
vi.mock('../../../services/dashboardApiService');
vi.mock('../../../services/aiService');

const mockDashboardStore = {
  createQuickMealPlan: vi.fn(),
  loadingQuickPlan: false,
  todaysMealPlan: null
};

const mockAuthStore = {
  user: {
    id: 'test-user',
    name: 'Test User',
    email: 'test@example.com',
    origin_region: 'Asian',
    area_region: 'Sindh',
    dietary_preferences: ['vegetarian'],
    health_conditions: [],
    createdAt: '2024-01-01'
  }
};

const mockRecipes = [
  {
    id: 'recipe-1',
    title: 'Traditional Rice Bowl',
    ingredients: [{ name: 'Rice', quantity: 1, unit: 'cup' }],
    nutritionInfo: { calories: 300, protein: 8, carbohydrates: 60, fat: 2 },
    sustainabilityScore: 85,
    carbonFootprint: 1.2,
    estimated_cost: 15,
    origin_region: 'Asian',
    area_region: 'Sindh',
    createdAt: '2024-01-01'
  },
  {
    id: 'recipe-2',
    title: 'Lentil Curry',
    ingredients: [{ name: 'Lentils', quantity: 1, unit: 'cup' }],
    nutritionInfo: { calories: 250, protein: 15, carbohydrates: 40, fat: 3 },
    sustainabilityScore: 90,
    carbonFootprint: 0.8,
    estimated_cost: 12,
    origin_region: 'Asian',
    area_region: 'Sindh',
    createdAt: '2024-01-01'
  }
];

describe('QuickPlanningModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    (useDashboardStore as any).mockReturnValue(mockDashboardStore);
    (useAuthStore as any).mockReturnValue(mockAuthStore);
    
    (culturalRecipeFilterService.filterRecipes as any).mockResolvedValue({
      recipes: mockRecipes,
      totalCount: 2,
      culturalMatch: true,
      budgetCompliant: true,
      fallbackUsed: false
    });
    
    (recipeApi.getRecipes as any).mockResolvedValue(mockRecipes);
  });

  it('renders budget input slider', async () => {
    render(<QuickPlanningModal isOpen={true} onClose={vi.fn()} />);
    
    expect(screen.getByText('Daily Budget')).toBeInTheDocument();
    expect(screen.getByRole('slider')).toBeInTheDocument();
    expect(screen.getByText('$50.00')).toBeInTheDocument();
  });

  it('updates budget when slider is moved', async () => {
    const user = userEvent.setup();
    render(<QuickPlanningModal isOpen={true} onClose={vi.fn()} />);
    
    const slider = screen.getByRole('slider');
    await user.click(slider);
    
    fireEvent.change(slider, { target: { value: '75' } });
    
    await waitFor(() => {
      expect(screen.getByText('$75.00')).toBeInTheDocument();
    });
  });

  it('shows cultural region information when user has origin_region', async () => {
    render(<QuickPlanningModal isOpen={true} onClose={vi.fn()} />);
    
    await waitFor(() => {
      expect(screen.getByText('Showing recipes for Sindh cuisine')).toBeInTheDocument();
    });
  });

  it('displays recipe cost information', async () => {
    const user = userEvent.setup();
    render(<QuickPlanningModal isOpen={true} onClose={vi.fn()} />);
    
    // Switch to existing recipes tab
    const existingTab = screen.getByText('Existing Recipes');
    await user.click(existingTab);
    
    await waitFor(() => {
      expect(screen.getAllByText('$15.00').length).toBeGreaterThan(0);
      expect(screen.getAllByText('$12.00').length).toBeGreaterThan(0);
    });
  });

  it('calculates total estimated cost when meals are selected', async () => {
    const user = userEvent.setup();
    render(<QuickPlanningModal isOpen={true} onClose={vi.fn()} />);
    
    // Switch to existing recipes tab
    const existingTab = screen.getByText('Existing Recipes');
    await user.click(existingTab);
    
    await waitFor(() => {
      expect(screen.getAllByText('Traditional Rice Bowl')).toHaveLength(3);
    });
    
    const recipeCards = screen.getAllByText('Traditional Rice Bowl');
    const recipeCard = recipeCards[0].closest('div');
    if (recipeCard) {
      await user.click(recipeCard);
    }
    
    await waitFor(() => {
      expect(screen.getByText(/Est\. \$15\.00/)).toBeInTheDocument();
    });
  });

  it('shows budget warning when estimated cost exceeds budget', async () => {
    const user = userEvent.setup();
    render(<QuickPlanningModal isOpen={true} onClose={vi.fn()} />);
    
    // Set budget to a low value
    const slider = screen.getByRole('slider');
    fireEvent.change(slider, { target: { value: '10' } });
    
    await waitFor(() => {
      expect(screen.getByText('$10.00')).toBeInTheDocument();
    });
    
    // Switch to existing recipes tab
    const existingTab = screen.getByText('Existing Recipes');
    await user.click(existingTab);
    
    // Wait for recipes to load and select one
    await waitFor(() => {
      const recipeCards = screen.queryAllByText('Traditional Rice Bowl');
      expect(recipeCards.length).toBeGreaterThan(0);
    });
    
    const recipeCards = screen.getAllByText('Traditional Rice Bowl');
    const recipeCard = recipeCards[0].closest('div');
    if (recipeCard) {
      await user.click(recipeCard);
    }
    
    // Check for budget warning
    await waitFor(() => {
      expect(screen.getByText(/Over budget/)).toBeInTheDocument();
    });
  });

  it('filters recipes based on cultural preferences', async () => {
    render(<QuickPlanningModal isOpen={true} onClose={vi.fn()} />);
    
    await waitFor(() => {
      expect(culturalRecipeFilterService.filterRecipes).toHaveBeenCalledWith(
        expect.objectContaining({
          origin_region: 'Asian',
          area_region: 'Sindh',
          budget_max: 50,
          dietary_restrictions: ['vegetarian'],
          health_conditions: []
        }),
        expect.objectContaining({ limit: 50 })
      );
    });
  });

  it('calls createQuickMealPlan with budget information when saving', async () => {
    const user = userEvent.setup();
    const mockOnClose = vi.fn();
    
    render(<QuickPlanningModal isOpen={true} onClose={mockOnClose} />);
    
    // Set budget
    const slider = screen.getByRole('slider');
    fireEvent.change(slider, { target: { value: '75' } });
    
    // Switch to existing recipes tab
    const existingTab = screen.getByText('Existing Recipes');
    await user.click(existingTab);
    
    await waitFor(() => {
      expect(screen.getAllByText('Traditional Rice Bowl')).toHaveLength(3);
    });
    
    // Select a recipe
    const recipeCards = screen.getAllByText('Traditional Rice Bowl');
    const recipeCard = recipeCards[0].closest('div');
    if (recipeCard) {
      await user.click(recipeCard);
    }
    
    // Save meal plan
    const saveButton = screen.getByText('Save Meal Plan');
    await user.click(saveButton);
    
    expect(mockDashboardStore.createQuickMealPlan).toHaveBeenCalledWith(
      expect.objectContaining({
        breakfast: 'recipe-1'
      }),
      expect.objectContaining({
        budget: 75,
        estimatedCost: 15,
        culturalRegion: 'Sindh'
      })
    );
  });

  it('handles missing user profile gracefully', async () => {
    (useAuthStore as any).mockReturnValue({ user: null });
    
    render(<QuickPlanningModal isOpen={true} onClose={vi.fn()} />);
    
    expect(screen.getByText('Daily Budget')).toBeInTheDocument();
    expect(screen.queryByText('Showing recipes for')).not.toBeInTheDocument();
  });

  it('updates suggestions when budget changes', async () => {
    render(<QuickPlanningModal isOpen={true} onClose={vi.fn()} />);
    
    const slider = screen.getByRole('slider');
    fireEvent.change(slider, { target: { value: '100' } });
    
    await waitFor(() => {
      expect(culturalRecipeFilterService.filterRecipes).toHaveBeenCalledWith(
        expect.objectContaining({
          budget_max: 100
        }),
        expect.any(Object)
      );
    });
  });

  it('shows loading state while fetching suggestions', async () => {
    // Mock both services to have delayed responses
    (culturalRecipeFilterService.filterRecipes as any).mockImplementation(
      () => new Promise(resolve => setTimeout(() => resolve({ recipes: [], totalCount: 0 }), 100))
    );
    
    // Mock AI service to have a delayed response
    const { aiService } = await import('../../../services/aiService');
    (aiService.generateCulturalMealPlan as any) = vi.fn().mockImplementation(
      () => new Promise(resolve => setTimeout(() => resolve([]), 100))
    );
    (aiService.isAvailable as any) = vi.fn().mockReturnValue(true);
    
    render(<QuickPlanningModal isOpen={true} onClose={vi.fn()} />);
    
    expect(screen.getByText('Generating AI suggestions...')).toBeInTheDocument();
  });

  it('displays sustainability preview with selected meals', async () => {
    const user = userEvent.setup();
    render(<QuickPlanningModal isOpen={true} onClose={vi.fn()} />);
    
    // Switch to existing recipes tab
    const existingTab = screen.getByText('Existing Recipes');
    await user.click(existingTab);
    
    await waitFor(() => {
      expect(screen.getAllByText('Traditional Rice Bowl')).toHaveLength(3);
    });
    
    const recipeCards = screen.getAllByText('Traditional Rice Bowl');
    const recipeCard = recipeCards[0].closest('div');
    if (recipeCard) {
      await user.click(recipeCard);
    }
    
    await waitFor(() => {
      expect(screen.getByText('Sustainability Preview')).toBeInTheDocument();
      expect(screen.getAllByText('85/100').length).toBeGreaterThan(0);
    });
  });
});