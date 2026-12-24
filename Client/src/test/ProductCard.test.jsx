import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ProductCard from '../components/products/ProductCard.jsx';

vi.mock('../context/StoreContext.jsx', () => ({
  useStore: () => ({
    addToCart: vi.fn(),
    toggleWishlist: vi.fn(),
    isInWishlist: () => false,
    addToCompare: vi.fn(),
    isInCompare: () => false,
  }),
}));

describe('ProductCard component', () => {
  it('renders product pricing, discount badge, brand, and purchasing controls', () => {
    render(
      <MemoryRouter>
        <ProductCard
          product={{
            _id: '507f1f77bcf86cd799439011',
            name: 'Gold Bangle',
            brand: 'Aurelia Studio',
            originalPrice: 350000,
            discountPercentage: 20,
            finalPrice: 280000,
            stock: 8,
            lowStockThreshold: 3,
            rating: 0,
            reviewCount: 0,
            mainImg: '/images/products/gold-bangle.jpg',
          }}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Gold Bangle')).toBeInTheDocument();
    expect(screen.getByText('Aurelia Studio')).toBeInTheDocument();
    expect(screen.getByText('20% OFF')).toBeInTheDocument();
    expect(screen.getByText('Rp 280,000')).toBeInTheDocument();
    expect(screen.getByText('Rp 350,000')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Buy Now/i })).toBeEnabled();
  });

  it('disables purchasing buttons when out of stock', () => {
    render(
      <MemoryRouter>
        <ProductCard
          product={{
            _id: '507f1f77bcf86cd799439012',
            name: 'Sold Out Item',
            brand: 'ShopEZ',
            originalPrice: 100000,
            discountPercentage: 0,
            finalPrice: 100000,
            stock: 0,
            rating: 0,
            reviewCount: 0,
            mainImg: '',
          }}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Out of Stock')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Buy Now/i })).toBeDisabled();
  });
});
