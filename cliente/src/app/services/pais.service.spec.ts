import { TestBed } from '@angular/core/testing';
import { PaisService } from './pais.service';
import { vi } from 'vitest';

describe('PaisService', () => {
  let service: PaisService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PaisService],
    });
    service = TestBed.inject(PaisService);
    localStorage.clear();
  });

  it('deve ser criado', () => {
    expect(service).toBeTruthy();
  });

  it('deve obter todos os países ordenados em getPaises', async () => {
    const mockPaises = [
      { id: 2, pais: 'espanha' },
      { id: 1, pais: 'portugal' },
    ];

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => mockPaises,
    } as Response);

    const paises = await service.getPaises();
    expect(paises).toEqual(mockPaises);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/paises',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('deve lançar erro se a resposta HTTP não for ok em getPaises', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Erro ao carregar países.' }),
    } as Response);

    await expect(service.getPaises()).rejects.toThrow('Erro ao carregar países.');
  });

  it('deve criar um novo país com createPais', async () => {
    const novoPais = { id: 3, pais: 'portugal' };

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => novoPais,
    } as Response);

    const resultado = await service.createPais('Portugal');
    expect(resultado).toEqual(novoPais);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/paises',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ pais: 'Portugal' }),
      }),
    );
  });

  it('deve atualizar um país com updatePais', async () => {
    const paisAtualizado = { id: 12, pais: 'espanha' };

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => paisAtualizado,
    } as Response);

    const resultado = await service.updatePais(12, 'Espanha');
    expect(resultado).toEqual(paisAtualizado);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/paises/12',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ pais: 'Espanha' }),
      }),
    );
  });

  it('deve eliminar um país com deletePais', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'País eliminado com sucesso' }),
    } as Response);

    const resultado = await service.deletePais(1);
    expect(resultado).toEqual({ message: 'País eliminado com sucesso' });
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/paises/1',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });
});
