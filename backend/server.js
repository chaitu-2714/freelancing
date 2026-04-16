import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import connectDB from './config/db.js';
import morgan from 'morgan';

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();
const httpServer = createServer(app);

// Configure Socket.io
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || '*',
    methods: ['GET', 'POST']
  }
});

app.use(express.json());
app.use(cors({
  origin: process.env.FRONTEND_URL || '*'
}));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Make io accessible to routers
app.set('io', io);

// Basic Route
app.get('/', (req, res) => {
  res.send('API is running...');
});

// Routes
import authRoutes from './routes/authRoutes.js';
import jobRoutes from './routes/jobRoutes.js';
import proposalRoutes from './routes/proposalRoutes.js';
import userRoutes from './routes/userRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import clientRoutes from './routes/clientRoutes.js';
import contractRoutes from './routes/contractRoutes.js';
import aiAssistantRoutes from './routes/aiAssistantRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import ratingRoutes from './routes/ratingRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import fraudRoutes from './routes/fraudRoutes.js';
import milestoneRoutes from './routes/milestoneRoutes.js';
import aiCareerRoutes from './routes/aiCareerRoutes.js';
import aiChatRoutes from './routes/aiChatRoutes.js';

app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/proposals', proposalRoutes);
app.use('/api/users', userRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/client', clientRoutes);
app.use('/api/contracts', contractRoutes);
app.use('/api/ai-assistant', aiAssistantRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/fraud', fraudRoutes);
app.use('/api/milestones', milestoneRoutes);
app.use('/api/career', aiCareerRoutes);
app.use('/api/ai-chat', aiChatRoutes);
import notificationRoutes from './routes/notificationRoutes.js';
app.use('/api/notifications', notificationRoutes);

// Socket.io events
io.on('connection', (socket) => {
  console.log(`[SOCKET] User connected: ${socket.id}`);
  
  socket.on('join_room', (data) => {
    socket.join(data);
    console.log(`[SOCKET] User ID: ${socket.id} joined room: ${data}`);
  });

  // Dedicated notification room for the user
  socket.on('subscribe_notifications', (userId) => {
    socket.join(userId.toString());
    console.log(`[SOCKET] User ${userId} subscribed to notifications`);
  });

  socket.on('sendMessage', (data) => {
    console.log(`[SOCKET] Message relay in room ${data.chatRoomId}:`, data.text);
    socket.to(data.chatRoomId).emit('receive_message', {
      content: data.text,
      job: data.chatRoomId,
      sender: socket.id, // Placeholder for sender identification
      createdAt: new Date()
    });
  });

  socket.on('disconnect', () => {
    console.log('[SOCKET] User Disconnected', socket.id);
  });
});

const PORT = process.env.PORT || 5000;

httpServer.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
