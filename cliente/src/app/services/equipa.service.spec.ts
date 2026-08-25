import { TestBed } from '@angular/core/testing';
import { EquipaService } from './equipa.service';
import { vi } from 'vitest';

describe('EquipaService', () => {
  let service: EquipaService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [EquipaService],
    });
    service = TestBed.inject(EquipaService);
    localStorage.clear();
  });

  it('deve ser criado', () => {
    expect(service).toBeTruthy();
  });

  it('deve obter todas as equipas em getEquipas', async () => {
    const mockEquipas = [
      {
        id: 1,
        equipa: 'benfica',
        campeonato_id: 1,
        campeonato: { id: 1, campeonato: 'primeira liga', pais_id: 1, pais_nome: 'portugal' },
      },
      {
        id: 2,
        equipa: 'real madrid',
        campeonato_id: 2,
        campeonato: { id: 2, campeonato: 'laliga', pais_id: 2, pais_nome: 'espanha' },
      },
    ];

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => mockEquipas,
    } as Response);

    const equipas = await service.getEquipas();
    expect(equipas).toEqual(mockEquipas);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/equipas',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('deve criar uma nova equipa com createEquipa', async () => {
    const novaEquipa = { id: 3, equipa: 'porto', campeonato_id: 1 };

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => novaEquipa,
    } as Response);

    const resultado = await service.createEquipa('Porto', 1);
    expect(resultado).toEqual(novaEquipa);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/equipas',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ equipa: 'Porto', campeonato_id: 1, ativo: true }),
      }),
    );
  });

  it('deve atualizar uma equipa com updateEquipa', async () => {
    const equipaAtualizada = { id: 1, equipa: 'benfica b', campeonato_id: 2 };

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => equipaAtualizada,
    } as Response);

    const resultado = await service.updateEquipa(1, 'Benfica B', 2);
    expect(resultado).toEqual(equipaAtualizada);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/equipas/1',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ equipa: 'Benfica B', campeonato_id: 2 }),
      }),
    );
  });

  it('deve eliminar uma equipa com deleteEquipa', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Equipa eliminada com sucesso' }),
    } as Response);

    const resultado = await service.deleteEquipa(1);
    expect(resultado).toEqual({ message: 'Equipa eliminada com sucesso' });
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/equipas/1',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });
});
