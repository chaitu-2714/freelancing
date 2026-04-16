import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import Job from './models/Job.js';
import Proposal from './models/Proposal.js';

dotenv.config();

const seedData = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/freelance-ai');
        console.log('Connected to DB for seeding...');

        // Clear existing data to ensure fresh seeding with hashed passwords
        await User.deleteMany({});
        await Job.deleteMany({});
        console.log('Cleared existing data (Users & Jobs)...');

        // 1. Create Multiple Clients
        const rawClients = [
            { name: 'Acme Corp', email: 'acme@test.com', password: '123456', role: 'Client', trustScore: 95 },
            { name: 'Globex Inc', email: 'globex@test.com', password: '123456', role: 'Client', trustScore: 88 },
            { name: 'Stark Industries', email: 'stark@test.com', password: '123456', role: 'Client', trustScore: 99 },
            { name: 'Pro Designer', email: 'freelancer@test.com', password: '123456', role: 'Freelancer', trustScore: 100 }
        ];

        const clients = [];
        const bcrypt = (await import('bcryptjs')).default;
        
        for (const c of rawClients) {
            let user = await User.findOne({ email: c.email });
            if (!user) {
                const salt = await bcrypt.genSalt(10);
                const hashedPassword = await bcrypt.hash(c.password, salt);
                user = await User.create({ ...c, password: hashedPassword });
            }
            clients.push(user);
        }

        // 2. Create Multiple Jobs for each client
        const jobsData = [
            { 
                client: clients[0]._id, 
                title: 'Enterprise SaaS Engine', 
                description: 'Building a high-performance SaaS engine using Next.js 14 and Node.js.', 
                budget: 150000, 
                deadline: new Date(Date.now() + 30 * 86400000),
                skills: ['React', 'Node.js', 'PostgreSQL'],
                category: 'Web Development',
                status: 'Open'
            },
            { 
                client: clients[0]._id, 
                title: 'Design System for Fintech', 
                description: 'Looking for a UI/UX expert to create a modern design system in Figma.', 
                budget: 50000, 
                deadline: new Date(Date.now() + 15 * 86400000),
                skills: ['Figma', 'Prototyping', 'Design Systems'],
                category: 'UI/UX Design',
                status: 'Open'
            },
            { 
                client: clients[1]._id, 
                title: 'Fitness Tracking App', 
                description: 'Need a cross-platform mobile app for workout tracking and social sharing.', 
                budget: 85000, 
                deadline: new Date(Date.now() + 25 * 86400000),
                skills: ['React Native', 'Firebase', 'HealthKit'],
                category: 'Mobile Apps',
                status: 'Open'
            },
            { 
                client: clients[2]._id, 
                title: 'LLM Fine-tuning Service', 
                description: 'Help us fine-tune Llama-3 models on our proprietary dataset.', 
                budget: 250000, 
                deadline: new Date(Date.now() + 12 * 86400000),
                skills: ['PyTorch', 'Transformers', 'GPU Computing'],
                category: 'AI/ML',
                status: 'Open'
            },
            { 
                client: clients[1]._id, 
                title: 'Tech Blog Series', 
                description: 'Writing high-quality SEO optimized tech blog posts for our dev portal.', 
                budget: 12000, 
                deadline: new Date(Date.now() + 7 * 86400000),
                skills: ['Technical Writing', 'SEO', 'JavaScript'],
                category: 'Content Writing',
                status: 'Open'
            },
            { 
                client: clients[2]._id, 
                title: 'Marketing Promo Video', 
                description: 'Professional video editor needed for 60s product launch teaser.', 
                budget: 35000, 
                deadline: new Date(Date.now() + 5 * 86400000),
                skills: ['After Effects', 'Premiere Pro', 'Motion Design'],
                category: 'Video Editing',
                status: 'Open'
            }
        ];

        for (const j of jobsData) {
            const exists = await Job.findOne({ title: j.title, client: j.client });
            if (!exists) await Job.create(j);
        }

        console.log('Seeding Successful!');
        process.exit();
    } catch (err) {
        console.error('Seeding failed:', err);
        process.exit(1);
    }
};

seedData();
