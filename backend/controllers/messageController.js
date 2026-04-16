import Message from '../models/Message.js';
import Job from '../models/Job.js';
import ChatInsight from '../models/ChatInsight.js';
import { analyzeChatPerformance } from '../services/aiNegotiator.js';
import { analyzePersonality } from '../services/aiEngine.js';
import { generateAIReply } from '../services/aiService.js';

export const sendMessage = async (req, res) => {
  try {
    const { receiverId, jobId, content, chatRoomId, autoReply } = req.body;
    
    if (!chatRoomId) return res.status(400).json({ message: 'Chat room ID required for secure comms' });

    const message = new Message({
      sender: req.user._id,
      receiver: receiverId,
      job: jobId,
      chatRoomId,
      content,
      isAI: false
    });
    
    await message.save();

    // Trigger AI Async Analysis
    const runAIInsight = async () => {
      try {
        const job = await Job.findById(jobId).lean();
        const recentMessages = await Message.find({ chatRoomId }).sort({ createdAt: -1 }).limit(10).lean();
        
        const [performance, personality] = await Promise.all([
          analyzeChatPerformance(recentMessages.reverse(), job),
          analyzePersonality(recentMessages)
        ]);
        
        const insight = await ChatInsight.findOneAndUpdate(
          { chatRoomId },
          {
            job: jobId,
            chatRoomId,
            riskLevel: performance.riskLevel,
            suggestions: performance.suggestions || [],
            successScore: performance.successScore || 20,
            compatibilityScore: personality.compatibilityScore || 0,
            personalityTone: personality.toneLabel || 'Neutral',
            dealDropProbability: 100 - (performance.successScore || 10),
            warnings: performance.warnings || [],
            strategyAdvice: performance.strategy || personality.advice,
            updatedAt: Date.now()
          },
          { upsert: true, new: true }
        );

        const io = req.app.get('io');
        if (io) {
          io.to(chatRoomId).emit('chat_insight_update', insight);
        }
      } catch (err) {
        console.error('Insight Analysis Task Failed:', err);
      }
    };
    runAIInsight();

    // Emit socket event for the human message
    const io = req.app.get('io');
    if (io) {
      io.to(chatRoomId).emit('receive_message', message);
      
      // TRIGGER AI AUTO-REPLY IF ENABLED
      if (autoReply) {
        const triggerAIReply = async () => {
          try {
            console.log(`[AI] Generating role-aware reply for room ${chatRoomId}...`);
            
            const [job, recentMessages] = await Promise.all([
              Job.findById(jobId).lean(),
              Message.find({ chatRoomId }).sort({ createdAt: -1 }).limit(6).lean()
            ]);
            
            // Format context for AI
            const lastMessages = recentMessages.reverse().map(msg => ({
              role: msg.sender.toString() === req.user._id.toString() ? "user" : "assistant",
              content: msg.content
            }));
            
            // AI Role Determination: AI acts as the "Receiver" of the last message
            const aiRole = req.user.role === 'Freelancer' ? 'Client' : 'Freelancer';
            
            const aiText = await generateAIReply(content, lastMessages, job.description, aiRole);
            
            // Save AI message to DB
            const aiMessage = new Message({
              sender: receiverId, // AI speaks on behalf of the receiver
              receiver: req.user._id,
              job: jobId,
              chatRoomId,
              content: aiText,
              isAI: true
            });
            
            await aiMessage.save();
            
            // Realistic delay (msg length based)
            const delay = Math.max(1500, Math.min(3000, aiText.length * 20));
            
            setTimeout(() => {
              console.log(`[AI] Emitting ${aiRole} reply to ${chatRoomId}`);
              io.to(chatRoomId).emit('receive_message', aiMessage);
            }, delay);
            
          } catch (err) {
            console.error("AI Auto-Reply Protocol failed", err);
          }
        };
        triggerAIReply();
      }
    }

    res.status(201).json(message);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getChatInsights = async (req, res) => {
  try {
    const { chatRoomId } = req.params;
    const insight = await ChatInsight.findOne({ chatRoomId });
    res.json(insight || { 
      riskLevel: 'Low', 
      suggestions: ['Synchronizing neural metrics...', 'AI Negotiator active.'], 
      successScore: 20 
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { chatRoomId } = req.params;
    const messages = await Message.find({ chatRoomId }).sort({ createdAt: 1 });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
