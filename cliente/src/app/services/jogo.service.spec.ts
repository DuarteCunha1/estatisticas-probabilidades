import { TestBed } from '@angular/core/testing';
import { JogoService } from './jogo.service';
import { vi } from 'vitest';

describe('JogoService', () => {
  let service: JogoService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [JogoService],
    });
    service = TestBed.inject(JogoService);
    localStorage.clear();
  });

  it('deve ser criado', () => {
    expect(service).toBeTruthy();
  });

  it('deve obter todos os jogos em getJogos', async () => {
    const mockJogos = [
      {
        id: 1,
        data_jogo: '2026-04-20',
        epoca_id: 1,
        pais_id: 1,
        campeonato_id: 1,
        equipa1_id: 1,
        equipa2_id: 2,
        gtr1: 2,
        gtr2: 1,
        gint1: 1,
        gint2: 0,
      },
    ];

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => mockJogos,
    } as Response);

    const jogos = await service.getJogos();
    expect(jogos).toEqual(mockJogos);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/jogos',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('deve criar um novo jogo com createJogo', async () => {
    const novoJogoPayload = {
      data_jogo: '2026-04-20',
      epoca_id: 1,
      pais_id: 1,
      campeonato_id: 1,
      equipa1_id: 1,
      equipa2_id: 2,
      gtr1: 3,
      gtr2: 0,
      gint1: 1,
      gint2: 0,
    };
    const mockCreated = { id: 2, ...novoJogoPayload };

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => mockCreated,
    } as Response);

    const resultado = await service.createJogo(novoJogoPayload);
    expect(resultado).toEqual(mockCreated);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/jogos',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(novoJogoPayload),
      }),
    );
  });

  it('deve atualizar um jogo com updateJogo', async () => {
    const editPayload = {
      data_jogo: '2026-04-21',
      epoca_id: 1,
      pais_id: 1,
      campeonato_id: 1,
      equipa1_id: 1,
      equipa2_id: 2,
      gtr1: 2,
      gtr2: 2,
      gint1: 1,
      gint2: 1,
    };
    const mockUpdated = { id: 1, ...editPayload };

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => mockUpdated,
    } as Response);

    const resultado = await service.updateJogo(1, editPayload);
    expect(resultado).toEqual(mockUpdated);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/jogos/1',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify(editPayload),
      }),
    );
  });

  it('deve eliminar um jogo com deleteJogo', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Jogo eliminado com sucesso' }),
    } as Response);

    const resultado = await service.deleteJogo(1);
    expect(resultado).toEqual({ message: 'Jogo eliminado com sucesso' });
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/jogos/1',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });
});
