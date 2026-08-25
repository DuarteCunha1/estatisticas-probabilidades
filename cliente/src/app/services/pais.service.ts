import { Injectable } from '@angular/core';

export interface Pais {
  id: number;
  pais: string;
}

@Injectable({
  providedIn: 'root',
})
export class PaisService {
  private apiUrl = 'http://localhost:8000/api/v1/paises';

  private getHeaders() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  async getPaises(): Promise<Pais[]> {
    const response = await fetch(this.apiUrl, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao carregar países.');
    }
    return data;
  }

  async createPais(pais: string): Promise<Pais> {
    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ pais }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao criar país.');
    }
    return data;
  }

  async updatePais(id: number, pais: string): Promise<Pais> {
    const response = await fetch(`${this.apiUrl}/${id}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ pais }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao atualizar país.');
    }
    return data;
  }

  async deletePais(id: number): Promise<{ message: string }> {
    const response = await fetch(`${this.apiUrl}/${id}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao eliminar país.');
    }
    return data;
  }
}
