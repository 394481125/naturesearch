export interface Article {
  id: string;
  title: string;
  authors: string[];
  pubDate: string;
  type: string;
  isOpenAccess: boolean;
  abstract: string;
  url: string;
  journal: string;
}

export interface CrawlStatus {
  state: 'idle' | 'validating' | 'crawling' | 'completed' | 'error';
  message: string;
  progress: number; // 0 to 100
  totalArticles: number;
  totalPages: number;
  currentPage: number;
}

export interface SearchConfig {
  baseUrl: string;
  year: string;
}

export interface VisibleFields {
  title: boolean;
  authors: boolean;
  abstract: boolean;
  date: boolean;
  journal: boolean;
  type: boolean;
  oaStatus: boolean;
  links: boolean;
}

export enum JournalPreset {
  NATURE = 'https://www.nature.com/nature/research-articles',
  MACHINE_INTEL = 'https://www.nature.com/natmachintell/research-articles',
  COMP_SCIENCE = 'https://www.nature.com/natcomputsci/research-articles',
  BIOMED = 'https://www.nature.com/natbiomedeng/research-articles',
  NEURO = 'https://www.nature.com/natneuro/research-articles',
  METHODS = 'https://www.nature.com/nmeth/research-articles',
  BIOTECH = 'https://www.nature.com/nbt/research-articles',
  MEDICINE = 'https://www.nature.com/nm/research-articles',
  GENETICS = 'https://www.nature.com/ng/research-articles',
}