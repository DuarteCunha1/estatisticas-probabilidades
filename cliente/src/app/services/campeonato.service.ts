import { Injectable } from '@angular/core';
import { Pais } from './pais.service';

export interface Campeonato {
  id: number;
  campeonato: string;
  pais_id: number;
  pais?: Pais;
}

export interface ClassificacaoItem {
  team_name: string;
  pontos: number;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  golos_marcados: number;
  golos_sofridos: number;
}

@Injectable({
  providedIn: 'root',
})
export class CampeonatoService {
  private apiUrl = 'http://localhost:8000/api/v1/campeonatos';

  private getHeaders() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  async getCampeonatos(): Promise<Campeonato[]> {
    const response = await fetch(this.apiUrl, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao carregar campeonatos.');
    }
    return data;
  }

  async createCampeonato(campeonato: string, pais_id: number): Promise<Campeonato> {
    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ campeonato, pais_id }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao criar campeonato.');
    }
    return data;
  }

  async updateCampeonato(id: number, campeonato: string, pais_id: number): Promise<Campeonato> {
    const response = await fetch(`${this.apiUrl}/${id}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ campeonato, pais_id }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao atualizar campeonato.');
    }
    return data;
  }

  async deleteCampeonato(id: number): Promise<{ message: string }> {
    const response = await fetch(`${this.apiUrl}/${id}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao eliminar campeonato.');
    }
    return data;
  }

  async getClassificacao(campeonatoId: number): Promise<ClassificacaoItem[]> {
    const response = await fetch(`${this.apiUrl}/${campeonatoId}/classificacao`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao obter classificação do campeonato.');
    }
    return data;
  }
}
