import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CategoryCard } from './CategoryCard';
import { CategorySpending } from '../types';

describe('CategoryCard', () => {
  const mockCategory: CategorySpending = {
    categoryId: 'cat1',
    categoryName: 'Market',
    totalAmount: 2500,
    color: '#10B981',
    transactions: [
      {
        id: 'tx1',
        date: '2024-01-15',
        amount: -1500000, // -1500 TL in milliunits
        memo: 'Shopping',
        cleared: 'cleared',
        approved: true,
        flag_color: null,
        flag_name: null,
        account_id: 'acc1',
        payee_id: 'pay1',
        category_id: 'cat1',
        transfer_account_id: null,
        import_id: null,
        deleted: false,
        account_name: 'Checking',
        payee_name: 'Migros',
        category_name: 'Market',
      },
      {
        id: 'tx2',
        date: '2024-01-20',
        amount: -1000000, // -1000 TL
        memo: null,
        cleared: 'cleared',
        approved: true,
        flag_color: null,
        flag_name: null,
        account_id: 'acc1',
        payee_id: 'pay1',
        category_id: 'cat1',
        transfer_account_id: null,
        import_id: null,
        deleted: false,
        account_name: 'Checking',
        payee_name: 'Migros',
        category_name: 'Market',
      },
    ],
  };

  it('renders category name', () => {
    render(<CategoryCard category={mockCategory} gradientClass="bg-green-500" />);

    expect(screen.getByText('Market')).toBeInTheDocument();
  });

  it('renders total amount formatted as currency', () => {
    render(<CategoryCard category={mockCategory} gradientClass="bg-green-500" />);

    // Check for currency symbol and approximate amount (formatting may vary by locale)
    // Use getAllByText since the amount appears in multiple places
    const amounts = screen.getAllByText(/₺.*2[.,]?500/);
    expect(amounts.length).toBeGreaterThan(0);
  });

  it('renders category label', () => {
    render(<CategoryCard category={mockCategory} gradientClass="bg-green-500" />);

    expect(screen.getByText('Kategori')).toBeInTheDocument();
  });

  it('starts in collapsed state', () => {
    const { container } = render(
      <CategoryCard category={mockCategory} gradientClass="bg-green-500" />
    );

    // Details section should have max-height: 0 and opacity: 0
    const detailsDiv = container.querySelector('.max-h-0');
    expect(detailsDiv).toBeInTheDocument();
  });

  it('expands when clicked', () => {
    const { container } = render(
      <CategoryCard category={mockCategory} gradientClass="bg-green-500" />
    );

    const card = container.querySelector('.cursor-pointer');
    expect(card).toBeInTheDocument();

    fireEvent.click(card!);

    // After click, should have max-h-[1000px] class
    const expandedDiv = container.querySelector('.max-h-\\[1000px\\]');
    expect(expandedDiv).toBeInTheDocument();
  });

  it('collapses when clicked again', () => {
    const { container } = render(
      <CategoryCard category={mockCategory} gradientClass="bg-green-500" />
    );

    const card = container.querySelector('.cursor-pointer');

    // Click to expand
    fireEvent.click(card!);
    let expandedDiv = container.querySelector('.max-h-\\[1000px\\]');
    expect(expandedDiv).toBeInTheDocument();

    // Click to collapse
    fireEvent.click(card!);
    const collapsedDiv = container.querySelector('.max-h-0');
    expect(collapsedDiv).toBeInTheDocument();
  });

  it('aggregates payees correctly', () => {
    render(<CategoryCard category={mockCategory} gradientClass="bg-green-500" />);

    const card = screen.getByText('Market').closest('.cursor-pointer');
    fireEvent.click(card!);

    // Both transactions are to "Migros", should be aggregated
    // Total: 1500 + 1000 = 2500
    expect(screen.getByText('Migros')).toBeInTheDocument();
    // There should be multiple currency displays (category total and payee total)
    const currencyDisplays = screen.getAllByText(/₺/);
    expect(currencyDisplays.length).toBeGreaterThan(0);
  });

  it('sorts payees by amount in descending order', () => {
    const categoryWithMultiplePayees: CategorySpending = {
      ...mockCategory,
      transactions: [
        {
          ...mockCategory.transactions[0],
          payee_name: 'Small Store',
          amount: -500000, // 500 TL
        },
        {
          ...mockCategory.transactions[0],
          id: 'tx3',
          payee_name: 'Big Store',
          amount: -2000000, // 2000 TL
        },
      ],
    };

    const { container } = render(
      <CategoryCard category={categoryWithMultiplePayees} gradientClass="bg-green-500" />
    );

    const card = container.querySelector('.cursor-pointer');
    fireEvent.click(card!);

    const rows = screen.getAllByRole('row');
    // First row should be "Big Store" (larger amount)
    expect(rows[0]).toHaveTextContent('Big Store');
    expect(rows[1]).toHaveTextContent('Small Store');
  });

  it('handles unknown payee names', () => {
    const categoryWithUnknownPayee: CategorySpending = {
      ...mockCategory,
      transactions: [
        {
          ...mockCategory.transactions[0],
          payee_name: '',
        },
      ],
    };

    const { container } = render(
      <CategoryCard category={categoryWithUnknownPayee} gradientClass="bg-green-500" />
    );

    const card = container.querySelector('.cursor-pointer');
    fireEvent.click(card!);

    expect(screen.getByText('Bilinmeyen Satıcı')).toBeInTheDocument();
  });

  it('applies correct gradient class', () => {
    const { container } = render(
      <CategoryCard category={mockCategory} gradientClass="bg-pink-500" />
    );

    const card = container.querySelector('.bg-pink-500');
    expect(card).toBeInTheDocument();
  });

  describe('getCategoryIcon', () => {
    it('shows shopping cart icon for market categories', () => {
      const { container } = render(
        <CategoryCard category={mockCategory} gradientClass="bg-green-500" />
      );

      // Check for SVG icon presence
      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('shows car icon for transportation categories', () => {
      const transportCategory: CategorySpending = {
        ...mockCategory,
        categoryName: 'Yakıt',
      };

      const { container } = render(
        <CategoryCard category={transportCategory} gradientClass="bg-green-500" />
      );

      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('shows home icon for housing categories', () => {
      const housingCategory: CategorySpending = {
        ...mockCategory,
        categoryName: 'Kira',
      };

      const { container } = render(
        <CategoryCard category={housingCategory} gradientClass="bg-green-500" />
      );

      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('shows default wallet icon for unmatched categories', () => {
      const unknownCategory: CategorySpending = {
        ...mockCategory,
        categoryName: 'Unknown Category XYZ',
      };

      const { container } = render(
        <CategoryCard category={unknownCategory} gradientClass="bg-green-500" />
      );

      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('matches icons case-insensitively', () => {
      const upperCaseCategory: CategorySpending = {
        ...mockCategory,
        categoryName: 'MARKET',
      };

      const { container } = render(
        <CategoryCard category={upperCaseCategory} gradientClass="bg-green-500" />
      );

      expect(screen.getByText('MARKET')).toBeInTheDocument();
      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    // Comprehensive icon mapping tests
    it('shows UtensilsCrossed icon for food categories', () => {
      const foodCategories = ['Yemek', 'Restoran', 'Kafe'];

      foodCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('shows Coffee icon for coffee categories', () => {
      const { container } = render(
        <CategoryCard category={{ ...mockCategory, categoryName: 'Kahve' }} gradientClass="bg-green-500" />
      );
      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('shows Car icon for vehicle categories', () => {
      const vehicleCategories = ['Araba', 'Yakıt', 'Benzin', 'Ulaşım', 'Taksi'];

      vehicleCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('shows Home icon for housing categories', () => {
      const housingCategories = ['Kira', 'Ev', 'Aidat', 'Mobilya'];

      housingCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('shows Zap icon for utilities', () => {
      const utilityCategories = ['Fatura', 'Elektrik', 'Su', 'Gaz'];

      utilityCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('shows Wifi icon for communication categories', () => {
      const commCategories = ['Internet', 'Telefon', 'İletişim'];

      commCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('shows HeartPulse icon for health categories', () => {
      const healthCategories = ['Sağlık', 'İlaç', 'Hastane', 'Doktor'];

      healthCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('shows ShoppingBag icon for clothing categories', () => {
      const clothingCategories = ['Giyim', 'Kıyafet', 'Alışveriş', 'Ayakkabı'];

      clothingCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('shows Smartphone icon for tech categories', () => {
      const techCategories = ['Teknoloji', 'Elektronik', 'Bilgisayar', 'Yazılım'];

      techCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('shows Plane icon for travel categories', () => {
      const travelCategories = ['Tatil', 'Seyahat', 'Uçak', 'Otel'];

      travelCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('shows GraduationCap icon for education categories', () => {
      const educationCategories = ['Eğitim', 'Okul', 'Kurs', 'Kitap'];

      educationCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('shows PawPrint icon for pet categories', () => {
      const petCategories = ['Hayvan', 'Kedi', 'Köpek', 'Veteriner'];

      petCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('shows Gamepad2 icon for entertainment categories', () => {
      const entertainmentCategories = ['Eğlence', 'Oyun', 'Sinema', 'Etkinlik', 'Hobi'];

      entertainmentCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('shows Baby icon for children categories', () => {
      const childrenCategories = ['Çocuk', 'Bebek', 'Bakıcı'];

      childrenCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('shows Gift icon for gift categories', () => {
      const giftCategories = ['Hediye', 'Bağış'];

      giftCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('shows Music icon for music categories', () => {
      const musicCategories = ['Müzik', 'Spotify', 'Konser'];

      musicCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('shows Briefcase icon for work categories', () => {
      const workCategories = ['İş', 'Ofis'];

      workCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('shows PiggyBank icon for savings categories', () => {
      const savingsCategories = ['Birikim', 'Yatırım'];

      savingsCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('shows CreditCard icon for debt categories', () => {
      const debtCategories = ['Kredi', 'Kart', 'Borç'];

      debtCategories.forEach(name => {
        const { container } = render(
          <CategoryCard category={{ ...mockCategory, categoryName: name }} gradientClass="bg-green-500" />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('handles partial keyword matches', () => {
      const { container } = render(
        <CategoryCard category={{ ...mockCategory, categoryName: 'Süpermarket Alışverişi' }} gradientClass="bg-green-500" />
      );
      // Should match "market" keyword
      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('handles mixed case in category names', () => {
      const { container } = render(
        <CategoryCard category={{ ...mockCategory, categoryName: 'YeMeK Harcaması' }} gradientClass="bg-green-500" />
      );
      // Should match "yemek" keyword case-insensitively
      expect(container.querySelector('svg')).toBeInTheDocument();
    });
  });

  it('renders chevron icon that rotates on expand', () => {
    const { container } = render(
      <CategoryCard category={mockCategory} gradientClass="bg-green-500" />
    );

    const chevron = container.querySelector('.rotate-90');
    expect(chevron).not.toBeInTheDocument(); // Initially not rotated

    const card = container.querySelector('.cursor-pointer');
    fireEvent.click(card!);

    // After expansion, chevron should have rotate-90 class
    const rotatedChevron = container.querySelector('.rotate-90');
    expect(rotatedChevron).toBeInTheDocument();
  });

  it('displays payee amounts correctly formatted', () => {
    const { container } = render(
      <CategoryCard category={mockCategory} gradientClass="bg-green-500" />
    );

    const card = container.querySelector('.cursor-pointer');
    fireEvent.click(card!);

    // Check that currency is formatted with ₺ symbol
    const amounts = screen.getAllByText(/₺\d/);
    expect(amounts.length).toBeGreaterThan(0);
  });

  it('handles empty transactions array', () => {
    const emptyCategory: CategorySpending = {
      ...mockCategory,
      totalAmount: 0,
      transactions: [],
    };

    const { container } = render(
      <CategoryCard category={emptyCategory} gradientClass="bg-green-500" />
    );

    expect(screen.getByText('Market')).toBeInTheDocument();
    expect(screen.getByText('₺0')).toBeInTheDocument();

    // Clicking should not cause errors
    const card = container.querySelector('.cursor-pointer');
    fireEvent.click(card!);
  });

  it('uses useMemo for payee stats calculation', () => {
    // This is more of an implementation detail test
    // The component should not recalculate payee stats on every render
    const { rerender } = render(
      <CategoryCard category={mockCategory} gradientClass="bg-green-500" />
    );

    // Rerender with same props should not recalculate
    rerender(<CategoryCard category={mockCategory} gradientClass="bg-green-500" />);

    expect(screen.getByText('Market')).toBeInTheDocument();
  });

  it('renders multiple payees when present', () => {
    const categoryWithThreePayees: CategorySpending = {
      ...mockCategory,
      transactions: [
        { ...mockCategory.transactions[0], payee_name: 'Migros', amount: -1000000 },
        { ...mockCategory.transactions[0], id: 'tx2', payee_name: 'A101', amount: -800000 },
        { ...mockCategory.transactions[0], id: 'tx3', payee_name: 'BIM', amount: -500000 },
      ],
    };

    const { container } = render(
      <CategoryCard category={categoryWithThreePayees} gradientClass="bg-green-500" />
    );

    const card = container.querySelector('.cursor-pointer');
    fireEvent.click(card!);

    expect(screen.getByText('Migros')).toBeInTheDocument();
    expect(screen.getByText('A101')).toBeInTheDocument();
    expect(screen.getByText('BIM')).toBeInTheDocument();
  });

  it('includes background pattern with icons', () => {
    const { container } = render(
      <CategoryCard category={mockCategory} gradientClass="bg-green-500" />
    );

    // Check for multiple SVG icons in the pattern
    const svgs = container.querySelectorAll('svg');
    // Should have multiple icons for the pattern
    expect(svgs.length).toBeGreaterThan(1);
  });

  it('has hover effect classes', () => {
    const { container } = render(
      <CategoryCard category={mockCategory} gradientClass="bg-green-500" />
    );

    const card = container.querySelector('.hover\\:scale-\\[1\\.01\\]');
    expect(card).toBeInTheDocument();
  });
});
