import { Injectable } from '@angular/core';

export interface Epoca {
  id: number;
  epoca: string;
}

@Injectable({
  providedIn: 'root',
})
export class EpocaService {
  private apiUrl = 'http://localhost:8000/api/v1/epocas';

  private getHeaders() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  async getEpocas(): Promise<Epoca[]> {
    const response = await fetch(this.apiUrl, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao carregar épocas.');
    }
    return data;
  }

  async createEpoca(epoca: string): Promise<Epoca> {
    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ epoca }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao criar época.');
    }
    return data;
  }

  async updateEpoca(id: number, epoca: string): Promise<Epoca> {
    const response = await fetch(`${this.apiUrl}/${id}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ epoca }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao atualizar época.');
    }
    return data;
  }

  async deleteEpoca(id: number): Promise<{ message: string }> {
    const response = await fetch(`${this.apiUrl}/${id}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao eliminar época.');
    }
    return data;
  }
}
