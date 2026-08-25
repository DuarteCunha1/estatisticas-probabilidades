import { TestBed } from '@angular/core/testing';
import { CampeonatoService } from './campeonato.service';
import { vi } from 'vitest';

describe('CampeonatoService', () => {
  let service: CampeonatoService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [CampeonatoService],
    });
    service = TestBed.inject(CampeonatoService);
    localStorage.clear();
  });

  it('deve ser criado', () => {
    expect(service).toBeTruthy();
  });

  it('deve obter todos os campeonatos em getCampeonatos', async () => {
    const mockCampeonatos = [
      { id: 1, campeonato: 'liga portugal', pais_id: 1, pais: { id: 1, pais: 'portugal' } },
      { id: 2, campeonato: 'laliga', pais_id: 2, pais: { id: 2, pais: 'espanha' } },
    ];

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => mockCampeonatos,
    } as Response);

    const campeonatos = await service.getCampeonatos();
    expect(campeonatos).toEqual(mockCampeonatos);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/campeonatos',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('deve criar um novo campeonato com createCampeonato', async () => {
    const novoCampeonato = { id: 3, campeonato: 'segunda liga', pais_id: 1 };

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => novoCampeonato,
    } as Response);

    const resultado = await service.createCampeonato('Segunda Liga', 1);
    expect(resultado).toEqual(novoCampeonato);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/campeonatos',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ campeonato: 'Segunda Liga', pais_id: 1 }),
      }),
    );
  });

  it('deve atualizar um campeonato com updateCampeonato', async () => {
    const campeonatoAtualizado = { id: 1, campeonato: 'liga portugal betclic', pais_id: 1 };

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => campeonatoAtualizado,
    } as Response);

    const resultado = await service.updateCampeonato(1, 'Liga Portugal Betclic', 1);
    expect(resultado).toEqual(campeonatoAtualizado);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/campeonatos/1',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ campeonato: 'Liga Portugal Betclic', pais_id: 1 }),
      }),
    );
  });

  it('deve eliminar um campeonato com deleteCampeonato', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Campeonato eliminado com sucesso' }),
    } as Response);

    const resultado = await service.deleteCampeonato(1);
    expect(resultado).toEqual({ message: 'Campeonato eliminado com sucesso' });
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/campeonatos/1',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });
});
