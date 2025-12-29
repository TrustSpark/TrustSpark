import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

interface ModerationResult {
  isClean: boolean;
  cleanedText: string;
  flagged: boolean;
  reason?: string;
}

const BANNED_WORDS = ["spam", "scam", "inappropriate", "hate", "abuse", "violence"];

export async function moderateMessage(text: string): Promise<ModerationResult> {
  console.log("[MODERATION] Checking message:", text);
  
  const lowerText = text.toLowerCase();
  for (const word of BANNED_WORDS) {
    if (lowerText.includes(word)) {
      console.log("[MODERATION] Banned word detected:", word);
      return {
        isClean: false,
        cleanedText: text.replace(new RegExp(word, "gi"), "***"),
        flagged: true,
        reason: `Contains banned word: ${word}`
      };
    }
  }
  
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_completion_tokens: 100,
      messages: [
        {
          role: "system",
          content: "You are a content moderator. Analyze the following message and respond with JSON: {\"safe\": boolean, \"reason\": string or null}. Flag messages containing harassment, hate speech, explicit content, spam, or threats."
        },
        {
          role: "user",
          content: text
        }
      ],
      response_format: { type: "json_object" }
    });

    const content = response.choices[0]?.message?.content;
    if (content) {
      const result = JSON.parse(content);
      console.log("[MODERATION] AI result:", result);
      
      if (!result.safe) {
        return {
          isClean: false,
          cleanedText: "[Message removed by moderation]",
          flagged: true,
          reason: result.reason || "Flagged by AI moderation"
        };
      }
    }
  } catch (err: any) {
    console.error("[MODERATION] AI check failed, using fallback:", err.message);
  }
  
  console.log("[MODERATION] Message approved");
  return {
    isClean: true,
    cleanedText: text,
    flagged: false
  };
}
