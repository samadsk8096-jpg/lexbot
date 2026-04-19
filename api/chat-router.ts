import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { conversations, messages, memory } from "@db/schema";
import { eq, desc, like, and } from "drizzle-orm";
import {
  generateSuggestions,
  extractMemory,
  generateTitle,
  detectLanguage,
} from "./lib/ai-service";

// Simple mock AI response generator (replaces external AI API)
function generateMockResponse(userMessage: string): string {
  const lower = userMessage.toLowerCase();

  // Law-specific responses
  if (lower.includes("contract") || lower.includes("agreement")) {
    return `**Contract Law Overview**

A contract is a legally binding agreement between two or more parties that creates mutual obligations. The essential elements include:

1. **Offer** - A clear proposal made by one party
2. **Acceptance** - Unconditional agreement to the terms
3. **Consideration** - Something of value exchanged
4. **Capacity** - Legal ability to enter into a contract
5. **Legality** - Lawful purpose

Key contract types you should know:
- Express vs. Implied contracts
- Executory vs. Executed contracts
- Bilateral vs. Unilateral contracts
- Void, Voidable, and Unenforceable contracts

Would you like me to explain specific types like breach of contract remedies or the parol evidence rule?`;
  }

  if (lower.includes("constitution") || lower.includes("fundamental right")) {
    return `**Constitutional Law & Fundamental Rights**

Constitutional law forms the foundation of a nation's legal system. Key concepts include:

1. **Separation of Powers** - Division among Legislative, Executive, and Judicial branches
2. **Federalism** - Distribution of power between central and regional governments
3. **Fundamental Rights** - Basic human rights guaranteed to all citizens:
   - Right to Equality
   - Right to Freedom of Speech
   - Right against Exploitation
   - Right to Freedom of Religion
   - Cultural and Educational Rights
   - Right to Constitutional Remedies

4. **Judicial Review** - Power of courts to examine legislative and executive actions

The constitution serves as the supreme law, and any law inconsistent with it can be struck down by the judiciary.

Shall I elaborate on any specific fundamental right or constitutional principle?`;
  }

  if (lower.includes("criminal") || lower.includes("crime")) {
    return `**Criminal Law Fundamentals**

Criminal law deals with conduct considered harmful to society. Key components:

1. **Elements of a Crime**:
   - *Actus Reus* (Guilty Act) - The physical act
   - *Mens Rea* (Guilty Mind) - The intention or knowledge
   - Causation - Link between act and harm
   - Concurrence - Act and intent must coincide

2. **Classification of Crimes**:
   - Felonies (serious offenses)
   - Misdemeanors (lesser offenses)
   - Summary offenses (minor violations)

3. **Criminal Procedure**:
   - Investigation & Arrest
   - Charging & Arraignment
   - Pre-trial proceedings
   - Trial (prosecution must prove guilt "beyond reasonable doubt")
   - Sentencing
   - Appeals

4. **Defenses**: Self-defense, insanity, duress, necessity, mistake of fact

Would you like to explore specific criminal offenses or procedural aspects?`;
  }

  if (lower.includes("corporate") || lower.includes("company")) {
    return `**Corporate Law Essentials**

Corporate law governs the formation, operation, and dissolution of companies:

1. **Types of Companies**:
   - Private Limited Companies
   - Public Limited Companies
   - One Person Companies
   - Unlimited Companies

2. **Key Concepts**:
   - Separate Legal Personality (Salomon v. Salomon principle)
   - Limited Liability
   - Corporate Veil & Piercing
   - Directors' Duties (fiduciary, care, skill)
   - Shareholders' Rights

3. **Corporate Governance**:
   - Board structure and responsibilities
   - Audit committees
   - Shareholder meetings
   - Disclosure requirements

4. **Mergers & Acquisitions**:
   - Types: Merger, Acquisition, Takeover
   - Regulatory approvals
   - Due diligence process

Corporate law varies significantly across jurisdictions. Would you like me to compare any specific aspects?`;
  }

  if (lower.includes("human right") || lower.includes("international")) {
    return `**International Law & Human Rights**

International law governs relations between states and international entities:

1. **Sources of International Law** (Article 38 of ICJ Statute):
   - International treaties and conventions
   - Customary international law
   - General principles of law
   - Judicial decisions and scholarly works

2. **Key Human Rights Instruments**:
   - Universal Declaration of Human Rights (1948)
   - International Covenant on Civil and Political Rights (ICCPR)
   - International Covenant on Economic, Social and Cultural Rights (ICESCR)
   - Convention on the Elimination of Racial Discrimination
   - Convention on the Elimination of Discrimination against Women (CEDAW)
   - Convention on the Rights of the Child

3. **Enforcement Mechanisms**:
   - International Court of Justice (ICJ)
   - International Criminal Court (ICC)
   - Regional human rights courts
   - UN Human Rights Council

4. **Principles**: State sovereignty, non-intervention, diplomatic immunity, treaty obligations

Shall I explain specific international treaties or human rights mechanisms?`;
  }

  if (lower.includes("property") || lower.includes("real estate")) {
    return `**Property Law Fundamentals**

Property law governs ownership and possession of tangible and intangible assets:

1. **Types of Property**:
   - Real Property (immovable: land, buildings)
   - Personal Property (movable: vehicles, furniture)
   - Intellectual Property (intangible: patents, copyrights, trademarks)

2. **Property Rights**:
   - Ownership (full rights)
   - Possession (physical control)
   - Leasehold (temporary right to use)
   - Easements (right to use another's property)
   - Mortgages (security interest)

3. **Transfer of Property**:
   - Sale and purchase
   - Gift and inheritance
   - Adverse possession
   - Eminent domain

4. **Intellectual Property**:
   - Patents (inventions, 20 years)
   - Copyrights (creative works, life + 50-70 years)
   - Trademarks (brand identifiers, renewable)
   - Trade secrets

Would you like me to explain specific property transactions or IP registration procedures?`;
  }

  if (lower.includes("family") || lower.includes("marriage") || lower.includes("divorce")) {
    return `**Family Law Overview**

Family law deals with domestic relationships and family matters:

1. **Marriage**:
   - Requirements for valid marriage
   - Types: Civil, Religious, Common-law
   - Prenuptial agreements
   - Matrimonial regimes

2. **Divorce & Separation**:
   - Grounds: Fault-based vs. No-fault
   - Process: Filing, response, negotiation, trial
   - Property division (community property vs. equitable distribution)
   - Spousal support/alimony

3. **Child-Related Matters**:
   - Child custody (legal and physical)
   - Visitation rights
   - Child support obligations
   - Best interests of the child standard
   - Adoption procedures

4. **Domestic Violence**:
   - Protective orders
   - Criminal prosecution
   - Support services

5. **Inheritance**:
   - Intestate succession (without will)
   - Testamentary succession (with will)
   - Family provision claims

Shall I explain specific aspects like adoption procedures or property division rules?`;
  }

  if (lower.includes("evidence") || lower.includes("proof")) {
    return `**Law of Evidence**

The law of evidence governs what can be presented in court:

1. **Types of Evidence**:
   - Oral/Testimonial Evidence (witness testimony)
   - Documentary Evidence (contracts, records)
   - Real Evidence (physical objects)
   - Digital/Electronic Evidence
   - Circumstantial Evidence (inferences)
   - Hearsay Evidence (generally inadmissible)

2. **Burden of Proof**:
   - Criminal cases: "Beyond reasonable doubt"
   - Civil cases: "Balance of probabilities" or "Preponderance of evidence"

3. **Admissibility Rules**:
   - Relevance
   - Materiality
   - Competence
   - Privilege (attorney-client, doctor-patient, spousal)

4. **Witness Examination**:
   - Examination-in-chief (direct)
   - Cross-examination
   - Re-examination

5. **Exclusionary Rules**: Illegally obtained evidence, character evidence

Would you like to explore specific evidence types or examination techniques?`;
  }

  if (lower.includes("tort") || lower.includes("negligence")) {
    return `**Tort Law & Negligence**

Tort law provides remedies for civil wrongs not arising from contract:

1. **Types of Torts**:
   - Intentional Torts: Assault, Battery, Defamation, False imprisonment, Trespass
   - Negligence: Careless conduct causing harm
   - Strict Liability: Liability without fault

2. **Elements of Negligence**:
   - Duty of care owed
   - Breach of that duty
   - Causation (cause in fact + proximate cause)
   - Damages suffered

3. **Defenses to Tort Claims**:
   - Contributory negligence
   - Comparative negligence
   - Assumption of risk
   - Statute of limitations

4. **Remedies**:
   - Compensatory damages (economic + non-economic)
   - Punitive damages
   - Injunctions

Key case: *Donoghue v. Stevenson* [1932] established the modern duty of care concept.

Would you like me to explain specific torts or landmark cases?`;
  }

  if (lower.includes("environment") || lower.includes("pollution")) {
    return `**Environmental Law**

Environmental law regulates human impact on the environment:

1. **Key Principles**:
   - Polluter Pays Principle
   - Precautionary Principle
   - Sustainable Development
   - Public Trust Doctrine
   - Intergenerational Equity

2. **Major Areas**:
   - Air quality regulation
   - Water pollution control
   - Waste management
   - Biodiversity protection
   - Climate change law
   - Environmental impact assessment

3. **International Environmental Law**:
   - Stockholm Declaration (1972)
   - Rio Earth Summit (1992)
   - Paris Agreement (2015)
   - Kyoto Protocol
   - Convention on Biological Diversity

4. **Enforcement**:
   - Regulatory agencies
   - Citizen suits (standing)
   - Criminal penalties
   - Civil liability

Shall I explain specific environmental regulations or compliance requirements?`;
  }

  if (lower.includes("labor") || lower.includes("employment") || lower.includes("worker")) {
    return `**Labor & Employment Law**

Labor law governs the relationship between employers, employees, and unions:

1. **Individual Employment Law**:
   - Employment contracts
   - Working hours and leave
   - Wages and benefits
   - Health and safety
   - Termination and severance
   - Non-discrimination

2. **Collective Labor Law**:
   - Trade union rights
   - Collective bargaining
   - Strikes and lockouts
   - Industrial disputes resolution

3. **Key Rights**:
   - Right to organize
   - Right to fair wages
   - Right to safe workplace
   - Right against unfair dismissal
   - Right to equal treatment

4. **Dispute Resolution**:
   - Labor courts/tribunals
   - Arbitration
   - Mediation
   - Conciliation

5. **Social Security**: Provident funds, pensions, insurance, unemployment benefits

Would you like me to explain specific labor rights or dispute resolution procedures?`;
  }

  // Check for greetings
  if (lower.match(/^(hi|hello|hey|greetings|namaste|hola|bonjour|ciao|salut)/)) {
    return `Hello! I'm **LexBot**, your AI legal assistant with expertise in LLB (Bachelor of Laws) and comprehensive legal knowledge across multiple jurisdictions.

I can help you with:
- Explaining legal concepts and principles
- Answering questions about any area of law
- Providing case law analysis
- Assisting with legal research
- Comparing laws across different countries
- Suggesting better approaches to legal problems

I can communicate in any language you prefer. What legal topic would you like to explore today?`;
  }

  // General legal response
  return `Thank you for your question about **"${userMessage.substring(0, 50)}${userMessage.length > 50 ? "..." : ""}"**.

As your legal assistant, I can provide comprehensive information on this topic. Here are some key aspects to consider:

1. **Legal Framework**: This area is governed by statutory law, case law, and regulatory frameworks that vary by jurisdiction.

2. **Key Considerations**: The specific facts and circumstances significantly impact the legal analysis and applicable remedies.

3. **Practical Application**: Understanding both theoretical principles and practical implementation is essential.

4. **Further Research**: I recommend exploring relevant statutes, landmark cases, and scholarly articles for deeper understanding.

Could you provide more specific details about what aspect you'd like to explore? For example:
- The theoretical foundations
- Practical applications
- Jurisdictional comparisons
- Recent developments
- Case law analysis

I'm here to help you understand this topic thoroughly!`;
}

export const chatRouter = createRouter({
  // Send a message and get AI response
  sendMessage: publicQuery
    .input(
      z.object({
        conversationId: z.number().optional(),
        message: z.string().min(1),
        language: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const userId = ctx.user?.id;

      let conversationId = input.conversationId;

      // Create new conversation if needed
      if (!conversationId) {
        const lang = input.language || detectLanguage(input.message);
        const result = await db.insert(conversations).values({
          userId: userId || null,
          title: generateTitle(input.message),
          language: lang,
        });
        conversationId = Number(result[0].insertId);
      }

      if (!conversationId) {
        throw new Error("Failed to create conversation");
      }

      // Save user message
      await db.insert(messages).values({
        conversationId: conversationId,
        role: "user",
        content: input.message,
      });

      // Get conversation history for context (future: use for context-aware responses)
      await db
        .select()
        .from(messages)
        .where(eq(messages.conversationId, conversationId))
        .orderBy(messages.createdAt)
        .limit(20);

      // Generate AI response
      const aiResponse = generateMockResponse(input.message);

      // Save AI response
      await db.insert(messages).values({
        conversationId: conversationId,
        role: "assistant",
        content: aiResponse,
      });

      // Extract and save memories
      const extractedMemories = extractMemory(input.message, "user");
      for (const mem of extractedMemories) {
        await db.insert(memory).values({
          userId: userId || null,
          conversationId: conversationId,
          key: mem.key,
          value: mem.value,
          category: mem.category,
        });
      }

      // Get suggestions
      const suggestions = generateSuggestions(input.message);

      return {
        conversationId,
        response: aiResponse,
        suggestions,
      };
    }),

  // Get conversation messages
  getMessages: publicQuery
    .input(z.object({ conversationId: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      return db
        .select()
        .from(messages)
        .where(eq(messages.conversationId, input.conversationId))
        .orderBy(messages.createdAt);
    }),

  // Get user's conversations
  getConversations: publicQuery.query(async ({ ctx }) => {
    const db = getDb();
    const userId = ctx.user?.id;

    if (!userId) {
      return [];
    }

    return db
      .select()
      .from(conversations)
      .where(eq(conversations.userId, userId))
      .orderBy(desc(conversations.updatedAt));
  }),

  // Create new conversation
  createConversation: publicQuery
    .input(
      z.object({
        title: z.string().optional(),
        language: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const userId = ctx.user?.id;

      const result = await db.insert(conversations).values({
        userId: userId || null,
        title: input.title || "New Chat",
        language: input.language || "en",
      });

      return { id: Number(result[0].insertId), title: input.title || "New Chat" };
    }),

  // Delete conversation
  deleteConversation: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(conversations).where(eq(conversations.id, input.id));
      return { success: true };
    }),

  // Update conversation title
  updateConversation: publicQuery
    .input(
      z.object({
        id: z.number(),
        title: z.string().optional(),
        isPinned: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...updates } = input;
      await db
        .update(conversations)
        .set(updates)
        .where(eq(conversations.id, id));
      return { success: true };
    }),

  // Get memory for a conversation
  getMemory: publicQuery
    .input(z.object({ conversationId: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      return db
        .select()
        .from(memory)
        .where(eq(memory.conversationId, input.conversationId))
        .orderBy(desc(memory.createdAt));
    }),

  // Search memory
  searchMemory: publicQuery
    .input(z.object({ query: z.string() }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const userId = ctx.user?.id;

      if (!userId) return [];

      return db
        .select()
        .from(memory)
        .where(
          and(
            eq(memory.userId, userId),
            like(memory.value, `%${input.query}%`)
          )
        )
        .orderBy(desc(memory.createdAt))
        .limit(20);
    }),

  // Add memory manually
  addMemory: publicQuery
    .input(
      z.object({
        conversationId: z.number().optional(),
        key: z.string(),
        value: z.string(),
        category: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const userId = ctx.user?.id;

      await db.insert(memory).values({
        userId: userId || null,
        conversationId: input.conversationId || null,
        key: input.key,
        value: input.value,
        category: input.category || "general",
      });

      return { success: true };
    }),

  // Get suggestions
  getSuggestions: publicQuery
    .input(z.object({ context: z.string().optional() }))
    .query(({ input }) => {
      return generateSuggestions(input.context);
    }),
});
