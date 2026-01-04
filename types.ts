
export interface ReportPrompt {
  id: string;
  title: string;
  description: string;
  icon: string;
  systemInstruction: string;
  isCustom?: boolean;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface ReportImage {
  id: string;
  url: string;
  base64: string;
  mimeType: string;
  location?: LocationData;
}

export interface TechnicalReport {
  title: string;
  date: string;
  summary: string;
  locationInfo?: string;
  sections: {
    heading: string;
    content: string;
  }[];
  conclusions: string;
  recommendations: string[];
}

export type AppStep = 'upload' | 'prompt' | 'generating' | 'review';
