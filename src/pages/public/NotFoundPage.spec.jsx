import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import NotFoundPage from './NotFoundPage.jsx';

afterEach(() => {
  cleanup();
});

describe('NotFoundPage (404)', () => {
  it('affiche le message 404 et le lien retour accueil', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Erreur 404')).toBeTruthy();
    expect(screen.getByText('Page introuvable')).toBeTruthy();
    const homeLink = screen.getByRole('link', { name: /Retour à l'accueil/i });
    expect(homeLink.getAttribute('href')).toBe('/');
  });
});
