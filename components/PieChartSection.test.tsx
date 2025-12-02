import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PieChartSection } from './PieChartSection';
import { CategorySpending } from '../types';

describe('PieChartSection', () => {
  const mockCategories: CategorySpending[] = [
    {
      categoryId: 'cat1',
      categoryName: 'Market',
      totalAmount: 3000,
      color: '#10B981',
      transactions: [],
    },
    {
      categoryId: 'cat2',
      categoryName: 'Restaurant',
      totalAmount: 2000,
      color: '#EC4899',
      transactions: [],
    },
    {
      categoryId: 'cat3',
      categoryName: 'Transportation',
      totalAmount: 1500,
      color: '#3B82F6',
      transactions: [],
    },
    {
      categoryId: 'cat4',
      categoryName: 'Entertainment',
      totalAmount: 1000,
      color: '#8B5CF6',
      transactions: [],
    },
    {
      categoryId: 'cat5',
      categoryName: 'Shopping',
      totalAmount: 800,
      color: '#F97316',
      transactions: [],
    },
  ];

  it('renders section title', () => {
    render(<PieChartSection categories={mockCategories} />);

    expect(screen.getByText('Kategori Dağılımı')).toBeInTheDocument();
  });

  it('renders all categories in legend', () => {
    render(<PieChartSection categories={mockCategories} />);

    expect(screen.getByText('Market')).toBeInTheDocument();
    expect(screen.getByText('Restaurant')).toBeInTheDocument();
    expect(screen.getByText('Transportation')).toBeInTheDocument();
    expect(screen.getByText('Entertainment')).toBeInTheDocument();
    expect(screen.getByText('Shopping')).toBeInTheDocument();
  });

  it('displays formatted currency for each category', () => {
    render(<PieChartSection categories={mockCategories} />);

    // Check that currency values are displayed
    const currencyDisplays = screen.getAllByText(/₺/);
    expect(currencyDisplays.length).toBeGreaterThan(0);
  });

  it('sorts categories by amount in descending order', () => {
    render(<PieChartSection categories={mockCategories} />);

    const legendItems = screen.getAllByRole('listitem');

    // First item should be Market (3000)
    expect(legendItems[0]).toHaveTextContent('Market');
    // Last item should be Shopping (800)
    expect(legendItems[4]).toHaveTextContent('Shopping');
  });

  it('groups categories beyond top 5 into "Diğer"', () => {
    const manyCategoriesData: CategorySpending[] = [
      ...mockCategories,
      {
        categoryId: 'cat6',
        categoryName: 'Healthcare',
        totalAmount: 600,
        color: '#10B981',
        transactions: [],
      },
      {
        categoryId: 'cat7',
        categoryName: 'Education',
        totalAmount: 400,
        color: '#EC4899',
        transactions: [],
      },
    ];

    render(<PieChartSection categories={manyCategoriesData} />);

    // Should show "Diğer" instead of categories 6 and 7
    expect(screen.getByText('Diğer')).toBeInTheDocument();
    expect(screen.queryByText('Healthcare')).not.toBeInTheDocument();
    expect(screen.queryByText('Education')).not.toBeInTheDocument();
  });

  it('calculates "Diğer" total correctly', () => {
    const manyCategoriesData: CategorySpending[] = [
      ...mockCategories,
      {
        categoryId: 'cat6',
        categoryName: 'Healthcare',
        totalAmount: 600,
        color: '#10B981',
        transactions: [],
      },
      {
        categoryId: 'cat7',
        categoryName: 'Education',
        totalAmount: 400,
        color: '#EC4899',
        transactions: [],
      },
    ];

    render(<PieChartSection categories={manyCategoriesData} />);

    // "Diğer" should be 600 + 400 = 1000
    const digerItem = screen.getByText('Diğer').closest('li');
    expect(digerItem).toHaveTextContent(/₺.*1[.,]?000/);
  });

  it('does not show "Diğer" when 5 or fewer categories', () => {
    render(<PieChartSection categories={mockCategories} />);

    expect(screen.queryByText('Diğer')).not.toBeInTheDocument();
  });

  it('renders Recharts PieChart component', () => {
    const { container } = render(<PieChartSection categories={mockCategories} />);

    // Check for Recharts container
    const recharts = container.querySelector('.recharts-responsive-container');
    expect(recharts).toBeInTheDocument();
  });

  it('applies correct colors from COLORS array', () => {
    const { container } = render(<PieChartSection categories={mockCategories} />);

    // Check for color indicators in legend
    const colorDots = container.querySelectorAll('.w-3.h-3.rounded-full');
    expect(colorDots.length).toBeGreaterThan(0);
  });

  it('handles empty categories array', () => {
    render(<PieChartSection categories={[]} />);

    expect(screen.getByText('Kategori Dağılımı')).toBeInTheDocument();

    // No legend items should be present
    const legendItems = screen.queryAllByRole('listitem');
    expect(legendItems.length).toBe(0);
  });

  it('handles single category', () => {
    const singleCategory: CategorySpending[] = [mockCategories[0]];

    render(<PieChartSection categories={singleCategory} />);

    expect(screen.getByText('Market')).toBeInTheDocument();
    expect(screen.queryByText('Diğer')).not.toBeInTheDocument();
  });

  it('renders with correct CSS classes for styling', () => {
    const { container } = render(<PieChartSection categories={mockCategories} />);

    // Check for glassmorphism effect
    const glassEffect = container.querySelector('.backdrop-blur-xl');
    expect(glassEffect).toBeInTheDocument();

    // Check for rounded corners
    const roundedContainer = container.querySelector('.rounded-2xl');
    expect(roundedContainer).toBeInTheDocument();
  });

  it('includes decorative blob background', () => {
    const { container } = render(<PieChartSection categories={mockCategories} />);

    const blob = container.querySelector('.bg-blue-400\\/10');
    expect(blob).toBeInTheDocument();
  });

  it('includes hover effects on legend items', () => {
    const { container } = render(<PieChartSection categories={mockCategories} />);

    const legendItem = container.querySelector('.group');
    expect(legendItem).toBeInTheDocument();
  });

  it('truncates long category names', () => {
    const longNameCategory: CategorySpending[] = [
      {
        categoryId: 'cat1',
        categoryName: 'This is a very long category name that should be truncated',
        totalAmount: 1000,
        color: '#10B981',
        transactions: [],
      },
    ];

    const { container } = render(<PieChartSection categories={longNameCategory} />);

    const truncatedElement = container.querySelector('.truncate');
    expect(truncatedElement).toBeInTheDocument();
  });

  it('uses tabular-nums for consistent number alignment', () => {
    const { container } = render(<PieChartSection categories={mockCategories} />);

    const tabularElement = container.querySelector('.tabular-nums');
    expect(tabularElement).toBeInTheDocument();
  });

  it('renders color dots with correct inline styles', () => {
    const { container } = render(<PieChartSection categories={mockCategories} />);

    const colorDot = container.querySelector('span[style*="background-color"]');
    expect(colorDot).toBeInTheDocument();
  });

  it('maintains top 5 categories even with unsorted input', () => {
    const unsortedCategories: CategorySpending[] = [
      {
        categoryId: 'cat1',
        categoryName: 'Small',
        totalAmount: 100,
        color: '#10B981',
        transactions: [],
      },
      {
        categoryId: 'cat2',
        categoryName: 'Large',
        totalAmount: 5000,
        color: '#EC4899',
        transactions: [],
      },
      {
        categoryId: 'cat3',
        categoryName: 'Medium',
        totalAmount: 500,
        color: '#3B82F6',
        transactions: [],
      },
    ];

    render(<PieChartSection categories={unsortedCategories} />);

    const legendItems = screen.getAllByRole('listitem');

    // First item should be "Large" (highest amount)
    expect(legendItems[0]).toHaveTextContent('Large');
    // Last item should be "Small" (lowest amount)
    expect(legendItems[2]).toHaveTextContent('Small');
  });

  it('does not mutate original categories array', () => {
    const originalCategories = [...mockCategories];
    const categoriesCopy = [...mockCategories];

    render(<PieChartSection categories={categoriesCopy} />);

    // Original array should be unchanged
    expect(categoriesCopy).toEqual(originalCategories);
  });

  it('renders responsive container with correct dimensions', () => {
    const { container } = render(<PieChartSection categories={mockCategories} />);

    // Check for dimension classes
    const chartContainer = container.querySelector('.w-48.h-48');
    expect(chartContainer).toBeInTheDocument();
  });

  it('includes shadow effects for depth', () => {
    const { container } = render(<PieChartSection categories={mockCategories} />);

    const shadowElement = container.querySelector('.shadow-xl');
    expect(shadowElement).toBeInTheDocument();
  });

  it('has proper z-index layering', () => {
    const { container } = render(<PieChartSection categories={mockCategories} />);

    const zIndexElement = container.querySelector('.relative.z-10');
    expect(zIndexElement).toBeInTheDocument();
  });

  it('handles zero-value categories', () => {
    const zeroValueCategory: CategorySpending[] = [
      {
        categoryId: 'cat1',
        categoryName: 'Zero Category',
        totalAmount: 0,
        color: '#10B981',
        transactions: [],
      },
      ...mockCategories,
    ];

    render(<PieChartSection categories={zeroValueCategory} />);

    // Zero category will be sorted to the end and may not appear in top 5
    // Component should render without errors
    expect(screen.getByText('Kategori Dağılımı')).toBeInTheDocument();

    // Top categories should still be displayed
    expect(screen.getByText('Market')).toBeInTheDocument();
  });

  it('displays categories in flex column layout', () => {
    const { container } = render(<PieChartSection categories={mockCategories} />);

    const flexColumn = container.querySelector('.flex.flex-col.items-center');
    expect(flexColumn).toBeInTheDocument();
  });
});
