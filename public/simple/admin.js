// Проверка авторизации при загрузке
document.addEventListener('DOMContentLoaded', function() {
  checkAuth();
  if (window.adminAuthenticated) {
    loadSettings();
    loadPhotos();
    loadVideos();
    loadGuests();
  }

  // Цвет предпросмотр
  const colorInput = document.getElementById('backgroundColor');
  const colorPreview = document.getElementById('colorPreview');
  if (colorInput && colorPreview) {
    colorInput.addEventListener('input', function() {
      colorPreview.textContent = this.value;
    });
  }
});

// Проверка авторизации
function checkAuth() {
  const adminData = JSON.parse(localStorage.getItem('weddingAdmin')) || { username: 'admin', password: 'admin123' };
  const isLoggedIn = localStorage.getItem('weddingAdminLoggedIn');

  if (isLoggedIn === 'true') {
    window.adminAuthenticated = true;
    showAdminPanel();
  } else {
    window.adminAuthenticated = false;
    document.getElementById('authPage').style.display = 'flex';
    document.getElementById('adminPanel').classList.remove('active');
  }
}

// Вход
function login(event) {
  event.preventDefault();

  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  const adminData = JSON.parse(localStorage.getItem('weddingAdmin')) || { username: 'admin', password: 'admin123' };

  if (username === adminData.username && password === adminData.password) {
    localStorage.setItem('weddingAdminLoggedIn', 'true');
    window.adminAuthenticated = true;
    showAdminPanel();
    loadSettings();
    loadPhotos();
    loadVideos();
    loadGuests();
  } else {
    showMessage('loginMessage', '❌ Неверные данные', 'error');
  }
}

// Выход
function logout() {
  localStorage.removeItem('weddingAdminLoggedIn');
  window.adminAuthenticated = false;
  document.getElementById('authPage').style.display = 'flex';
  document.getElementById('adminPanel').classList.remove('active');
}

// Показать админ панель
function showAdminPanel() {
  document.getElementById('authPage').style.display = 'none';
  document.getElementById('adminPanel').classList.add('active');
}

// Переключение табов
function showTab(tabName) {
  document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
  document.querySelectorAll('.admin-nav button').forEach(btn => btn.classList.remove('active'));

  document.getElementById('tab-content-' + tabName).classList.add('active');
  document.getElementById('tab-' + tabName).classList.add('active');

  if (tabName === 'photos') loadPhotos();
  if (tabName === 'videos') loadVideos();
  if (tabName === 'guests') loadGuests();
}

// Загрузка настроек
function loadSettings() {
  const settings = JSON.parse(localStorage.getItem('weddingSettings')) || getDefaultSettings();

  document.getElementById('groomName').value = settings.groomName || '';
  document.getElementById('brideName').value = settings.brideName || '';
  document.getElementById('groomBio').value = settings.groomBio || '';
  document.getElementById('brideBio').value = settings.brideBio || '';
  document.getElementById('weddingDate').value = settings.weddingDate || '';
  document.getElementById('weddingTime').value = settings.weddingTime || '';
  document.getElementById('weddingLocation').value = settings.weddingLocation || '';
  document.getElementById('weddingDescription').value = settings.weddingDescription || '';
  document.getElementById('backgroundColor').value = settings.backgroundColor || '#f8f1e8';
  document.getElementById('backgroundImage').value = settings.backgroundImage || '';

  document.getElementById('colorPreview').textContent = settings.backgroundColor || '#f8f1e8';

  // Показываем превью фото приглашения
  const previewContainer = document.getElementById('invitationImagePreviewContainer');
  const previewImg = document.getElementById('invitationImagePreview');
  if (settings.invitationImage) {
    previewImg.src = settings.invitationImage;
    previewContainer.style.display = 'block';
  } else {
    previewContainer.style.display = 'none';
  }
}

// Настройки по умолчанию
function getDefaultSettings() {
  return {
    groomName: 'Иван Иванов',
    groomBio: 'Иван родился и вырос в Нижнем Тагиле. Он работает инженером и увлекается фотографией.',
    brideName: 'Анна Петрова',
    brideBio: 'Анна - талантливая дизайнер интерьеров. Она обожает искусство, цветы и уютные вечера.',
    weddingDate: '2024-06-15',
    weddingTime: '14:00',
    weddingLocation: 'Нижний Тагил, ул. Ленина 5',
    weddingDescription: 'Дорогие друзья и семья! Мы рады пригласить вас разделить с нами этот особенный день!',
    backgroundColor: '#f8f1e8',
    backgroundImage: '',
    invitationImage: ''
  };
}

// Сохранение настроек
function saveSettings(event) {
  event.preventDefault();

  const formData = new FormData(document.getElementById('settingsForm'));
  const settings = {};
  formData.forEach((value, key) => {
    settings[key] = value;
  });

  localStorage.setItem('weddingSettings', JSON.stringify(settings));

  showMessage('settingsMessage', '✅ Настройки сохранены!', 'success');
}

// Загрузка фото приглашения
function uploadInvitationImage(input) {
  const file = input.files[0];
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    alert('Размер фото не должен превышать 5MB');
    return;
  }

  document.getElementById('invitationImageFileName').textContent = file.name;

  const reader = new FileReader();
  reader.onload = function(e) {
    const imageData = e.target.result;

    // Сохраняем в настройки
    const settings = JSON.parse(localStorage.getItem('weddingSettings')) || getDefaultSettings();
    settings.invitationImage = imageData;
    localStorage.setItem('weddingSettings', JSON.stringify(settings));

    // Обновляем превью
    const previewContainer = document.getElementById('invitationImagePreviewContainer');
    const previewImg = document.getElementById('invitationImagePreview');
    previewImg.src = imageData;
    previewContainer.style.display = 'block';

    showMessage('settingsMessage', '✅ Фото приглашения загружено!', 'success');
    document.getElementById('invitationImageFileName').textContent = '';
    input.value = '';
  };
  reader.readAsDataURL(file);
}

// Загрузка фото
function loadPhotos() {
  const photos = JSON.parse(localStorage.getItem('weddingPhotos')) || [];

  const gallery = document.getElementById('photoGallery');

  if (photos.length === 0) {
    gallery.innerHTML = '<div class="message">Нет загруженных фото. Загрузите первые фото!</div>';
    return;
  }

  gallery.innerHTML = photos.map((photo, index) => `
    <div class="gallery-item">
      <img src="${photo.data}" alt="${photo.name}">
      <button class="edit-btn" onclick="editPhoto(${index})" title="Редактировать">✏️</button>
      <button class="delete-btn" onclick="deletePhoto(${index})" title="Удалить">×</button>
    </div>
  `).join('');
}

// Загрузка видео
function loadVideos() {
  const videos = JSON.parse(localStorage.getItem('weddingVideos')) || [];

  const gallery = document.getElementById('videoGallery');

  if (videos.length === 0) {
    gallery.innerHTML = '<div class="message">Нет загруженных видео. Загрузите первое видео!</div>';
    return;
  }

  gallery.innerHTML = videos.map((video, index) => `
    <div class="gallery-item">
      <video src="${video.data}" controls></video>
      <button class="edit-btn" onclick="editVideo(${index})" title="Редактировать">✏️</button>
      <button class="delete-btn" onclick="deleteVideo(${index})" title="Удалить">×</button>
    </div>
  `).join('');
}

// Загрузка гостей
function loadGuests() {
  const guests = JSON.parse(localStorage.getItem('weddingGuests')) || [];

  const tbody = document.getElementById('guestsTable');
  document.getElementById('guestCount').textContent = guests.length;

  if (guests.length === 0) {
    tbody.innerHTML = '<tr><td colspan="3" class="message">Пока нет подтверждений</td></tr>';
    return;
  }

  tbody.innerHTML = guests.map(guest => `
    <tr>
      <td>${guest.firstName}</td>
      <td>${guest.lastName}</td>
      <td>${new Date(guest.createdAt).toLocaleString('ru-RU')}</td>
    </tr>
  `).join('');
}

// Загрузка фото через форму
function uploadPhoto(event) {
  event.preventDefault();

  const fileInput = document.getElementById('photoFile');
  const description = document.getElementById('photoDescription').value;
  const file = fileInput.files[0];

  if (!file) {
    alert('Выберите файл');
    return;
  }

  // Проверка размера (макс 2MB для localStorage)
  if (file.size > 2 * 1024 * 1024) {
    alert('Размер фото не должен превышать 2MB');
    return;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    const photos = JSON.parse(localStorage.getItem('weddingPhotos')) || [];
    photos.push({
      data: e.target.result,
      name: file.name,
      description: description,
      type: 'image',
      createdAt: new Date().toISOString()
    });
    localStorage.setItem('weddingPhotos', JSON.stringify(photos));

    document.getElementById('photoUploadForm').reset();
    document.getElementById('photoFileName').textContent = '';
    showMessage('photoMessage', '✅ Фото загружено!', 'success');
    loadPhotos();
  };
  reader.readAsDataURL(file);
}

// Загрузка видео через форму
function uploadVideo(event) {
  event.preventDefault();

  const fileInput = document.getElementById('videoFile');
  const description = document.getElementById('videoDescription').value;
  const file = fileInput.files[0];

  if (!file) {
    alert('Выберите файл');
    return;
  }

  // Проверка размера (макс 5MB для localStorage)
  if (file.size > 5 * 1024 * 1024) {
    alert('Размер видео не должен превышать 5MB. Попробуйте сжать видео или использовать более короткое.');
    return;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    const videos = JSON.parse(localStorage.getItem('weddingVideos')) || [];
    videos.push({
      data: e.target.result,
      name: file.name,
      description: description,
      type: 'video',
      createdAt: new Date().toISOString()
    });
    localStorage.setItem('weddingVideos', JSON.stringify(videos));

    document.getElementById('videoUploadForm').reset();
    document.getElementById('videoFileName').textContent = '';
    showMessage('videoMessage', '✅ Видео загружено!', 'success');
    loadVideos();
  };
  reader.readAsDataURL(file);
}

// Удалить фото
function deletePhoto(index) {
  if (!confirm('Удалить это фото?')) return;

  const photos = JSON.parse(localStorage.getItem('weddingPhotos')) || [];
  photos.splice(index, 1);
  localStorage.setItem('weddingPhotos', JSON.stringify(photos));
  loadPhotos();
}

// Удалить видео
function deleteVideo(index) {
  if (!confirm('Удалить это видео?')) return;

  const videos = JSON.parse(localStorage.getItem('weddingVideos')) || [];
  videos.splice(index, 1);
  localStorage.setItem('weddingVideos', JSON.stringify(videos));
  loadVideos();
}

// Редактировать фото
let currentEditIndex = null;
let currentEditType = null;

function editPhoto(index) {
  currentEditIndex = index;
  currentEditType = 'photo';

  const photos = JSON.parse(localStorage.getItem('weddingPhotos')) || [];
  document.getElementById('editDescription').value = photos[index].description || '';

  document.getElementById('editModal').classList.add('active');
}

function editVideo(index) {
  currentEditIndex = index;
  currentEditType = 'video';

  const videos = JSON.parse(localStorage.getItem('weddingVideos')) || [];
  document.getElementById('editDescription').value = videos[index].description || '';

  document.getElementById('editModal').classList.add('active');
}

function closeEditModal() {
  document.getElementById('editModal').classList.remove('active');
  currentEditIndex = null;
  currentEditType = null;
}

function saveDescription(event) {
  event.preventDefault();

  const newDescription = document.getElementById('editDescription').value;

  if (currentEditType === 'photo') {
    const photos = JSON.parse(localStorage.getItem('weddingPhotos')) || [];
    photos[currentEditIndex].description = newDescription;
    localStorage.setItem('weddingPhotos', JSON.stringify(photos));
    loadPhotos();
  } else if (currentEditType === 'video') {
    const videos = JSON.parse(localStorage.getItem('weddingVideos')) || [];
    videos[currentEditIndex].description = newDescription;
    localStorage.setItem('weddingVideos', JSON.stringify(videos));
    loadVideos();
  }

  closeEditModal();
}

// Очистить гостей
function clearGuests() {
  if (!confirm('Вы уверены, что хотите удалить всех гостей?')) return;

  localStorage.removeItem('weddingGuests');
  loadGuests();
}

// Смена пароля
function changePassword(event) {
  event.preventDefault();

  const currentPassword = document.getElementById('currentPassword').value;
  const newPassword = document.getElementById('newPassword').value;
  const confirmPassword = document.getElementById('confirmPassword').value;

  if (newPassword !== confirmPassword) {
    showMessage('securityMessage', '❌ Новые пароли не совпадают', 'error');
    return;
  }

  if (newPassword.length < 6) {
    showMessage('securityMessage', '❌ Пароль должен быть не менее 6 символов', 'error');
    return;
  }

  const adminData = JSON.parse(localStorage.getItem('weddingAdmin')) || { username: 'admin', password: 'admin123' };

  if (currentPassword !== adminData.password) {
    showMessage('securityMessage', '❌ Текущий пароль неверен', 'error');
    return;
  }

  // Сохраняем новый пароль
  adminData.password = newPassword;
  localStorage.setItem('weddingAdmin', JSON.stringify(adminData));

  showMessage('securityMessage', '✅ Пароль успешно изменён!', 'success');
  document.getElementById('passwordForm').reset();
}

// Показать сообщение
function showMessage(elementId, message, type) {
  let messageDiv = document.getElementById(elementId);
  if (!messageDiv) {
    messageDiv = document.createElement('div');
    messageDiv.id = elementId;
    messageDiv.style.marginBottom = '20px';
    messageDiv.parentElement.insertBefore(messageDiv, messageDiv.parentElement.firstChild);
  }

  messageDiv.innerHTML = `<div class="alert alert-${type}">${message}</div>`;

  setTimeout(() => {
    messageDiv.innerHTML = '';
  }, 5000);
}
