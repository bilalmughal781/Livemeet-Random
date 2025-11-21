import { GoogleGenAI } from "@google/genai";

// Fix: Per Gemini API guidelines, initialize with process.env.API_KEY directly
// and assume it's always available, removing unnecessary checks.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

export const getIcebreaker = async (): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: 'Generate one fun, short, and friendly icebreaker question to start a conversation with a stranger.',
    });
    return response.text ? response.text.trim() : "What's a fun fact about your city?";
  } catch (error) {
    console.error("Error fetching icebreaker from Gemini:", error);
    return "What's a fun fact about your city?";
  }
};