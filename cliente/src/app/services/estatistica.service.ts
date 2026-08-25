import { Injectable } from '@angular/core';

export interface TotaisGolos {
  marcados: number;
  sofridos: number;
}

export interface BlocoEstatistica {
  TR: TotaisGolos;
  INT: TotaisGolos;
  '2P': TotaisGolos;
}

export interface RespostaEstatisticasGolos {
  campeonato: BlocoEstatistica;
  equipa1: BlocoEstatistica;
  equipa2: BlocoEstatistica;
}

@Injectable({
  providedIn: 'root',
})
export class EstatisticaService {
  private apiUrl = 'http://localhost:8000/api/v1/estatisticas/golos';
  private analiseUrl = 'http://localhost:8000/api/v1/analise/mercado';

  private getHeaders() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  async getEstatisticasGolos(
    epocaId: number,
    campeonatoId: number,
    equipa1Id: number,
    equipa2Id: number,
  ): Promise<RespostaEstatisticasGolos> {
    const url = `${this.apiUrl}?epoca_id=${epocaId}&campeonato_id=${campeonatoId}&equipa1_id=${equipa1Id}&equipa2_id=${equipa2Id}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao carregar estatísticas de golos.');
    }
    return data;
  }

  async getAnaliseMercado(
    epocaId: number,
    campeonatoId: number,
    equipa1Id: number,
    equipa2Id: number,
  ): Promise<any> {
    const url = `${this.analiseUrl}?epoca_id=${epocaId}&campeonato_id=${campeonatoId}&equipa1_id=${equipa1Id}&equipa2_id=${equipa2Id}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erro ao carregar análise de mercado.');
    }
    return data;
  }
}
