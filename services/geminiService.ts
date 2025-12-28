
import { GoogleGenAI, Type } from "@google/genai";
import { MemeTone } from "../types";

export const generateMemeComment = async (
  imageBase64: string,
  tone: MemeTone
): Promise<string[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const systemInstructions = `
    You are a world-class social media meme commenter. 
    Your job is to look at a screenshot or meme and provide exactly 5 distinct, short, witty, and highly engaging comments.
    
    TONE RULES:
    - Savage: Brutal roasts, no mercy, high burn.
    - Gen-Z: Use slang like 'no cap', 'fr', 'skibidi', 'lowkey', 'ratio', 'rizz', 'cooked', 'pookie', 'aura'.
    - Wholesome: Pure, supportive, "this made my day" energy.
    - Bozo: Act like you're pointing out a "skill issue" or "clown behavior".
    - Academic: Use excessively large words to describe something stupidly simple.
    - Passive-Aggressive: Use emojis like 🙃 and "interesting choice..." vibes.
    - Chill: One or two words max, extremely relaxed.

    Return the comments as a JSON array of strings.
  `;

  const prompt = `Generate 5 different ${tone} comments for this image. Be creative, distinct from each other, and keep each under 15 words.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        {
          parts: [
            { text: systemInstructions },
            { 
              inlineData: { 
                mimeType: "image/jpeg", 
                data: imageBase64.split(',')[1] || imageBase64 
              } 
            },
            { text: prompt }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.STRING,
            description: "A witty meme comment string."
          }
        }
      }
    });

    try {
      const comments = JSON.parse(response.text || "[]");
      if (Array.isArray(comments) && comments.length > 0) {
        return comments;
      }
    } catch (e) {
      console.error("Failed to parse JSON response", e);
    }
    
    return ["AI is feeling a bit shy. Try again!"];
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to generate comments. Ensure your image is clear.");
  }
};
