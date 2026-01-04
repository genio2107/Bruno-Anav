
import { GoogleGenAI, Type } from "@google/genai";
import { ReportImage, TechnicalReport, ReportPrompt } from "../types";

export const generateReport = async (
  images: ReportImage[],
  systemInstruction: string
): Promise<TechnicalReport> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const imageParts = images.map(img => ({
    inlineData: {
      data: img.base64,
      mimeType: img.mimeType
    }
  }));

  const location = images.find(img => img.location)?.location;

  try {
    const response = await ai.models.generateContent({
      // Switched to gemini-3-flash-preview for better reliability on mobile uploads
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          ...imageParts,
          { text: `Analizza queste immagini e genera una relazione tecnica strutturata in formato JSON. 
                   Se sono presenti metadati di posizione, includi una descrizione dell'ubicazione.
                   Ubicazione rilevata (se disponibile): ${location ? `${location.latitude}, ${location.longitude}` : 'Non disponibile'}` }
        ]
      },
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        // Use Google Maps grounding to enrich the report with place info if location is known
        tools: location ? [{ googleMaps: {} }] : undefined,
        toolConfig: location ? {
          retrievalConfig: {
            latLng: {
              latitude: location.latitude,
              longitude: location.longitude
            }
          }
        } : undefined,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            date: { type: Type.STRING },
            summary: { type: Type.STRING },
            locationInfo: { type: Type.STRING, description: "Descrizione testuale dell'indirizzo o zona dell'ispezione" },
            sections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  heading: { type: Type.STRING },
                  content: { type: Type.STRING }
                },
                required: ["heading", "content"]
              }
            },
            conclusions: { type: Type.STRING },
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["title", "date", "summary", "sections", "conclusions", "recommendations"]
        }
      }
    });

    if (!response.text) {
      throw new Error("L'IA non ha restituito testo. Potrebbe esserci un filtro di sicurezza sulle immagini.");
    }

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

/**
 * Chatbot service to help user create or modify a prompt
 */
export const generateCustomPrompt = async (
  userInput: string,
  existingPrompt?: ReportPrompt
): Promise<Partial<ReportPrompt>> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const promptMessage = existingPrompt 
    ? `L'utente vuole modificare questo prompt esistente: "${existingPrompt.title} - ${existingPrompt.systemInstruction}". 
       Richiesta di modifica: "${userInput}". Genera un nuovo Titolo, Descrizione breve e System Instruction tecnica.`
    : `L'utente vuole creare un nuovo tipo di relazione tecnica. Descrizione dell'utente: "${userInput}". 
       Genera un Titolo professionale, una Descrizione breve e una System Instruction dettagliata per un modello IA che dovrà analizzare foto e scrivere quel tipo di relazione.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: promptMessage,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            systemInstruction: { type: Type.STRING }
          },
          required: ["title", "description", "systemInstruction"]
        }
      }
    });

    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error("Gemini Chat Prompt Error:", error);
    throw error;
  }
};
