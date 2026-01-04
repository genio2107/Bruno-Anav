
import { ReportPrompt } from './types';

export const REPORT_PROMPTS: ReportPrompt[] = [
  {
    id: 'structural',
    title: 'Ispezione Strutturale',
    description: 'Analisi di crepe, cedimenti e integrità degli edifici.',
    icon: '🏗️',
    systemInstruction: "Sei un ingegnere strutturista esperto. Analizza le foto fornite e redigi una relazione tecnica dettagliata che includa: Stato dei luoghi, Analisi dei difetti visibili, Valutazione del rischio e Interventi consigliati. Usa un tono formale e tecnico."
  },
  {
    id: 'electrical',
    title: 'Audit Elettrico',
    description: 'Verifica quadri elettrici, cablaggi e conformità impianti.',
    icon: '⚡',
    systemInstruction: "Sei un perito elettrotecnico. Analizza le immagini degli impianti elettrici, identificando componenti, eventuali segni di usura, surriscaldamento o non conformità alle norme CEI. Redigi una relazione tecnica con sezioni su: Descrizione componenti, Anomalie riscontrate e Grado di urgenza manutentiva."
  },
  {
    id: 'insurance',
    title: 'Perizia Assicurativa',
    description: 'Documentazione danni per sinistri o richieste risarcimento.',
    icon: '📋',
    systemInstruction: "Sei un perito assicurativo. Documenta in modo oggettivo i danni visibili nelle foto. La relazione deve descrivere la natura del danno, la presunta causa (se deducibile) e una stima qualitativa dell'entità del danno per fini risarcitori."
  },
  {
    id: 'real-estate',
    title: 'Valutazione Immobiliare',
    description: 'Stato di conservazione e finiture per compravendita.',
    icon: '🏠',
    systemInstruction: "Sei un consulente immobiliare esperto in valutazioni. Analizza le foto dell'immobile valutando lo stato di manutenzione interna, la qualità delle finiture e lo stato degli infissi. Fornisci un riepilogo tecnico sullo stato conservativo generale."
  },
  {
    id: 'safety',
    title: 'Sicurezza sul Lavoro',
    description: 'Identificazione rischi e violazioni in cantiere o ufficio.',
    icon: '🦺',
    systemInstruction: "Sei un RSPP (Responsabile Servizio Prevenzione e Protezione). Analizza le foto cercando situazioni di pericolo, mancanza di DPI o violazioni del D.Lgs 81/08. La relazione deve essere chiara nell'evidenziare le criticità e le azioni correttive immediate."
  }
];
