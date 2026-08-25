import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class UtilizadorService {
  private apiUrl = 'http://localhost:8000/api/v1/utilizadores';

  private getHeaders() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  async getUtilizadores(): Promise<any[]> {
    const response = await fetch(this.apiUrl, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao carregar utilizadores.');
    }
    return data;
  }

  async createUtilizador(payload: any): Promise<any> {
    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao criar utilizador.');
    }
    return data;
  }

  async updateUtilizador(id: number, payload: any): Promise<any> {
    const response = await fetch(`${this.apiUrl}/${id}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao atualizar utilizador.');
    }
    return data;
  }

  async updateUtilizadorRole(id: number, role: string): Promise<any> {
    return this.updateUtilizador(id, { role });
  }

  async deleteUtilizador(id: number, password: string): Promise<any> {
    const response = await fetch(`${this.apiUrl}/${id}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
      body: JSON.stringify({ password }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao eliminar utilizador.');
    }
    return data;
  }
}
