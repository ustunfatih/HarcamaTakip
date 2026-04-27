import React, { useEffect, useRef, useState } from 'react';
import { CategoryCard } from '../../CategoryCard';

interface LedgerMobileVirtualCategoryCardProps {
  category: any;
  colorIndex: number;
  spendPct: number;
}

export const LedgerMobileVirtualCategoryCard: React.FC<LedgerMobileVirtualCategoryCardProps> = React.memo(({
  category,
  colorIndex,
  spendPct,
}) => {
  const [isNear, setIsNear] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const heightRef = useRef(0);

  useEffect(() => {
    if (isNear && containerRef.current) {
      const height = containerRef.current.offsetHeight;
      if (height > 0) {
        heightRef.current = height;
      }
    }
  });

  useEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsNear(true);
      } else if (heightRef.current > 0) {
        setIsNear(false);
      }
    }, { rootMargin: '600px 0px' });

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      id={`category-${category.categoryId}`}
      className="transition-all duration-300"
      style={isNear ? undefined : { height: heightRef.current }}
    >
      {isNear && (
        <CategoryCard category={category} colorIndex={colorIndex} spendPct={spendPct} />
      )}
    </div>
  );
});

LedgerMobileVirtualCategoryCard.displayName = 'LedgerMobileVirtualCategoryCard';
