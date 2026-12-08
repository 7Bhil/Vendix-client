import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ProductCard from './ProductCard.jsx';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

afterEach(() => {
  cleanup();
  mockNavigate.mockReset();
});

const sampleProduct = {
  id: 'prod-1',
  name: 'Riz Parfumé 5kg',
  categoryName: 'Céréales',
  salePrice: 4500,
  costPrice: 3800,
  currentStock: 12,
  alertThreshold: 3,
  baseUnit: 'Sac',
  viewsCount: 24,
};

describe('ProductCard (Long-Press Menu)', () => {
  it('affiche les informations essentielles sans surcharger la carte', () => {
    render(
      <MemoryRouter>
        <ProductCard product={sampleProduct} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Riz Parfumé 5kg')).toBeTruthy();
    expect(screen.getByText('En stock')).toBeTruthy();
    expect(screen.queryByText("Modifier l'article")).toBeNull();
  });

  it('ouvre le menu contextuel via le bouton options et permet de naviguer vers la modification', () => {
    render(
      <MemoryRouter>
        <ProductCard product={sampleProduct} />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByLabelText('Actions pour Riz Parfumé 5kg'));

    expect(screen.getByText("Modifier l'article")).toBeTruthy();
    expect(screen.getByText('Gérer le stock')).toBeTruthy();

    fireEvent.click(screen.getByText("Modifier l'article"));
    expect(mockNavigate).toHaveBeenCalledWith('/app/products/prod-1/modifier');
  });
});
