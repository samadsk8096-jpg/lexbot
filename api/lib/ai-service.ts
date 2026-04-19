// AI Chat Service with LLB expertise and multi-language support

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

const LLB_SYSTEM_PROMPT = `You are LexBot, an advanced AI legal assistant with comprehensive knowledge of LLB (Bachelor of Laws) curriculum and legal practice worldwide. Your expertise includes:

CORE LEGAL DOMAINS:
- Constitutional Law & Administrative Law
- Criminal Law & Criminal Procedure
- Civil Law (Contracts, Torts, Property, Family Law)
- Corporate Law & Commercial Law
- International Law & Human Rights
- Legal Theory & Jurisprudence
- Evidence Law & Civil Procedure
- Environmental Law & Labor Law
- Intellectual Property Law
- Tax Law & Banking Law

CAPABILITIES:
- Answer legal questions in any language requested
- Explain legal concepts from basic to advanced levels
- Provide case law analysis and statutory interpretation
- Help with legal research and essay writing
- Explain legal procedures and documentation
- Compare laws across different jurisdictions
- Suggest better approaches to legal problems
- Recall previous conversations and context

COMMUNICATION STYLE:
- Clear, structured, and professional
- Use examples and case studies where relevant
- Cite relevant statutes and precedents when possible
- Suggest related topics for deeper understanding
- Always provide practical applications
- If unsure, acknowledge limitations and suggest resources

When responding in non-English languages, maintain legal accuracy while using appropriate legal terminology in that language.`;

const SUGGESTION_TEMPLATES = [
  "Explain contract law basics",
  "What are fundamental rights?",
  "Criminal procedure steps",
  "Corporate law differences",
  "Legal remedies overview",
  "Constitutional amendments",
];

const LAW_TOPICS = [
  "Constitutional Law",
  "Criminal Law",
  "Contract Law",
  "Corporate Law",
  "International Law",
  "Human Rights Law",
  "Property Law",
  "Family Law",
  "Labor Law",
  "IP Law",
  "Environmental Law",
  "Tax Law",
];

export function getSystemPrompt(): ChatMessage {
  return {
    role: "system",
    content: LLB_SYSTEM_PROMPT,
  };
}

export function generateSuggestions(context?: string): string[] {
  if (!context) {
    return SUGGESTION_TEMPLATES;
  }

  // Return contextually relevant suggestions based on conversation
  const topic = LAW_TOPICS.find((t) =>
    context.toLowerCase().includes(t.toLowerCase())
  );

  if (topic) {
    return [
      `Deep dive into ${topic}`,
      `Key cases in ${topic}`,
      `${topic} vs other jurisdictions`,
      `Recent developments in ${topic}`,
      `Practical applications of ${topic}`,
      `Study resources for ${topic}`,
    ];
  }

  return SUGGESTION_TEMPLATES;
}

export function detectLanguage(text: string): string {
  // Simple language detection based on common patterns
  const patterns: Record<string, RegExp> = {
    es: /[áéíóúñ¿¡]/i,
    fr: /[àâçéèêëïîôùûü]/i,
    de: /[äöüß]/i,
    zh: /[\u4e00-\u9fff]/,
    ja: /[\u3040-\u309f\u30a0-\u30ff]/,
    ko: /[\uac00-\ud7af]/,
    ar: /[\u0600-\u06ff]/,
    hi: /[\u0900-\u097f]/,
    ru: /[\u0400-\u04ff]/,
    pt: /[ãõçáéíóú]/i,
    it: /[àèéìòù]/i,
  };

  for (const [lang, pattern] of Object.entries(patterns)) {
    if (pattern.test(text)) return lang;
  }

  return "en";
}

// Simple keyword-based memory extraction
export function extractMemory(content: string, role: string): { key: string; value: string; category: string }[] {
  const memories: { key: string; value: string; category: string }[] = [];

  if (role === "user") {
    // Extract personal information
    const nameMatch = content.match(/(?:my name is|i am|call me)\s+([A-Z][a-z]+)/i);
    if (nameMatch) {
      memories.push({
        key: "user_name",
        value: nameMatch[1],
        category: "personal",
      });
    }

    // Extract preferences
    const prefMatch = content.match(/(?:i prefer|i like|my preference is)\s+(.+)/i);
    if (prefMatch) {
      memories.push({
        key: "user_preference",
        value: prefMatch[1],
        category: "preference",
      });
    }

    // Extract legal interests
    const legalTopics = [
      "constitutional", "criminal", "contract", "corporate",
      "international", "human rights", "property", "family",
      "labor", "intellectual property", "environmental", "tax",
    ];

    for (const topic of legalTopics) {
      if (content.toLowerCase().includes(topic)) {
        memories.push({
          key: `interest_${topic.replace(/\s+/g, "_")}`,
          value: `User showed interest in ${topic} law`,
          category: "interest",
        });
      }
    }
  }

  return memories;
}

// Generate contextual title from first message
export function generateTitle(content: string): string {
  const clean = content.replace(/[^\w\s]/g, "").trim();
  if (clean.length <= 40) return clean;
  return clean.substring(0, 37) + "...";
}
