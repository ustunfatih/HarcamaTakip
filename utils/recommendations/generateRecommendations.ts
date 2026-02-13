import { ReportData } from '../../types';
import { formatCurrency } from '../../utils';

export type RecommendationType =
  | 'category_reduction'
  | 'subscription_optimization'
  | 'spending_cap'
  | 'budget_allocation'
  | 'savings_target';

export interface Recommendation {
  id: string;
  type: RecommendationType;
  title: string;
  description: string;
  potentialSavings: number;
  difficulty: 'easy' | 'medium' | 'hard';
  impact: 'low' | 'medium' | 'high';
  actionSteps: string[];
  category?: string;
}

export const generateRecommendations = (reportData: ReportData): Recommendation[] => {
  const recommendations: Recommendation[] = [];

  if (!reportData || !reportData.categories || reportData.categories.length === 0) {
    return recommendations;
  }

  const { categories, totalSpent, recurringItems, historicalMonthlyAverage } = reportData;

  // Sort categories by spending
  const sortedCategories = [...categories].sort((a, b) => b.totalAmount - a.totalAmount);

  // 1. Top Category Reduction Recommendations
  if (sortedCategories.length > 0) {
    const topCategory = sortedCategories[0];
    const topPercentage = (topCategory.totalAmount / totalSpent) * 100;

    if (topPercentage > 30) {
      const reductionPercentage = Math.min(20, topPercentage - 25);
      const potentialSavings = topCategory.totalAmount * (reductionPercentage / 100);

      recommendations.push({
        id: 'reduce_top_category',
        type: 'category_reduction',
        title: `${topCategory.categoryName} Harcamasını Azaltın`,
        description: `${topCategory.categoryName} kategorisi harcamalarınızın %${topPercentage.toFixed(0)}'ini oluşturuyor. Bu kategoride %${reductionPercentage.toFixed(0)} azaltma yaparak ${formatCurrency(potentialSavings)} tasarruf edebilirsiniz.`,
        potentialSavings,
        difficulty: topCategory.categoryName.toLowerCase().includes('market') || topCategory.categoryName.toLowerCase().includes('yemek') ? 'medium' : 'easy',
        impact: potentialSavings > 1000 ? 'high' : 'medium',
        actionSteps: [
          `${topCategory.categoryName} kategorisindeki en çok harcadığınız yerleri belirleyin`,
          'Daha ekonomik alternatifler araştırın',
          `Aylık ${formatCurrency(topCategory.totalAmount * 0.8)} hedefi koyun`,
          'İlerlemenizi haftalık takip edin'
        ],
        category: topCategory.categoryName
      });
    }
  }

  // 2. Subscription Optimization
  if (recurringItems && recurringItems.length > 5) {
    const totalRecurring = recurringItems.reduce((sum, item) => sum + item.averageAmount, 0);
    const potentialSavings = totalRecurring * 0.25; // Assume 25% can be cut

    recommendations.push({
      id: 'optimize_subscriptions',
      type: 'subscription_optimization',
      title: 'Abonelikleri Optimize Edin',
      description: `${recurringItems.length} adet düzenli ödemeniz var (toplam ${formatCurrency(totalRecurring)}). Kullanmadığınız veya alternatifi olan abonelikleri iptal ederek yaklaşık ${formatCurrency(potentialSavings)} tasarruf edebilirsiniz.`,
      potentialSavings,
      difficulty: 'easy',
      impact: potentialSavings > 500 ? 'high' : 'medium',
      actionSteps: [
        'Tüm aboneliklerinizi listeleyin',
        'Son 3 ayda kullanmadığınız servisleri belirleyin',
        'Benzer servislerde çakışma olup olmadığını kontrol edin',
        'Kullanmadığınız abonelikleri iptal edin',
        `Hedef: Aylık ${formatCurrency(totalRecurring * 0.75)} tasarruf`
      ]
    });
  }

  // 3. Small Purchases Add Up
  let smallTransactionCount = 0;
  let smallTransactionTotal = 0;

  categories.forEach(cat => {
    cat.transactions?.forEach(tx => {
      const amt = Math.abs(-tx.amount / 1000);
      if (amt < 100 && amt > 10) {
        smallTransactionCount++;
        smallTransactionTotal += amt;
      }
    });
  });

  if (smallTransactionCount > 30 && smallTransactionTotal > 1000) {
    const potentialSavings = smallTransactionTotal * 0.30;

    recommendations.push({
      id: 'reduce_small_purchases',
      type: 'spending_cap',
      title: 'Küçük Harcamaları Azaltın',
      description: `${smallTransactionCount} adet küçük işlem (${formatCurrency(smallTransactionTotal)} toplam) tespit edildi. Bu tür "küçük kaçamaklar" birikip büyük tutarlara ulaşıyor. %30 azaltma ile ${formatCurrency(potentialSavings)} tasarruf edebilirsiniz.`,
      potentialSavings,
      difficulty: 'medium',
      impact: potentialSavings > 300 ? 'medium' : 'low',
      actionSteps: [
        'Kahve, atıştırmalık gibi küçük harcamaları takip edin',
        'Haftada maksimum 3 kez sınırı koyun',
        'Evden kahve/yemek götürmeyi deneyin',
        'Aylık "küçük harcama" bütçesi belirleyin'
      ]
    });
  }

  // 4. Weekend Spending Reduction
  let weekendSpend = 0, weekdaySpend = 0;
  categories.forEach(cat => {
    cat.transactions?.forEach(tx => {
      if (!tx.date) return;
      const parts = tx.date.split('-').map(Number);
      if (parts.length === 3) {
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        const day = d.getDay();
        const amt = Math.abs(-tx.amount / 1000);
        if (day === 0 || day === 6) weekendSpend += amt;
        else weekdaySpend += amt;
      }
    });
  });

  if (weekendSpend > weekdaySpend * 0.5) {
    const potentialSavings = weekendSpend * 0.20;

    recommendations.push({
      id: 'reduce_weekend_spending',
      type: 'spending_cap',
      title: 'Hafta Sonu Harcamalarını Kontrol Altına Alın',
      description: `Hafta sonları ${formatCurrency(weekendSpend)} harcıyorsunuz. Hafta sonu aktivitelerinde %20 azaltma ile ${formatCurrency(potentialSavings)} tasarruf edebilirsiniz.`,
      potentialSavings,
      difficulty: 'medium',
      impact: potentialSavings > 500 ? 'medium' : 'low',
      actionSteps: [
        'Hafta sonu için bütçe belirleyin',
        'Ücretsiz veya düşük maliyetli aktiviteler planlayın',
        'Dışarıda yemek yerine ev yemekleri tercih edin',
        'Hafta sonu alışverişlerini hafta içine kaydırın'
      ]
    });
  }

  // 5. Budget-Based Recommendations (if historical average available)
  if (historicalMonthlyAverage && historicalMonthlyAverage > 0) {
    const projectedMonthly = (totalSpent / 30) * 30; // Simplified monthly projection

    if (projectedMonthly > historicalMonthlyAverage * 1.1) {
      const excess = projectedMonthly - historicalMonthlyAverage;
      const potentialSavings = excess * 0.5; // Target 50% of excess

      recommendations.push({
        id: 'return_to_budget',
        type: 'budget_allocation',
        title: 'Bütçe Ortalamanıza Dönün',
        description: `Bu ay ortalamanızdan ${formatCurrency(excess)} fazla harcama yapıyorsunuz. Normal bütçenize dönerek ${formatCurrency(potentialSavings)} tasarruf edebilirsiniz.`,
        potentialSavings,
        difficulty: 'medium',
        impact: 'high',
        actionSteps: [
          'Bütçe aşımına neden olan kategorileri belirleyin',
          `Aylık hedef: ${formatCurrency(historicalMonthlyAverage)}`,
          'Gereksiz harcamaları 2 hafta durdurun',
          'Haftalık bütçe kontrolü yapın'
        ]
      });
    } else if (projectedMonthly < historicalMonthlyAverage * 0.9) {
      const savings = historicalMonthlyAverage - projectedMonthly;

      recommendations.push({
        id: 'maintain_savings',
        type: 'savings_target',
        title: 'Harika Gidiyorsunuz! Tasarrufu Sürdürün',
        description: `Bu ay ortalamanızdan ${formatCurrency(savings)} az harcıyorsunuz. Bu momentum'u koruyun ve yılda ${formatCurrency(savings * 12)} tasarruf edin.`,
        potentialSavings: savings * 12,
        difficulty: 'easy',
        impact: 'high',
        actionSteps: [
          'Başarılı olduğunuz stratejileri belirleyin',
          'Bu alışkanlıkları sürdürmeye devam edin',
          'Tasarrufları ayrı hesapta değerlendirin',
          'Kendinize küçük ödüller verin'
        ]
      });
    }
  }

  // 6. Top 3 Categories Optimization
  if (sortedCategories.length >= 3) {
    const topThree = sortedCategories.slice(0, 3);
    const topThreeTotal = topThree.reduce((sum, cat) => sum + cat.totalAmount, 0);
    const potentialSavings = topThreeTotal * 0.15;

    if (potentialSavings > 500 && !recommendations.find(r => r.id === 'reduce_top_category')) {
      recommendations.push({
        id: 'optimize_top_three',
        type: 'category_reduction',
        title: 'En Çok Harcanan 3 Kategoriyi Optimize Edin',
        description: `${topThree.map(c => c.categoryName).join(', ')} kategorilerinde toplam ${formatCurrency(topThreeTotal)} harcıyorsunuz. Her birinde %15 azaltma ile ${formatCurrency(potentialSavings)} tasarruf mümkün.`,
        potentialSavings,
        difficulty: 'medium',
        impact: 'high',
        actionSteps: [
          'Her kategori için aylık limit belirleyin',
          'Daha ucuz alternatifleri araştırın',
          'Toplu alışverişlerle indirim kazanın',
          'İlerlemeyi haftalık takip edin'
        ]
      });
    }
  }

  // Sort by potential savings (highest first)
  recommendations.sort((a, b) => b.potentialSavings - a.potentialSavings);

  // Return top 5 recommendations
  return recommendations.slice(0, 5);
};

// Helper to get difficulty color
export const getDifficultyColor = (difficulty: 'easy' | 'medium' | 'hard') => {
  const colors = {
    easy: {
      bg: 'bg-green-50 dark:bg-green-900/20',
      text: 'text-green-600 dark:text-green-400',
      label: 'Kolay'
    },
    medium: {
      bg: 'bg-orange-50 dark:bg-orange-900/20',
      text: 'text-orange-600 dark:text-orange-400',
      label: 'Orta'
    },
    hard: {
      bg: 'bg-red-50 dark:bg-red-900/20',
      text: 'text-red-600 dark:text-red-400',
      label: 'Zor'
    }
  };

  return colors[difficulty];
};

// Helper to get impact color
export const getImpactColor = (impact: 'low' | 'medium' | 'high') => {
  const colors = {
    low: {
      bg: 'bg-gray-50 dark:bg-gray-800/50',
      text: 'text-gray-600 dark:text-gray-400',
      label: 'Düşük'
    },
    medium: {
      bg: 'bg-blue-50 dark:bg-blue-900/20',
      text: 'text-blue-600 dark:text-blue-400',
      label: 'Orta'
    },
    high: {
      bg: 'bg-emerald-50 dark:bg-emerald-900/20',
      text: 'text-emerald-600 dark:text-emerald-400',
      label: 'Yüksek'
    }
  };

  return colors[impact];
};
