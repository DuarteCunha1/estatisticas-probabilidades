import { Injectable } from '@angular/core';

export interface Equipa {
  id: number;
  equipa: string;
  campeonato_id: number;
  ativo?: boolean;
  campeonato?: {
    id: number;
    campeonato: string;
    pais_id: number;
    pais_nome?: string;
  };
}

@Injectable({
  providedIn: 'root',
})
export class EquipaService {
  private apiUrl = 'http://localhost:8000/api/v1/equipas';

  private getHeaders() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  async getEquipas(): Promise<Equipa[]> {
    const response = await fetch(this.apiUrl, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao carregar equipas.');
    }
    return data;
  }

  async createEquipa(
    equipa: string,
    campeonato_id: number,
    ativo: boolean = true,
  ): Promise<Equipa> {
    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ equipa, campeonato_id, ativo }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao criar equipa.');
    }
    return data;
  }

  async updateEquipa(
    id: number,
    equipa: string,
    campeonato_id: number,
    ativo?: boolean,
  ): Promise<Equipa> {
    const response = await fetch(`${this.apiUrl}/${id}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ equipa, campeonato_id, ativo }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao atualizar equipa.');
    }
    return data;
  }

  async deleteEquipa(id: number): Promise<{ message: string }> {
    const response = await fetch(`${this.apiUrl}/${id}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao eliminar equipa.');
    }
    return data;
  }
}
