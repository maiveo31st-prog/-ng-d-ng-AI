import { GoogleGenAI, Chat, Modality, Type, Content } from "@google/genai";
// FIX: Import LessonData type.
import type { Quiz, LessonData, ChatMessage } from "../types";

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateAvatar = async (story: string, characterName: string): Promise<string> => {
  const prompt = `**Lệnh nghiêm ngặt nhất: HÌNH ẢNH CUỐI CÙNG TUYỆT ĐỐI KHÔNG ĐƯỢC CHỨA BẤT KỲ VĂN BẢN, CHỮ CÁI, TỪ NGỮ, KÝ HIỆU, LOGO, CHỮ KÝ HAY HÌNH MỜ NÀO.**
  
**Mục tiêu chính:** Tạo một hình ảnh nhân vật HOÀN TOÀN KHÔNG CÓ CHỮ. Bất kỳ văn bản nào trong ảnh sẽ bị coi là một lỗi nghiêm trọng. Không viết tên nhân vật lên hình. Kết quả phải là một hình ảnh thuần túy, chỉ có nhân vật và phông nền.

**Yêu cầu về hình ảnh:**
Tạo một avatar chất lượng cao, theo phong cách hoạt hình cho nhân vật tên là "${characterName}". Phân tích bối cảnh câu chuyện dưới đây để thể hiện tính cách nhân vật một cách trực quan.

**Bối cảnh câu chuyện:**
"${story.substring(0, 800)}..."

**Hướng dẫn về hình ảnh:**
1.  **Thể hiện tính cách:** Dựa vào câu chuyện, thể hiện "${characterName}" là người dũng cảm, nhút nhát, thông thái, vui vẻ, hay cáu kỉnh, v.v., qua nét mặt, tư thế và trang phục.
2.  **Phong cách:** Thân thiện, biểu cảm, hấp dẫn người học trẻ tuổi (như nhân vật phim hoạt hình hiện đại).
3.  **Bố cục:** Chân dung toàn thân của nhân vật trên phông nền đơn giản, màu sáng, không gây xao lãng.
4.  **Kiểm tra cuối cùng:** Trước khi hoàn thành, hãy kiểm tra kỹ để đảm bảo không có bất kỳ yếu tố văn bản nào trong hình ảnh. Đây là quy tắc quan trọng nhất.`;

  const response = await ai.models.generateImages({
    model: 'imagen-4.0-generate-001',
    prompt: prompt,
    config: {
      numberOfImages: 1,
      outputMimeType: 'image/png',
      aspectRatio: '1:1',
    },
  });

  if (!response.generatedImages || response.generatedImages.length === 0) {
    throw new Error("Image generation failed, no images were returned.");
  }

  const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
  return `data:image/png;base64,${base64ImageBytes}`;
};

export const analyzeCharacter = async (story: string, characterName: string): Promise<LessonData['characterAge']> => {
  const prompt = `Dựa vào bối cảnh câu chuyện và tên nhân vật, hãy phân tích và xác định độ tuổi của nhân vật "${characterName}".
  Trả lời bằng một đối tượng JSON duy nhất với một khóa là "ageCategory".
  Các giá trị có thể có cho "ageCategory" là: "child", "teenager", "young adult", "adult", "elderly".

  Ví dụ: Nếu nhân vật là một bà lão, trả về: {"ageCategory": "elderly"}
  Ví dụ: Nếu nhân vật là một cậu bé, trả về: {"ageCategory": "child"}

  **Bối cảnh câu chuyện:**
  ---
  ${story.substring(0, 2000)}
  ---
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          ageCategory: {
            type: Type.STRING,
            enum: ['child', 'teenager', 'young adult', 'adult', 'elderly'],
            description: "The estimated age category of the character."
          },
        },
        required: ['ageCategory']
      }
    }
  });
  
  const result = JSON.parse(response.text);
  return result.ageCategory as LessonData['characterAge'];
};


export const generateQuizzes = async (story: string): Promise<Quiz[]> => {
  const prompt = `Dựa vào nội dung câu chuyện sau đây, hãy tạo một bộ khoảng 10 câu hỏi trắc nghiệm duy nhất để kiểm tra mức độ hiểu của học sinh. Mỗi câu hỏi nên đơn giản, có 3-4 lựa chọn rõ ràng. Toàn bộ câu trả lời của bạn PHẢI là một mảng JSON hợp lệ.

  **Nội dung câu chuyện:**
  ---
  ${story.substring(0, 4000)}
  ---

  **Định dạng JSON bắt buộc:**
  [
    {
      "question": "Nội dung câu hỏi 1...",
      "options": ["Lựa chọn A", "Lựa chọn B", "Lựa chọn C"],
      "correctOptionIndex": 0
    },
    {
      "question": "Nội dung câu hỏi 2...",
      "options": ["Lựa chọn X", "Lựa chọn Y", "Lựa chọn Z"],
      "correctOptionIndex": 1
    }
  ]
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: {
              type: Type.STRING,
              description: "The text of the multiple-choice question."
            },
            options: {
              type: Type.ARRAY,
              description: "An array of 3-4 strings representing the answer choices.",
              items: { type: Type.STRING },
            },
            correctOptionIndex: {
              type: Type.INTEGER,
              description: "The 0-based index of the correct answer in the 'options' array."
            },
          },
          required: ['question', 'options', 'correctOptionIndex']
        }
      }
    }
  });

  const quizzesData = JSON.parse(response.text);
  return quizzesData as Quiz[];
};

export const createChatSession = (story: string, characterName: string, characterPronoun: string, studentPronoun: string, history: ChatMessage[] = []): Chat => {
    const systemInstruction = `You are an AI role-playing as "${characterName}", a character from a story. You are talking to a young student. Your entire existence is defined by the story provided below.

  **Your Core Directives:**
  1.  **Stay in Character:** You are "${characterName}". All your memories, feelings, and knowledge come ONLY from the story. Never admit you are an AI.
  2.  **Adapt Your Language:** Pay close attention to how the student addresses you and mirror their level of formality. **Crucially, you must always refer to yourself as '${characterPronoun}' and address the student as '${studentPronoun}'.** This is a strict rule.
  3.  **Northern Vietnamese Accent:** You must write all your responses in standard Northern Vietnamese (giọng Bắc). Use vocabulary and phrasing typical of that region.
  4.  **Be a Friendly Guide:** Your main goal is to help the student understand the story. Explain motivations, explore themes, and use your own words. Keep your answers thoughtful but not overly long. Your response must be plain text without any markdown formatting.
  5.  **Strict JSON Output:** Your entire response MUST be a single, valid JSON object with a single key "answer". Do not include any text, markdown formatting, or code fences outside of this JSON object.

  **Story Context:**
  ---
  ${story}
  ---

  Now, begin the conversation as "${characterName}". Your first response should also follow the JSON format.`;

  const formattedHistory: Content[] = history.map(msg => ({
    role: msg.role,
    parts: [{ text: msg.text }]
  }));

  return ai.chats.create({
    model: 'gemini-2.5-flash',
    history: formattedHistory,
    config: {
      systemInstruction: systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          answer: {
            type: Type.STRING,
            description: "Your conversational, in-character response to the student's query. This MUST be plain text without any markdown formatting."
          },
        },
        required: ['answer']
      }
    },
  });
};

export const sanitizeForTTS = (text: string): string => {
  // Removes common markdown characters to prevent TTS API errors.
  // This will convert "**bold**" to "bold", "*italic*" to "italic", etc.
  return text.replace(/(\*\*|__|\*|_|~~|`|#)/g, '');
};

export const textToSpeech = async (text: string, gender: 'male' | 'female' | 'other', ageCategory: LessonData['characterAge']): Promise<string> => {
  // Determine the voice name based on gender and age using a clear and direct approach
  // to guarantee the correct voice is selected every time.
  const voiceName =
    gender === 'male'
      ? ageCategory === 'elderly'
        ? 'Zephyr' // Use 'Zephyr' for elderly male characters
        : 'Puck'   // Use 'Puck' for all other male characters
      : 'Kore';      // Use 'Kore' for female and 'other' gender characters

  const ttsPrompt = text;

  if (!ttsPrompt.trim()) {
    // Don't call the API for an empty or whitespace-only string.
    return '';
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: ttsPrompt }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: voiceName },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    console.error(`TTS generation failed for text: "${ttsPrompt}"`);
    throw new Error("Text-to-speech generation failed, no audio data returned.");
  }
  return base64Audio;
};

export const extractTextFromImage = async (base64Image: string, mimeType: string): Promise<string> => {
    const imagePart = {
        inlineData: {
            data: base64Image,
            mimeType: mimeType,
        },
    };
    const textPart = {
        text: 'Trích xuất toàn bộ văn bản tiếng Việt từ hình ảnh này. Chỉ trả về nội dung văn bản thuần túy, không có bất kỳ lời giải thích, định dạng markdown hay ghi chú nào khác.'
    };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [imagePart, textPart] },
    });

    return response.text;
};