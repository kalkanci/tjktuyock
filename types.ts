export type RaceStatus = 'PENDING' | 'RUNNING' | 'FINISHED';

export interface BetSuggestion {
  type: 'GANYAN' | 'İKİLİ' | 'SIRALI İKİLİ' | 'ÇİFTE' | 'PLASE' | 'ÜÇLÜ BAHİS' | 'PLASE İKİLİ' | 'TABELA BAHİS';
  combination: string;
  confidence: number;
}

export interface Runner {
  horse_no: number;
  horse_name: string;
  is_banko: boolean;
  is_surprise: boolean;
  confidence: number;
  reason: string;
}

export interface Race {
  city: string;
  race_no: number;
  time: string;
  status: RaceStatus;
  runners: Runner[];
  actual_winner_no?: number;
  result_summary?: string;
  success_rate?: 'HIT' | 'MISS' | 'CLOSE';
  bets: BetSuggestion[];
  sources?: string[];
}

export interface Prediction {
  race_no: number;
  city: string;
  horse_name: string;
  type: string;
  confidence: number;
  reason: string;
  sources: string[];
}

export interface AgentLog {
  id: number;
  message: string;
  timestamp: string;
  type: 'info' | 'success' | 'warning';
}

export type FilterType = 'TÜMÜ' | 'BANKO' | 'SÜRPRİZ';

export interface AppErrorInfo {
  title: string;
  message: string;
  hint?: string;
  raw?: string;
  isQuota?: boolean;
}
