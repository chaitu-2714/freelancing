import OpenAI from 'openai';
import dotenv from 'dotenv';
dotenv.config();

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || 'fake_key',
});

/**
 * Analyzes chat history for risk and provides negotiation strategy
 */
export const analyzeChatPerformance = async (messages, jobDetails) => {
    try {
        // If testing without a real key, return a mock response
        if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'test_openai_key') {
            return {
                riskLevel: 'Low',
                suggestions: [
                    'The client seems interested. You can suggest a milestone-based payment.',
                    'Consider highlighting your relevant React experience mentioned in the job description.'
                ],
                successScore: 85,
                warnings: [],
                strategy: 'Ask for advance payment'
            };
        }

        const chatContext = messages.slice(-5).map(m => `${m.sender}: ${m.content}`).join('\n');
        const jobContext = `Job: ${jobDetails.title}. Budget: ${jobDetails.budget}. Description: ${jobDetails.description}`;

        const prompt = `
        You are an expert AI Deal Negotiator for a freelancing platform.
        Analyze the following chat context between a freelancer and a client for the given job.
        
        Job Context: ${jobContext}
        Recent Messages:
        ${chatContext}

        Provide the following analysis in JSON format:
        {
          "riskLevel": "Low/Medium/High",
          "suggestions": ["suggestion1", "suggestion2"],
          "successScore": 0-100,
          "warnings": ["warning1"],
          "strategy": "concise strategy advice"
        }
        
        Rules: Keep suggestions actionable and risk detection focused on scams or scope creep.
        `;

        const response = await openai.chat.completions.create({
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'system', content: prompt }],
            response_format: { type: 'json_object' }
        });

        return JSON.parse(response.choices[0].message.content);
    } catch (error) {
        console.error('AI Negotiator Error:', error);
        return {
            riskLevel: 'Unknown',
            suggestions: ['Ensure all project details are documented.'],
            successScore: 50,
            warnings: [],
            strategy: 'Clarify Scope'
        };
    }
};
