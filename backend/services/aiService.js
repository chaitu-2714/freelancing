import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

dotenv.config();

// Helper to get OpenAI client with latest env vars
const getOpenAI = () => new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'fake_key',
});

// Helper to get Gemini client
const getGemini = () => {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'fake_key');
  return genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
};

/**
 * Generates an initial professional proposal cover letter
 */
export const generateProposalContent = async (jobDescription, freelancerSkills) => {
    try {
      const prompt = `Write a persuasive and professional freelancer proposal for this job: "${jobDescription}".
      My skills: ${freelancerSkills}
      Keep it professional, direct, and under 150 words. 
      Return ONLY the cover letter text.`;
  
      const response = await getOpenAI().chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'system', content: prompt }],
      });
  
      return response.choices[0].message.content;
    } catch (error) {
      return "I have reviewed your requirements and I am very interested in contributing to this project. I have relevant experience and can deliver high-quality work within your timeline.";
    }
};

/**
 * Generates a professional AI auto-reply to a chat message
 * Strict rules: No generic replies, direct, and helpful.
 */
export const generateAIReply = async (content, chatHistory = [], jobDescription = '', targetRole = 'Client') => {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `
You are an AI proxy representing the ${targetRole} in a professional freelancing marketplace.
Project Context: ${jobDescription}

RULES:
- Reply specifically to the user's message as a professional ${targetRole}.
- Do NOT give generic replies.
- Do NOT say "Thank you for your message" or "As an AI...".
- Be professional, direct, and helpful.
- Keep it under 40 words.
`
        },
        ...chatHistory,
        {
          role: "user",
          content: content
        }
      ]
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error("AI Reply Generation Error:", error);
    return `I am currently reviewing this. Let me check the details and I will get back to you shortly regarding the ${targetRole === 'Client' ? 'payment' : 'implementation'}.`;
  }
};

/**
 * Suggests a professional improvement for a message draft
 */
export const suggestProfessionalReply = async (draft, history, jobDescription) => {
    try {
      const chatContext = history.slice(-5).map(m => `${m.sender === 'AI' ? 'Assistant' : 'User'}: ${m.content}`).join('\n');
      const prompt = `You are a professional freelancer assistant. 
      Job Context: ${jobDescription}
      Recent Chat:
      ${chatContext}
      
      The freelancer wants to say: "${draft}"
      Improve this message to be more professional, persuasive, and clear while maintaining the original intent. 
      Return ONLY the improved text. No explanations.`;
  
      const response = await getOpenAI().chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'system', content: prompt }],
      });
  
      return response.choices[0].message.content;
    } catch (error) {
      return draft; // Fallback to original
    }
};

/**
 * AI Profile Analyzer: Suggests improvements for freelancer profiles
 */
export const analyzeProfile = async (skills, portfolio) => {
  try {
    const prompt = `Analyze this freelancer profile:
    Skills: ${skills.join(', ')}
    Portfolio: ${portfolio.join(', ') || 'None provided'}
    
    1. Rating of current profile (1-10)
    2. Missing high-demand skills
    3. Suggestions to increase hireability
    Keep it concise and professional. Use markdown.`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'system', content: prompt }],
    });

    return response.choices[0].message.content;
  } catch (error) {
    return "Ensure you add specific projects to your portfolio and specify more high-demand skills to stand out.";
  }
};

/**
 * AI Job Description Improver: Enhances a raw job description
 */
export const improveJobDescription = async (description) => {
  try {
    const prompt = `Enhance this job description for a freelancing platform to attract high-quality talent:
    "${description}"
    
    Make it structured, clear, and professional. Include:
    - Clear Title
    - Role Overview
    - Responsibilities
    - Requirements
    - Why Join?
    
    Keep it under 300 words. Return ONLY the improved markdown text.`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'system', content: prompt }],
    });

    return response.choices[0].message.content;
  } catch (error) {
    return description; // Fallback to original
  }
};

/**
 * Generates a formal, legal-style contract after proposal acceptance.
 */
export const generateLegalContract = async (job, freelancer, bidAmount) => {
  try {
    const prompt = `You are a professional legal AI assistant for a high-end freelancing marketplace.
    Generate a formal agreement for this project:
    Title: ${job.title}
    Objective: ${job.description}
    Budget: ${bidAmount}
    Freelancer: ${freelancer.name}
    
    Structure the contract with:
    1. Scope of Work (Detailed bullet points)
    2. Timeline and Milestones (Clear and professional)
    3. Payment Terms (Security and disbursement)
    4. Quality and Termination Penalties
    
    Keep the tone formal, professional, and direct. Return ONLY the contract text in valid Markdown. No preamble.`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'system', content: prompt }],
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error("Contract Generation Error:", error);
    return `This agreement for "${job.title}" ensures that the freelancer, ${freelancer.name}, delivers the specified scope within the agreed timeline for a total sum of ${bidAmount}. Standard marketplace terms for intellectual property and performance apply.`;
  }
};

export const analyzeFraudRisk = async (proposal, profile, chatHistory = []) => {
    try {
      const historyText = chatHistory.slice(-10).map(m => m.content).join('\n');
      const prompt = `Analyze this freelancer for potential fraud or high-risk behavior:
      - Proposal: "${proposal.proposalText}"
      - Rating: ${profile.averageRating || 0}
      - Success/Completion Rate: ${profile.completionRate || 100}%
      - Recent Comms: ${historyText || 'No history'}
      
      Score the risk from 0 (Safe) to 100 (Suspicious Fraud). 
      Provide:
      1. Score (Number)
      2. Risk Level (Low/Medium/High)
      3. Brief Rationale (Under 20 words)
      
      Return JSON ONLY. Format: { "score": 85, "level": "High", "rationale": "High-risk patterns detected." }`;
  
      const response = await getOpenAI().chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'system', content: prompt }],
        response_format: { type: "json_object" }
      });
  
      return JSON.parse(response.choices[0].message.content);
    } catch (error) {
      return { score: 10, level: 'Low', rationale: 'Default secure profile.' };
    }
};

/**
 * Generates a helpful, professional response to general platform queries.
 */
export const generateGeneralResponse = async (userMessage, chatHistory = []) => {
    try {
      // Use Gemini ONLY if a real-looking key is provided (starts with AIza)
      const hasGemini = process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.startsWith('AIza');
      const hasOpenAI = process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.startsWith('sk-');

      if (hasGemini) {
        const model = getGemini();
        const prompt = `You are a helpful AI Platform Assistant for 'EliteLancer', a high-end freelancing marketplace.
Current Chat History:
${chatHistory.map(m => `${m.sender}: ${m.content}`).join('\n')}

User Question: ${userMessage}

Respond professionally, friendly, and concisely (under 100 words).`;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text();
      } 
      
      if (hasOpenAI) {
        const response = await getOpenAI().chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: "You are a helpful AI Platform Assistant for 'EliteLancer', a high-end freelancing marketplace. Be professional, friendly, and concise."
            },
            ...chatHistory.filter(m => m.content).map(msg => ({
              role: msg.sender === 'user' ? 'user' : 'assistant',
              content: msg.content
            })),
            { role: "user", content: userMessage }
          ]
        });
        return response.choices[0].message.content;
      }

      return "I'm currently in maintenance mode. Please try again later or contact support.";
    } catch (error) {
      console.error("AI Assistant Error:", error);
      return "I'm having a bit of trouble connecting to my central brain. Please check your internet connection or try again shortly.";
    }
};
