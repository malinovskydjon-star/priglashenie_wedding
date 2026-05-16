const express = require('express');
const cors = require('cors');
const session = require('express-session');
const path = require('path');
const multer = require('multer');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 8080;
const bcrypt = require('bcryptjs');

// Пути для данных и загрузок
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname);
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(__dirname, '../public/uploads');

// Создаем директории для загрузок
const PHOTOS_DIR = path.join(UPLOADS_DIR, 'photos');
const VIDEOS_DIR = path.join(UPLOADS_DIR, 'videos');

const fs = require('fs');
if (!fs.existsSync(PHOTOS_DIR)) fs.mkdirSync(PHOTOS_DIR, { recursive: true });
if (!fs.existsSync(VIDEOS_DIR)) fs.mkdirSync(VIDEOS_DIR, { recursive: true });

// Простая in-memory защита от брутфорса: лимит попыток входа
const loginAttempts = new Map();
const MAX_ATTEMPTS = 5;
const LOCKOUT_TIME_MS = 15 * 60 * 1000; // 15 минут

function getClientIp(req) {
  return req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(ip) {
  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (!record) return { allowed: true, remaining: MAX_ATTEMPTS - 1 };
  if (record.count >= MAX_ATTEMPTS && now - record.lastAttempt < LOCKOUT_TIME_MS) {
    const retryAfter = Math.ceil((LOCKOUT_TIME_MS - (now - record.lastAttempt)) / 1000);
    return { allowed: false, retryAfter };
  }
  if (now - record.lastAttempt > LOCKOUT_TIME_MS) {
    record.count = 0;
  }
  return { allowed: true, remaining: MAX_ATTEMPTS - record.count - 1 };
}

function recordFailedAttempt(ip) {
  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (!record) {
    loginAttempts.set(ip, { count: 1, lastAttempt: now });
  } else {
    record.count += 1;
    record.lastAttempt = now;
  }
}

function clearAttempts(ip) {
  loginAttempts.delete(ip);
}

// Базовые security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, '../public')));
app.use(session({
  secret: process.env.SESSION_SECRET || 'wedding-site-long-secret-' + crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, httpOnly: true, maxAge: 24 * 60 * 60 * 1000 }
}));

// Настройка multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'photo') {
      cb(null, PHOTOS_DIR);
    } else if (file.fieldname === 'video') {
      cb(null, VIDEOS_DIR);
    } else {
      cb(null, UPLOADS_DIR);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

// Статические файлы загрузок
app.use('/uploads', express.static(UPLOADS_DIR));

// Отправка email
async function sendEmailNotification(email, firstName, lastName, comment) {
  const settings = await db.getSettings();
  
  if (!settings.smtpUser || !settings.smtpPassword) {
    console.log('SMTP не настроен, email не отправлен');
    return;
  }
  
  const transporter = nodemailer.createTransport({
    host: settings.smtpHost || 'smtp.gmail.com',
    port: settings.smtpPort || 587,
    secure: false,
    auth: { user: settings.smtpUser, pass: settings.smtpPassword }
  });
  
  const commentHtml = comment ? `<p><strong>Комментарий:</strong> ${comment}</p>` : '';
  const mailOptions = {
    from: settings.smtpUser,
    to: settings.notificationEmail,
    subject: 'ПРИГЛАШЕНИЕ ПРИНЯТО',
    html: `
      <h2>Подтверждение присутствия на свадьбе</h2>
      <p>Гость подтвердил своё присутствие:</p>
      <p><strong>Имя:</strong> ${firstName}</p>
      <p><strong>Фамилия:</strong> ${lastName}</p>
      ${commentHtml}
      <p>Время: ${new Date().toLocaleString('ru-RU')}</p>
    `
  };
  
  transporter.sendMail(mailOptions, (error, info) => {
    if (error) console.error('Ошибка email:', error);
    else console.log('Email отправлен:', info.response);
  });
}

// Отправка email для восстановления пароля
async function sendResetEmail(email, resetToken) {
  const settings = await db.getSettings();
  
  if (!settings.smtpUser || !settings.smtpPassword) {
    console.log('SMTP не настроен, email для восстановления не отправлен');
    return { success: false, error: 'SMTP не настроен' };
  }
  
  const transporter = nodemailer.createTransport({
    host: settings.smtpHost || 'smtp.gmail.com',
    port: settings.smtpPort || 587,
    secure: false,
    auth: { user: settings.smtpUser, pass: settings.smtpPassword }
  });
  
  const resetUrl = `http://localhost:${PORT}/admin.html?reset=${resetToken}`;
  
  const mailOptions = {
    from: settings.smtpUser,
    to: email,
    subject: 'Восстановление пароля - Свадебный сайт',
    html: `
      <h2>Восстановление пароля</h2>
      <p>Вы запросили восстановление пароля для админ-панели свадебного сайта.</p>
      <p>Для сброса пароля перейдите по ссылке:</p>
      <p><a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#d4a574,#9c6644);color:#fff;text-decoration:none;border-radius:8px;">Сбросить пароль</a></p>
      <p>Или скопируйте ссылку: <code>${resetUrl}</code></p>
      <p style="color:#999;font-size:0.9rem;">Ссылка действительна 1 час. Если вы не запрашивали восстановление, проигнорируйте это письмо.</p>
    `
  };
  
  return new Promise((resolve) => {
    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        console.error('Ошибка email:', error);
        resolve({ success: false, error: error.message });
      } else {
        console.log('Email для восстановления отправлен:', info.response);
        resolve({ success: true });
      }
    });
  });
}

// API Routes
app.get('/api/settings', async (req, res) => {
  try {
    const settings = await db.getSettings();
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/settings', async (req, res) => {
  if (!req.session?.admin) return res.status(401).json({ error: 'Требуется авторизация' });
  try {
    await db.updateSettings(req.body);
    res.json({ success: true, message: 'Настройки сохранены' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/upload/photo', upload.single('photo'), async (req, res) => {
  if (!req.session?.admin) return res.status(401).json({ error: 'Требуется авторизация' });
  if (!req.file) return res.status(400).json({ error: 'Файл не загружен' });
  try {
    const photo = await db.addPhoto({
      filename: req.file.filename,
      originalName: req.file.originalname,
      path: `/uploads/photos/${req.file.filename}`,
      description: req.body.description || ''
    });
    res.json({ success: true, photo });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/upload/video', upload.single('video'), async (req, res) => {
  if (!req.session?.admin) return res.status(401).json({ error: 'Требуется авторизация' });
  if (!req.file) return res.status(400).json({ error: 'Файл не загружен' });
  try {
    const video = await db.addVideo({
      filename: req.file.filename,
      originalName: req.file.originalname,
      path: `/uploads/videos/${req.file.filename}`,
      description: req.body.description || '',
      type: 'file'
    });
    res.json({ success: true, video });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/videos/embed', async (req, res) => {
  if (!req.session?.admin) return res.status(401).json({ error: 'Требуется авторизация' });
  const { embedCode, description } = req.body;
  if (!embedCode) return res.status(400).json({ error: 'Вставьте код видео' });
  try {
    const video = await db.addVideo({
      embedCode,
      description: description || '',
      type: 'embed'
    });
    res.json({ success: true, video });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/photos', async (req, res) => {
  try {
    const photos = await db.getPhotos();
    res.json(photos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/videos', async (req, res) => {
  try {
    const videos = await db.getVideos();
    res.json(videos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
  
app.delete('/api/photos/:id', async (req, res) => {
  if (!req.session?.admin) return res.status(401).json({ error: 'Требуется авторизация' });
  try {
    await db.deletePhoto(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/videos/:id', async (req, res) => {
  if (!req.session?.admin) return res.status(401).json({ error: 'Требуется авторизация' });
  try {
    await db.deleteVideo(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/rsvp', async (req, res) => {
  if (!req.session?.admin) return res.status(401).json({ error: 'Требуется авторизация' });
  try {
    const guests = await db.getGuests();
    res.json(guests);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/rsvp', async (req, res) => {
  const { firstName, lastName, confirmed, comment } = req.body;
  if (!firstName || !lastName) return res.status(400).json({ error: 'Заполните все поля' });
  try {
    await db.addGuest({ firstName, lastName, confirmed: confirmed !== false, comment: comment || '' });
    const settings = await db.getSettings();
    if (confirmed && settings.notificationEmail) {
      await sendEmailNotification(settings.notificationEmail, firstName, lastName, comment);
    }
    res.json({ success: true, message: confirmed ? 'Спасибо за подтверждение!' : 'Мы поняли' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/login', async (req, res) => {
  const { username, password } = req.body;
  const clientIp = getClientIp(req);
  const limit = checkRateLimit(clientIp);

  if (!limit.allowed) {
    return res.status(429).json({ error: 'Слишком много попыток. Попробуйте позже.', retryAfter: limit.retryAfter });
  }

  try {
    const admin = await db.getAdmin(username);
    if (admin && bcrypt.compareSync(password, admin.password)) {
      clearAttempts(clientIp);
      req.session.admin = true;
      res.json({ success: true, message: 'Авторизация успешна' });
    } else {
      recordFailedAttempt(clientIp);
      res.status(401).json({ error: 'Неверные данные' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
  
app.post('/api/admin/password', async (req, res) => {
  if (!req.session?.admin) return res.status(401).json({ error: 'Требуется авторизация' });

  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Заполните текущий и новый пароль' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Новый пароль должен быть не менее 6 символов' });
  }

  try {
    const admin = await db.getAdmin('admin');
    if (!admin || !bcrypt.compareSync(currentPassword, admin.password)) {
      return res.status(403).json({ error: 'Текущий пароль неверен' });
    }
    const newHash = bcrypt.hashSync(newPassword, 10);
    await db.updateAdminPassword(newHash);
    res.json({ success: true, message: 'Пароль изменён' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

app.get('/api/admin/auth', (req, res) => {
  res.json({ authenticated: !!(req.session?.admin) });
});

// Восстановление пароля
app.post('/api/admin/forgot-password', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Укажите email' });
  
  const settings = await db.getSettings();
  if (!settings.notificationEmail) {
    return res.status(400).json({ error: 'Email для восстановления не настроен' });
  }
  if (email !== settings.notificationEmail) {
    return res.status(400).json({ error: 'Email не совпадает' });
  }
  
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 час
  
  await db.createResetToken(token, expiresAt);
  const result = await sendResetEmail(settings.notificationEmail, token);
  
  if (result.success) {
    res.json({ success: true, message: 'Ссылка для восстановления отправлена' });
  } else {
    res.status(500).json({ error: result.error || 'Ошибка отправки email' });
  }
});

app.get('/api/admin/reset-token', async (req, res) => {
  const { token } = req.query;
  if (!token) return res.status(400).json({ valid: false });
  
  const tokenObj = await db.getResetToken(token);
  res.json({ valid: !!tokenObj });
});

app.post('/api/admin/reset-password', async (req, res) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword) return res.status(400).json({ error: 'Токен и пароль обязательны' });
  if (newPassword.length < 6) return res.status(400).json({ error: 'Пароль минимум 6 символов' });
  
  const tokenObj = await db.getResetToken(token);
  if (!tokenObj) return res.status(400).json({ error: 'Ссылка недействительна или истекла' });
  
  await db.updateAdminPassword(bcrypt.hashSync(newPassword, 10));
  await db.useResetToken(token);
  res.json({ success: true, message: 'Пароль успешно изменён' });
});

// PIN-код для настроек
app.post('/api/admin/pin', (req, res) => {
  const { pin } = req.body;
  if (pin === '255873') {
    req.session.pinVerified = true;
    res.json({ success: true });
  } else {
    res.status(403).json({ error: 'Неверный PIN-код' });
  }
});

app.get('/api/admin/pin', (req, res) => {
  res.json({ verified: !!(req.session?.pinVerified) });
});

// Запуск
db.initialize(() => {
  app.listen(PORT, () => {
    console.log(`🎉 Свадебный сайт запущен: http://localhost:${PORT}`);
    console.log(`🔐 Админ-панель: http://localhost:${PORT}/admin.html`);
    console.log(`👤 Логин: admin | Пароль: admin123`);
  });
});
