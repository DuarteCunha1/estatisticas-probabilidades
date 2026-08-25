import { TestBed } from '@angular/core/testing';
import { EpocaService } from './epoca.service';
import { vi } from 'vitest';

describe('EpocaService', () => {
  let service: EpocaService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [EpocaService],
    });
    service = TestBed.inject(EpocaService);
    localStorage.clear();
  });

  it('deve ser criado', () => {
    expect(service).toBeTruthy();
  });

  it('deve obter todas as épocas com getEpocas', async () => {
    const mockEpocas = [
      { id: 2, epoca: '2024/2025' },
      { id: 1, epoca: '2023/2024' },
    ];

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => mockEpocas,
    } as Response);

    const epocas = await service.getEpocas();
    expect(epocas).toEqual(mockEpocas);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/epocas',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('deve lançar erro se a resposta HTTP não for ok em getEpocas', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Erro de autenticação' }),
    } as Response);

    await expect(service.getEpocas()).rejects.toThrow('Erro de autenticação');
  });

  it('deve criar uma nova época com createEpoca', async () => {
    const novaEpoca = { id: 3, epoca: '2025/2026' };

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => novaEpoca,
    } as Response);

    const resultado = await service.createEpoca('2025/2026');
    expect(resultado).toEqual(novaEpoca);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/epocas',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ epoca: '2025/2026' }),
      }),
    );
  });

  it('deve atualizar uma época com updateEpoca', async () => {
    const epocaAtualizada = { id: 1, epoca: '2023/2024' };

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => epocaAtualizada,
    } as Response);

    const resultado = await service.updateEpoca(1, '2023/2024');
    expect(resultado).toEqual(epocaAtualizada);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/epocas/1',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ epoca: '2023/2024' }),
      }),
    );
  });

  it('deve eliminar uma época com deleteEpoca', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Época removida com sucesso' }),
    } as Response);

    const resultado = await service.deleteEpoca(1);
    expect(resultado).toEqual({ message: 'Época removida com sucesso' });
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/epocas/1',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });
});
