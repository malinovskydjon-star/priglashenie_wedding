const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname);
const DATA_FILE = path.join(DATA_DIR, 'data.json');

// Создаем директорию для данных если её нет
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readData() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    }
  } catch (err) {
    console.error('Ошибка чтения:', err);
  }
  return getDefaultData();
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function getDefaultData() {
  return {
    settings: {
      groomName: 'Иван Иванов',
      groomBio: 'Иван родился и вырос в Нижнем Тагиле. Он работает инженером и увлекается фотографией.',
      brideName: 'Анна Петрова',
      brideBio: 'Анна - талантливая дизайнер интерьеров. Она обожает искусство и цветы.',
      weddingDate: '2024-06-15',
      weddingTime: '14:00',
      weddingLocation: 'Нижний Тагил, ул. Ленина 5',
      weddingDescription: 'Дорогие друзья! Приглашаем вас разделить с нами этот особенный день!',
      backgroundColor: '#f8f1e8',
      backgroundImage: '',
      invitationImage: '',
      groomImage: '',
      brideImage: '',
      notificationEmail: '',
      smtpHost: 'smtp.gmail.com',
      smtpPort: '587',
      smtpUser: '',
      smtpPassword: ''
    },
    photos: [],
    videos: [],
    guests: [],
    resetTokens: [],
    admin: { username: 'admin', password: bcrypt.hashSync('admin123', 10) }
  };
}

function initialize(callback) {
  if (!fs.existsSync(DATA_FILE)) {
    writeData(getDefaultData());
    console.log('Файл данных создан:', DATA_FILE);
  }
  if (callback) callback();
}

async function getSettings() { return readData().settings; }
async function updateSettings(settings) {
  const data = readData();
  data.settings = { ...data.settings, ...settings };
  writeData(data);
}

async function getPhotos() { return readData().photos || []; }
async function addPhoto(photo) {
  const data = readData();
  if (!data.photos) data.photos = [];
  photo.id = Date.now();
  photo.createdAt = new Date().toISOString();
  data.photos.unshift(photo);
  writeData(data);
  return photo;
}
async function deletePhoto(id) {
  const data = readData();
  data.photos = data.photos.filter(p => p.id != id);
  writeData(data);
}

async function getVideos() { return readData().videos || []; }
async function addVideo(video) {
  const data = readData();
  if (!data.videos) data.videos = [];
  video.id = Date.now();
  video.createdAt = new Date().toISOString();
  data.videos.unshift(video);
  writeData(data);
  return video;
}
async function deleteVideo(id) {
  const data = readData();
  data.videos = data.videos.filter(v => v.id != id);
  writeData(data);
}

async function getGuests() { return readData().guests || []; }
async function addGuest(guest) {
  const data = readData();
  if (!data.guests) data.guests = [];
  guest.id = Date.now();
  guest.createdAt = new Date().toISOString();
  data.guests.push(guest);
  writeData(data);
  return guest;
}

async function getAdmin(username) {
  const data = readData();
  return username === data.admin.username ? data.admin : null;
}

async function updateAdminPassword(newPasswordHash) {
  const data = readData();
  data.admin.password = newPasswordHash;
  writeData(data);
}

// Токены восстановления пароля
async function createResetToken(token, expiresAt) {
  const data = readData();
  if (!data.resetTokens) data.resetTokens = [];
  data.resetTokens.push({ token, expiresAt, used: false });
  writeData(data);
}

async function getResetToken(token) {
  const data = readData();
  if (!data.resetTokens) return null;
  return data.resetTokens.find(t => t.token === token && !t.used);
}

async function useResetToken(token) {
  const data = readData();
  if (!data.resetTokens) return false;
  const tokenObj = data.resetTokens.find(t => t.token === token);
  if (tokenObj) {
    tokenObj.used = true;
    writeData(data);
    return true;
  }
  return false;
}

async function deleteExpiredTokens() {
  const data = readData();
  if (!data.resetTokens) return;
  const now = new Date().toISOString();
  data.resetTokens = data.resetTokens.filter(t => t.expiresAt > now);
  writeData(data);
}

module.exports = { initialize, getSettings, updateSettings, getPhotos, addPhoto, deletePhoto, getVideos, addVideo, deleteVideo, getGuests, addGuest, getAdmin, updateAdminPassword, createResetToken, getResetToken, useResetToken, deleteExpiredTokens };
