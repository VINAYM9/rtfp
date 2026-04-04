require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Event = require('../models/Event');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding...');

  // Clear existing
  await User.deleteMany({});
  await Event.deleteMany({});

  const hash = (pw) => bcrypt.hash(pw, 12);

  // ── Users ─────────────────────────────────────
  const users = await User.insertMany([
    {
      firstName: 'Bipin', lastName: 'Jayasingh', email: 'admin@cvr.ac.in',
      password: await hash('Admin@123'),
      role: 'admin', department: 'IT', isActive: true
    },
    {
      firstName: 'Balaji', lastName: 'Dara', email: '24b81a1210@cvr.ac.in',
      password: await hash('Student@123'),
      role: 'student', rollNumber: '24B81A1210', department: 'IT',
      batch: '2024-2028', year: 1, section: 'A',
      skills: ['Python', 'React', 'Node.js', 'TensorFlow'],
      interests: ['AI/ML', 'Web Dev'],
      stats: { totalRegistrations: 12, verifiedCerts: 8, hackathonWins: 3 }
    },
    {
      firstName: 'Eshwar', lastName: 'Muraharishetti', email: '24b81a1215@cvr.ac.in',
      password: await hash('Student@123'),
      role: 'student', rollNumber: '24B81A1215', department: 'IT',
      batch: '2024-2028', year: 1, section: 'A',
      skills: ['React', 'Node.js', 'MongoDB'],
      interests: ['Web Dev', 'Cloud'],
      stats: { totalRegistrations: 8, verifiedCerts: 6, hackathonWins: 2 }
    },
    {
      firstName: 'Vinay', lastName: 'Manchana', email: '24b81a1263@cvr.ac.in',
      password: await hash('Student@123'),
      role: 'student', rollNumber: '24B81A1263', department: 'IT',
      batch: '2024-2028', year: 1, section: 'B',
      skills: ['Python', 'Flask', 'TensorFlow'],
      interests: ['AI/ML', 'IoT'],
      stats: { totalRegistrations: 5, verifiedCerts: 4, hackathonWins: 1 }
    },
    {
      firstName: 'Tech', lastName: 'Organizer', email: 'organizer@iith.ac.in',
      password: await hash('Organizer@123'),
      role: 'organizer', isActive: true
    }
  ]);

  console.log(`✅ Seeded ${users.length} users`);

  // ── Events ────────────────────────────────────
  const organizer = users.find(u => u.role === 'organizer');
  const admin = users.find(u => u.role === 'admin');

  const events = await Event.insertMany([
    {
      title: 'TechSpark AI Challenge 2025',
      description: 'A 48-hour hackathon focused on AI/ML solutions for real-world problems. Build models, pitch ideas, win prizes.',
      organizer: 'IIT Hyderabad',
      postedBy: organizer._id,
      category: 'AI/ML',
      tags: ['Python', 'TensorFlow', 'NLP', 'Computer Vision'],
      mode: 'Hybrid',
      venue: 'IIT Hyderabad + Online',
      registrationDeadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      eventStartDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      eventEndDate: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000),
      duration: '48 Hours',
      teamSize: { min: 2, max: 4 },
      prize: '₹50,000',
      bannerEmoji: '🤖',
      bannerColor: 'linear-gradient(135deg,#1a0533,#2d1b69)',
      status: 'live',
      registrationCount: 128
    },
    {
      title: 'BuildFast Hackathon',
      description: 'Build a full-stack web application in 24 hours. MERN stack preferred. Open problem statements.',
      organizer: 'DevCircle Hyderabad',
      postedBy: organizer._id,
      category: 'Web Dev',
      tags: ['React', 'Node.js', 'MongoDB', 'Express'],
      mode: 'Offline',
      venue: 'Hyderabad Tech Hub',
      registrationDeadline: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000),
      duration: '24 Hours',
      teamSize: { min: 1, max: 3 },
      prize: '₹25,000',
      bannerEmoji: '🌐',
      bannerColor: 'linear-gradient(135deg,#001a33,#003366)',
      status: 'upcoming',
      registrationCount: 84
    },
    {
      title: 'IoT Innovators Cup',
      description: 'Design and prototype IoT solutions for smart agriculture, healthcare, or smart cities.',
      organizer: 'Smart Bharat Foundation',
      postedBy: admin._id,
      category: 'IoT',
      tags: ['Arduino', 'Raspberry Pi', 'C++', 'Firebase', 'MQTT'],
      mode: 'Online',
      registrationDeadline: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000),
      duration: '36 Hours',
      teamSize: { min: 2, max: 5 },
      prize: '₹30,000',
      bannerEmoji: '📡',
      bannerColor: 'linear-gradient(135deg,#001a10,#003320)',
      status: 'upcoming',
      registrationCount: 67
    },
    {
      title: 'CyberShield CTF 2025',
      description: 'National level Capture The Flag competition. Categories: Web Exploitation, Cryptography, Forensics, Reverse Engineering.',
      organizer: 'CERT-In',
      postedBy: admin._id,
      category: 'Security',
      tags: ['CTF', 'Pentesting', 'Cryptography', 'Linux', 'Python'],
      mode: 'Online',
      registrationDeadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      duration: '24 Hours',
      teamSize: { min: 1, max: 4 },
      prize: '₹1,00,000',
      bannerEmoji: '🔐',
      bannerColor: 'linear-gradient(135deg,#1a0015,#33002a)',
      status: 'closing_soon',
      registrationCount: 203
    },
    {
      title: 'Smart India Hackathon 2025',
      description: 'India\'s biggest hackathon. Solve real government problem statements across sectors: Healthcare, Agriculture, Education, Smart Cities.',
      organizer: 'Ministry of Education, Govt of India',
      postedBy: admin._id,
      category: 'Open',
      tags: ['Any Stack', 'Problem Solving', 'Social Impact'],
      mode: 'Offline',
      registrationDeadline: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      duration: '36 Hours',
      teamSize: { min: 6, max: 6 },
      prize: '₹1,00,000',
      bannerEmoji: '🚀',
      bannerColor: 'linear-gradient(135deg,#0a0020,#150040)',
      status: 'closed',
      registrationCount: 512
    }
  ]);

  console.log(`✅ Seeded ${events.length} events`);
  console.log('\n🔑 Login credentials:');
  console.log('  Admin:     admin@cvr.ac.in      | Admin@123');
  console.log('  Student 1: 24b81a1210@cvr.ac.in | Student@123');
  console.log('  Student 2: 24b81a1215@cvr.ac.in | Student@123');
  console.log('  Organizer: organizer@iith.ac.in  | Organizer@123');

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch(err => { console.error(err); process.exit(1); });
