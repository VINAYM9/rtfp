// Run: node utils/seed.js
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Event = require('../models/Event');
const { HallOfFame, Resource } = require('../models/Other');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('🌱 Connected to MongoDB — starting seed...');

  // Clear existing
  await Promise.all([User.deleteMany(), Event.deleteMany(), HallOfFame.deleteMany(), Resource.deleteMany()]);
  console.log('🗑️  Cleared existing data');

  // ── USERS ─────────────────────────────────────────
  const admin = await User.create({
    firstName: 'Bipin', lastName: 'Jayasingh',
    email: 'admin@cvr.ac.in', password: 'Admin@1234',
    role: 'admin', department: 'IT', organization: 'CVR College of Engineering',
    designation: 'Professor & Head of IT'
  });

  const organizer = await User.create({
    firstName: 'CVR', lastName: 'TechClub',
    email: 'organizer@cvr.ac.in', password: 'Org@1234',
    role: 'organizer', organization: 'CVR Technical Club',
    designation: 'Event Coordinator'
  });

  const students = await User.insertMany([
    { firstName: 'Balaji', lastName: 'Dara', email: '24b81a1210@cvr.ac.in', password: 'Student@1234', role: 'student', rollNumber: '24B81A1210', department: 'IT', batch: '2024-2028', year: 1, section: 'A', interests: ['AI/ML','Web Dev','IoT'], skills: ['Python','React','Node.js','TensorFlow'], stats: { totalEvents: 12, verifiedCerts: 8, hackathonWins: 3 } },
    { firstName: 'Eshwar', lastName: 'Muraharishetti', email: '24b81a1215@cvr.ac.in', password: 'Student@1234', role: 'student', rollNumber: '24B81A1215', department: 'IT', batch: '2024-2028', year: 1, section: 'A', interests: ['Web Dev','Cloud'], skills: ['React','Node.js','MongoDB'], stats: { totalEvents: 8, verifiedCerts: 6, hackathonWins: 2 } },
    { firstName: 'Vinay', lastName: 'Manchana', email: '24b81a1263@cvr.ac.in', password: 'Student@1234', role: 'student', rollNumber: '24B81A1263', department: 'IT', batch: '2024-2028', year: 1, section: 'B', interests: ['AI/ML'], skills: ['Python','Flask','TensorFlow'], stats: { totalEvents: 5, verifiedCerts: 4, hackathonWins: 1 } },
  ]);

  console.log('✅ Users created:', admin.email, organizer.email, '+ 3 students');

  // ── EVENTS ────────────────────────────────────────
  const now = new Date();
  const future = (days) => new Date(now.getTime() + days * 86400000);
  const past   = (days) => new Date(now.getTime() - days * 86400000);

  const events = await Event.insertMany([
    { title: 'TechSpark AI Challenge 2025', description: 'Build AI solutions for real-world problems.', organizer: organizer._id, orgName: 'IIT Hyderabad', category: 'AI/ML', tags: ['Python','TensorFlow','NLP','AI/ML'], mode: 'hybrid', location: 'Hyderabad', registrationDeadline: future(5), eventStartDate: future(7), eventEndDate: future(9), certUploadDays: 7, teamSizeMin: 2, teamSizeMax: 4, prizePool: '₹50,000', bannerEmoji: '🤖', totalRegistrations: 128 },
    { title: 'BuildFast Hackathon', description: '48-hour web development sprint.', organizer: organizer._id, orgName: 'DevCircle Hyderabad', category: 'Web Dev', tags: ['React','Node.js','MongoDB'], mode: 'offline', location: 'Hyderabad', registrationDeadline: future(12), eventStartDate: future(14), eventEndDate: future(15), certUploadDays: 5, teamSizeMin: 1, teamSizeMax: 3, prizePool: '₹25,000', bannerEmoji: '🌐', totalRegistrations: 84 },
    { title: 'IoT Innovators Cup', description: 'Build smart IoT solutions for smart cities.', organizer: organizer._id, orgName: 'Smart Bharat Foundation', category: 'IoT', tags: ['Arduino','Raspberry Pi','C++','IoT'], mode: 'online', location: 'Online', registrationDeadline: future(18), eventStartDate: future(20), eventEndDate: future(22), certUploadDays: 7, teamSizeMin: 2, teamSizeMax: 4, prizePool: '₹30,000', bannerEmoji: '📡', totalRegistrations: 67 },
    { title: 'CyberShield CTF 2025', description: 'National level Capture The Flag cybersecurity competition.', organizer: organizer._id, orgName: 'CERT-In New Delhi', category: 'Security', tags: ['CTF','Pentesting','Cryptography','Linux'], mode: 'online', location: 'Online', registrationDeadline: future(3), eventStartDate: future(5), eventEndDate: future(6), certUploadDays: 5, teamSizeMin: 1, teamSizeMax: 2, prizePool: '₹1,00,000', bannerEmoji: '🔐', totalRegistrations: 203 },
    { title: 'Smart India Hackathon 2025', description: 'Government of India flagship hackathon.', organizer: admin._id, orgName: 'Govt of India', category: 'AI/ML', tags: ['Any Stack','Problem Solving','AI/ML'], mode: 'offline', location: 'National', registrationDeadline: past(10), eventStartDate: past(8), eventEndDate: past(6), certUploadDays: 10, teamSizeMin: 5, teamSizeMax: 6, prizePool: '₹1,00,000', bannerEmoji: '🚀', status: 'completed', totalRegistrations: 512 },
  ]);

  console.log('✅ Events created:', events.length);

  // ── HALL OF FAME ──────────────────────────────────
  await HallOfFame.insertMany([
    { title: 'Rural Healthcare AI', description: 'AI-powered diagnostic tool for rural areas.', team: [students[0]._id, students[1]._id, students[2]._id], teamNames: ['Balaji Dara', 'Eshwar M.', 'Vinay M.'], eventName: 'Smart India Hackathon 2025', achievement: '1st', githubUrl: 'https://github.com/hackbridge/rural-healthcare-ai', techStack: ['React','Node.js','MongoDB','TensorFlow'], department: 'IT', year: 2025, addedBy: admin._id, trophy: '🥇' },
    { title: 'SmartFarm IoT Platform', description: 'IoT-based precision agriculture solution.', teamNames: ['Priya K.','Rahul M.'], eventName: 'IoT Innovators Cup 2024', achievement: '2nd', githubUrl: 'https://github.com/hackbridge/smartfarm', techStack: ['Arduino','Raspberry Pi','Firebase','React'], department: 'ECE', year: 2024, addedBy: admin._id, trophy: '🥈' },
  ]);

  // ── RESOURCES ─────────────────────────────────────
  await Resource.insertMany([
    { title: 'Rural Healthcare AI — Winner Project', description: 'Full source code of SIH 2025 winning project', url: 'https://github.com/hackbridge/rural-healthcare-ai', type: 'github', tags: ['AI/ML','React','Node.js'], addedBy: admin._id, isAdminVerified: true },
    { title: 'MERN Stack Crash Course for Hackathons', description: '4-hour video guide covering React, Node, Express, MongoDB', url: 'https://youtube.com/watch?v=example', type: 'video', tags: ['MERN','Web Dev','Beginner'], addedBy: admin._id, isAdminVerified: true },
    { title: 'Hackathon Checklist — Day of the Event', description: 'Everything you need to prepare before and during a hackathon', url: 'https://notion.so/example', type: 'notion', tags: ['Tips','Preparation'], addedBy: admin._id, isAdminVerified: true },
  ]);

  console.log('✅ Hall of Fame & Resources seeded');
  console.log('\n🎉 Seed complete! Login credentials:');
  console.log('   Admin:     admin@cvr.ac.in     / Admin@1234');
  console.log('   Organizer: organizer@cvr.ac.in / Org@1234');
  console.log('   Student:   24b81a1210@cvr.ac.in / Student@1234');
  process.exit(0);
};

seed().catch(err => { console.error(err); process.exit(1); });
