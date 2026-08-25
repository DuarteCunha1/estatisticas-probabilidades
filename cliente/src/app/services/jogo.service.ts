import { Injectable } from '@angular/core';

export interface Jogo {
  id: number;
  data_jogo: string;
  epoca_id: number;
  pais_id: number;
  campeonato_id: number;
  equipa1_id: number;
  equipa2_id: number;
  gtr1: number;
  gtr2: number;
  gint1: number;
  gint2: number;
  epoca?: {
    id: number;
    epoca: string;
  };
  pais?: {
    id: number;
    pais: string;
  };
  campeonato?: {
    id: number;
    campeonato: string;
  };
  equipa1?: {
    id: number;
    equipa: string;
  };
  equipa2?: {
    id: number;
    equipa: string;
  };
}

export interface CreateJogoPayload {
  data_jogo: string;
  epoca_id: number;
  pais_id: number;
  campeonato_id: number;
  equipa1_id: number;
  equipa2_id: number;
  gtr1: number;
  gtr2: number;
  gint1: number;
  gint2: number;
}

@Injectable({
  providedIn: 'root',
})
export class JogoService {
  private apiUrl = 'http://localhost:8000/api/v1/jogos';

  private getHeaders() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  async getJogos(): Promise<Jogo[]> {
    const response = await fetch(this.apiUrl, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao carregar jogos.');
    }
    return data;
  }

  async createJogo(payload: CreateJogoPayload): Promise<Jogo> {
    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao registar jogo.');
    }
    return data;
  }

  async updateJogo(id: number, payload: CreateJogoPayload): Promise<Jogo> {
    const response = await fetch(`${this.apiUrl}/${id}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao atualizar jogo.');
    }
    return data;
  }

  async deleteJogo(id: number): Promise<{ message: string }> {
    const response = await fetch(`${this.apiUrl}/${id}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao eliminar jogo.');
    }
    return data;
  }

  async getResultados(campeonatoId?: number, epocaId?: number): Promise<Jogo[]> {
    const params = new URLSearchParams();
    if (campeonatoId) params.append('campeonato_id', campeonatoId.toString());
    if (epocaId) params.append('epoca_id', epocaId.toString());

    const url = `${this.apiUrl}/resultados${params.toString() ? `?${params.toString()}` : ''}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao carregar resultados de jogos.');
    }
    return data;
  }
}
