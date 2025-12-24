import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import sequelize from './db.js';
import User from './models/User.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join('./uploads')));

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = './uploads';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}${ext}`);
  }
});
const upload = multer({ storage });

// Sync DB
await sequelize.sync({ alter: true });

// CRUD Routes
// Create user
app.post('/users', async (req, res) => {
  try {
    const { user_name, email } = req.body;
    const user = await User.create({ user_name, email });
    res.json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Read all users
app.get('/users', async (req, res) => {
  const users = await User.findAll();
  res.json(users);
});

// Read single user
app.get('/users/:id', async (req, res) => {
  const user = await User.findByPk(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// Update user
app.put('/users/:id', async (req, res) => {
  const user = await User.findByPk(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const { user_name, email } = req.body;
  await user.update({ user_name, email });
  res.json(user);
});

// Delete user
app.delete('/users/:id', async (req, res) => {
  const user = await User.findByPk(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  // Delete image file if exists
  if (user.img) {
    const filePath = path.join('./uploads', user.img);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }

  await user.destroy();
  res.json({ message: 'User deleted' });
});

// Upload image (only one)
app.post('/users/:id/upload', upload.single('img'), async (req, res) => {
  const user = await User.findByPk(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.img) return res.status(400).json({ error: 'User already has an image' });

  await user.update({ img: req.file.filename });
  res.json({ message: 'Image uploaded', img: req.file.filename });
});

// Start server
app.listen(3000, () => console.log('Server running on http://localhost:3000'));
