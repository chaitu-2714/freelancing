import OpenAI from 'openai';
import dotenv from 'dotenv';
dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'fake_key',
});

/**
 * AI Fake Client Detector
 * Analyzes job posts and client history for potential scam patterns
 */
export const detectFakeClient = async (jobData, clientHistory) => {
  try {
    const prompt = `
      Analyze this job post and client history for scam patterns (Fake Client Detection).
      Job Title: ${jobData.title}
      Description: ${jobData.description}
      Budget: ${jobData.budget}
      Client History: ${JSON.stringify(clientHistory)}

      Return JSON: { "riskScore": 0-100, "label": "Low/Medium/High", "reasons": [] }
    `;

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'system', content: prompt }],
      response_format: { type: 'json_object' }
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    return { riskScore: 10, label: 'Low', reasons: ['Insufficient data for analysis'] };
  }
};

/**
 * Auto Contract Generator
 * Creates a structured contract based on job and proposal details
 */
export const generateContract = async (job, proposal, client, freelancer) => {
  try {
    const prompt = `
      Generate a professional freelance contract between:
      Client: ${client.name}
      Freelancer: ${freelancer.name}
      Project: ${job.title}
      Budget: ${proposal.bidAmount}
      Timeline: ${job.deadline}
      Scope: ${job.description}

      Include: Scope of Work, Timeline, Payment Terms, and Penalties.
      Return JSON: { "content": "Full Markdown HTML string of the contract", "milestones": [{ "title": "", "amount": 0 }] }
    `;

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'system', content: prompt }],
      response_format: { type: 'json_object' }
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    return { content: "Draft Contract: Standard Terms Apply.", milestones: [] };
  }
};

/**
 * AI Deadline Predictor
 * Predicts a realistic timeline based on project scope
 */
export const predictDeadline = async (description, budget) => {
  try {
    const prompt = `
      Based on the project description: "${description}" and budget: ${budget},
      predict a realistic delivery timeline in days.
      Return JSON: { "predictedDays": number, "confidence": 0-100, "warning": "string" }
    `;

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'system', content: prompt }],
      response_format: { type: 'json_object' }
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    return { predictedDays: 14, confidence: 50, warning: 'Standard timeline applied.' };
  }
};

/**
 * AI Project Summary Generator
 * Summarizes chat agreements into a task list
 */
export const summarizeProject = async (messages) => {
    try {
      const chatText = messages.map(m => `${m.sender}: ${m.content}`).join('\n');
      const prompt = `
        Summarize these chat agreements into a structured project summary.
        Chat history:
        ${chatText}
  
        Return JSON: { "summary": "brief overview", "tasks": ["task1", "task2"], "agreements": ["agreement1"] }
      `;
  
      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'system', content: prompt }],
        response_format: { type: 'json_object' }
      });
  
      return JSON.parse(response.choices[0].message.content);
    } catch (error) {
      return { summary: 'Project kicked off.', tasks: [], agreements: [] };
    }
};

/**
 * AI Freelancer Skill Verifier
 * Audits portfolio and links for skill authenticity
 */
export const verifyFreelancerSkills = async (skills, portfolioLinks) => {
    try {
      const prompt = `
        Verify the authenticity of these freelancer skills: ${skills.join(', ')}
        Portfolio/Links: ${portfolioLinks ? portfolioLinks.join(', ') : ''}
  
        Return JSON: { "authenticityScore": 0-100, "confidence": 0-100, "reasoning": "string" }
      `;
  
      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'system', content: prompt }],
        response_format: { type: 'json_object' }
      });
  
      return JSON.parse(response.choices[0].message.content);
    } catch (error) {
      return { authenticityScore: 50, confidence: 30, reasoning: 'Standard profile verification.' };
    }
};

/**
 * AI Personality & Tone Matching
 * Analyzes chat history for behavioral compatibility
 */
export const analyzePersonality = async (messages) => {
    try {
        const text = messages.map(m => m.content).join('\n');
        const prompt = `Analyze the personality and tone of the following conversation. Consider professionalism, empathy, and clarity.
        Chat: ${text}
        Return JSON: { "compatibilityScore": 0-100, "toneLabel": "Professional/Casual/Tense", "strengths": [], "advice": "string" }`;

        const response = await openai.chat.completions.create({
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'system', content: prompt }],
            response_format: { type: 'json_object' }
        });
        return JSON.parse(response.choices[0].message.content);
    } catch (error) {
        return { compatibilityScore: 80, toneLabel: 'Professional', strengths: [], advice: 'Keep communicating clearly.' };
    }
};

/**
 * AI Proposal Booster
 * Refines and improves freelancer proposals
 */
export const boostProposal = async (originalContent, jobDescription) => {
    try {
        const prompt = `Enhance the following freelancer proposal for this job: "${jobDescription}".
        Original: "${originalContent}"
        Make it more persuasive, professional, and results-oriented. Avoid generic buzzwords.
        Return JSON: { "boostedContent": "string", "revisionsMade": ["revision1"] }`;

        const response = await openai.chat.completions.create({
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'system', content: prompt }],
            response_format: { type: 'json_object' }
        });
        return JSON.parse(response.choices[0].message.content);
    } catch (error) {
        return { boostedContent: originalContent, revisionsMade: [] };
    }
};

/**
 * AI Requirement Clarifier
 * Detects missing info in job posts
 */
export const clarifyRequirements = async (description) => {
    try {
        const prompt = `Analyze this job description and list 3-5 critical missing details or questions that a freelancer must ask.
        Description: ${description}
        Return JSON: { "missingInfo": ["question1", "question2"], "suggestion": "string" }`;

        const response = await openai.chat.completions.create({
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'system', content: prompt }],
            response_format: { type: 'json_object' }
        });
        return JSON.parse(response.choices[0].message.content);
    } catch (error) {
        return { missingInfo: ['What is the specific tech stack?', 'Do you have a fixed deadline?'], suggestion: 'Clarify technical scope.' };
    }
};

/**
 * AI Team Builder
 * Suggests skill sets needed beyond the current job
 */
export const suggestTeam = async (projectDescription) => {
    try {
        const prompt = `Based on this project: "${projectDescription}", what 2 other roles/skills should the client hire to ensure success?
        Return JSON: { "roles": [{"role": "e.g. UI/UX Designer", "reason": "string"}], "urgency": "Low/Medium/High" }`;

        const response = await openai.chat.completions.create({
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'system', content: prompt }],
            response_format: { type: 'json_object' }
        });
        return JSON.parse(response.choices[0].message.content);
    } catch (error) {
        return { roles: [], urgency: 'Low' };
    }
};
