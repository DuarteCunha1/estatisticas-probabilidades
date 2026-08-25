import { Injectable } from '@angular/core';

export interface HomeDefaultsResponse {
  epoca_id: number | null;
  pais_id: number | null;
  campeonato_id: number | null;
}

@Injectable({
  providedIn: 'root',
})
export class HomeService {
  private apiUrl = 'http://localhost:8000/api/v1/home/defaults';

  async getHomeDefaults(): Promise<HomeDefaultsResponse> {
    const response = await fetch(this.apiUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao carregar configurações por omissão da Homepage.');
    }
    return data;
  }
}
