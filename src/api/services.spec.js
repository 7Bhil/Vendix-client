// @vitest-environment node
import { describe, expect, it, vi, beforeEach } from 'vitest';

vi.mock('./client.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

import api from './client.js';
import {
  commerceService,
  notificationsService,
  supportService,
} from './services.js';

describe('Services API Vendix-client (v0.1.1)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('commerceService.uploadLogo envoie un FormData vers /commerce/upload-logo et normalise logoUrl', async () => {
    api.post.mockResolvedValueOnce({
      url: 'https://cdn.vendix.bj/logo.png',
    });

    const fakeFile = new File(['abc'], 'logo.png', { type: 'image/png' });
    const result = await commerceService.uploadLogo(fakeFile);

    expect(api.post).toHaveBeenCalledTimes(1);
    const [endpoint, body] = api.post.mock.calls[0];
    expect(endpoint).toBe('/commerce/upload-logo');
    expect(body).toBeInstanceOf(FormData);
    expect(body.get('file')).toBe(fakeFile);
    expect(result.logoUrl).toBe('https://cdn.vendix.bj/logo.png');
  });

  it('commerceService.getTraffic appelle /commerce/traffic avec le nombre de jours', async () => {
    api.get.mockResolvedValueOnce({ totalViews: 12, series: [], topProducts: [] });
    await commerceService.getTraffic(14);
    expect(api.get).toHaveBeenCalledWith('/commerce/traffic?days=14');
  });

  it('supportService et notificationsService appellent les bonnes routes', async () => {
    api.get.mockResolvedValue([]);
    api.post.mockResolvedValue({ id: 'm1' });
    api.patch.mockResolvedValue({ success: true });

    await supportService.getMessages();
    expect(api.get).toHaveBeenCalledWith('/support/messages');

    await supportService.sendMessage('Bonjour admin');
    expect(api.post).toHaveBeenCalledWith('/support/messages', {
      content: 'Bonjour admin',
    });

    await notificationsService.getAll();
    expect(api.get).toHaveBeenCalledWith('/notifications');

    await notificationsService.markAllRead();
    expect(api.patch).toHaveBeenCalledWith('/notifications/read-all', {});
  });
});
