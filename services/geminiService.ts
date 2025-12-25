import { GoogleGenAI } from "@google/genai";

/* Always use the required initialization pattern without fallbacks */
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getBossTaunt = async (level: number): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are the evil commander of a space fleet in an arcade shooter game.
                 The player has reached level ${level}. 
                 Write a very short (max 15 words) and funny/aggressive taunt in Chinese (Traditional). 
                 The taunt should sound like a retro game villain.`,
      config: {
        temperature: 0.8,
        /* Fix: When maxOutputTokens is used for Gemini 3 series models, a thinkingBudget must also be specified */
        maxOutputTokens: 100,
        thinkingConfig: { thinkingBudget: 50 }
      },
    });
    return response.text.trim() || "準備受死吧，人類！";
  } catch (error) {
    console.error("Gemini Taunt Error:", error);
    return "你是逃不掉的！";
  }
};

export const getGameOverMessage = async (score: number): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Player lost the game with a score of ${score}. 
                 Give a short mock or encouraging remark in Chinese (Traditional) (max 10 words).`,
      config: {
        temperature: 0.9,
      },
    });
    return response.text.trim() || "輸了吧？再來一次！";
  } catch (error) {
    return "再接再厲！";
  }
};