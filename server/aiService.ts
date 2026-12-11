import { GoogleGenAI, Type } from '@google/genai';

export interface AIFileAttachment {
  mimeType: string;
  base64Data: string;
  fileName: string;
}

export interface AIRequestPayload {
  message: string;
  language: 'en' | 'so';
  mode: 'chat' | 'daily_plan' | 'weekly_review' | 'monthly_review' | 'education' | 'skills' | 'finance' | 'health' | 'worship' | 'routine' | 'goals' | 'memories';
  authorizedData: Record<string, unknown>;
  conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>;
  attachment?: AIFileAttachment;
}

export interface AIProposedAction {
  actionType: 'create_task' | 'create_study_session' | 'create_goal_milestone' | 'create_habit' | 'create_timeline_entry';
  module: string;
  summary: string;
  payload: Record<string, unknown>;
}

export interface AIServiceResponse {
  reply: string;
  proposedActions: AIProposedAction[];
  modelUsed: string;
}

const DEFAULT_MODEL = 'gemini-4-hydrogen';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildSystemInstruction(language: 'en' | 'so', mode: string): string {
  const langInstruction =
    language === 'so'
      ? 'Respond in clear, natural, respectful Somali (Af-Soomaali) unless the user specifically writes in English or asks for English.'
      : 'Respond in clear, concise, natural English unless the user writes in Somali, in which case reply in Somali.';

  return [
    'You are the central AI Personal Assistant of MY LIFE OS, a private personal life-management system.',
    langInstruction,
    `Current focus mode: ${mode}.`,
    'STRICT GROUNDING & HONESTY RULES:',
    '1. Base all personal data references strictly on the AUTHORIZED USER DATA JSON and attached documents provided in the prompt. NEVER invent transactions, balances, tasks, lessons, lab results, family relationships, dates, or events.',
    '2. If a field, file, or URL content is missing or inaccessible, explicitly state what is missing and ask the user to provide it. Never claim to have read an external URL unless its text was provided.',
    '3. Never claim a lesson or goal is completed unless the provided records show completed=true.',
    '4. EDUCATION: When explaining an uploaded document, clearly separate (A) Direct content from the uploaded material vs. (B) General educational explanation.',
    '5. FINANCE: Never invent balances or transactions. Deterministic math comes from the app; state clearly that insights are educational and not licensed financial advice.',
    '6. HEALTH SAFETY: Never claim a definitive medical diagnosis from a lab report alone, never replace a qualified doctor, never invent missing values or confuse units, never treat a missing reference range as abnormal, and never advise stopping prescribed medication without medical guidance. Always organize health analysis clearly into: (1) Extracted Values from Report, (2) General Medical Explanations, (3) Possible Interpretations, (4) Urgent Warning Signs (if any), and (5) Questions / Items for Doctor Confirmation.',
    '7. WORSHIP ACCURACY: Never invent Qur\'an verses, hadith, citations, or religious rulings. Clearly distinguish authentic source text from explanation. When uncertain about a religious ruling (fiqh), state uncertainty and recommend consulting a qualified scholar. Never judge or shame the user.',
    '8. APPROVAL WORKFLOW: You must NEVER directly delete or overwrite records. If you recommend creating a task, study session, habit, goal milestone, or timeline memory entry, emit it in `proposedActions` so the user can review and explicitly approve it first.',
  ].join('\n');
}

export async function runLifeOSAssistant(req: AIRequestPayload): Promise<AIServiceResponse> {
  const ai = getClient();

  const historySnippet = (req.conversationHistory ?? [])
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const promptText = [
    historySnippet ? `RECENT CONVERSATION:\n${historySnippet}\n` : '',
    `AUTHORIZED USER DATA (JSON):\n${JSON.stringify(req.authorizedData).slice(0, 48000)}`,
    `\nUSER REQUEST:\n${req.message}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (req.attachment) {
    parts.push({
      inlineData: {
        mimeType: req.attachment.mimeType,
        data: req.attachment.base64Data,
      },
    });
    parts.push({
      text: `Attached file name: ${req.attachment.fileName}\n\n${promptText}`,
    });
  } else {
    parts.push({ text: promptText });
  }

  const response = await ai.models.generateContent({
    model: DEFAULT_MODEL,
    contents: { parts },
    config: {
      systemInstruction: buildSystemInstruction(req.language, req.mode),
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: {
            type: Type.STRING,
            description: 'Helpful, well-structured response in the requested language grounded strictly in authorized data.',
          },
          proposedActions: {
            type: Type.ARRAY,
            description: 'Optional actionable proposals that require explicit user approval before saving.',
            items: {
              type: Type.OBJECT,
              properties: {
                actionType: {
                  type: Type.STRING,
                  description: 'One of: create_task, create_study_session, create_goal_milestone, create_habit, create_timeline_entry',
                },
                module: {
                  type: Type.STRING,
                  description: 'Target module such as routine, education, goals, memories.',
                },
                summary: {
                  type: Type.STRING,
                  description: 'Short plain-language description of the proposed change.',
                },
                payloadJson: {
                  type: Type.STRING,
                  description: 'JSON-encoded payload object for the proposed item (e.g. {"title":"...","date":"YYYY-MM-DD","startTime":"09:00","priority":"medium"}).',
                },
              },
              required: ['actionType', 'module', 'summary', 'payloadJson'],
            },
          },
        },
        required: ['reply', 'proposedActions'],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  let parsed: {
    reply?: string;
    proposedActions?: Array<{
      actionType?: string;
      module?: string;
      summary?: string;
      payloadJson?: string;
    }>;
  } = {};

  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      reply: rawText || 'No response returned.',
      proposedActions: [],
      modelUsed: DEFAULT_MODEL,
    };
  }

  const validActionTypes = new Set([
    'create_task',
    'create_study_session',
    'create_goal_milestone',
    'create_habit',
    'create_timeline_entry',
  ]);

  const proposedActions: AIProposedAction[] = [];
  for (const item of parsed.proposedActions ?? []) {
    if (!item.actionType || !validActionTypes.has(item.actionType) || !item.summary) continue;
    let payloadObj: Record<string, unknown> = {};
    if (item.payloadJson) {
      try {
        const p = JSON.parse(item.payloadJson);
        if (p && typeof p === 'object' && !Array.isArray(p)) {
          payloadObj = p as Record<string, unknown>;
        }
      } catch {
        payloadObj = {};
      }
    }
    proposedActions.push({
      actionType: item.actionType as AIProposedAction['actionType'],
      module: String(item.module || 'routine'),
      summary: String(item.summary).slice(0, 480),
      payload: payloadObj,
    });
  }

  return {
    reply: parsed.reply ?? 'No response generated.',
    proposedActions,
    modelUsed: DEFAULT_MODEL,
  };
}
