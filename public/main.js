// Загрузка настроек и контента
document.addEventListener('DOMContentLoaded', function() {
  loadSettings();
  loadPhotos();
  loadVideos();
  loadInvitationImage();
  initMap();
});

// Загрузка фото приглашения
async function loadInvitationImage() {
  try {
    const response = await fetch('/api/settings');
    const settings = await response.json();
    
    if (settings.invitationImage) {
      const imgContainer = document.getElementById('invitationImageContainer');
      const img = document.getElementById('invitationImage');
      img.src = settings.invitationImage;
      imgContainer.style.display = 'block';
    }
  } catch (error) {
    console.error('Ошибка загрузки фото приглашения:', error);
  }
}

// Загрузка настроек с сервера
async function loadSettings() {
  try {
    const response = await fetch('/api/settings');
    const settings = await response.json();
    
    document.getElementById('groomName').textContent = settings.groomName || 'Иван Иванов';
    document.getElementById('groomBio').textContent = settings.groomBio || 'История жениха...';
    document.getElementById('brideName').textContent = settings.brideName || 'Анна Петрова';
    document.getElementById('brideBio').textContent = settings.brideBio || 'История невесты...';
    document.getElementById('weddingDescription').textContent = settings.weddingDescription || 'Приглашаем вас разделить с нами этот особенный день!';
    document.getElementById('invitationLocation').textContent = settings.weddingLocation || 'Нижний Тагил, ул. Ленина 5';
    
    const weddingDate = new Date(settings.weddingDate);
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('weddingDate').textContent = weddingDate.toLocaleDateString('ru-RU', options);
    document.getElementById('invitationDate').textContent = weddingDate.toLocaleDateString('ru-RU', options);
    document.getElementById('invitationTime').textContent = settings.weddingTime || '14:00';
    
    document.getElementById('currentYear').textContent = new Date().getFullYear();
    
    // Фото жениха
    if (settings.groomImage) {
      const container = document.getElementById('groomPhotoContainer');
      const img = document.getElementById('groomPhoto');
      img.src = settings.groomImage;
      container.style.display = 'block';
    }
    
    // Фото невесты
    if (settings.brideImage) {
      const container = document.getElementById('bridePhotoContainer');
      const img = document.getElementById('bridePhoto');
      img.src = settings.brideImage;
      container.style.display = 'block';
    }
    
    if (settings.backgroundColor) {
      document.body.style.backgroundColor = settings.backgroundColor;
    }
    
    if (settings.backgroundImage) {
      document.body.style.backgroundImage = `url('${settings.backgroundImage}')`;
      document.body.style.backgroundSize = 'cover';
      document.body.style.backgroundPosition = 'center';
      document.body.style.backgroundAttachment = 'fixed';
      document.body.style.backgroundRepeat = 'no-repeat';
      // Убираем градиент с hero, если есть фоновое изображение на body
      document.querySelector('.hero').style.background = 'transparent';
    } else {
      document.body.style.backgroundImage = '';
      document.body.style.backgroundSize = '';
      document.body.style.backgroundPosition = '';
      document.body.style.backgroundAttachment = '';
      document.body.style.backgroundRepeat = '';
      // Возвращаем градиент hero
      if (settings.backgroundColor) {
        document.querySelector('.hero').style.background = `linear-gradient(135deg, rgba(212, 165, 116, 0.3), rgba(156, 102, 68, 0.2)), ${settings.backgroundColor}`;
      }
    }
    
  } catch (error) {
    console.error('Ошибка загрузки настроек:', error);
  }
}

// Загрузка фото
async function loadPhotos() {
  try {
    const [photosRes, settingsRes] = await Promise.all([
      fetch('/api/photos'),
      fetch('/api/settings')
    ]);
    const photos = await photosRes.json();
    const settings = await settingsRes.json();
    
    const gallery = document.getElementById('photoGallery');
    
    // Исключаем фото приглашения, жениха, невесты и фона из галереи
    const excludedPaths = [
      settings.invitationImage,
      settings.groomImage,
      settings.brideImage,
      settings.backgroundImage
    ].filter(Boolean);
    
    const galleryPhotos = photos.filter(p => !excludedPaths.includes(p.path));
    
    if (galleryPhotos.length === 0) {
      gallery.innerHTML = '<p style="text-align: center; color: #7a7a7a;">Фотографии будут добавлены позже</p>';
      return;
    }
    
    gallery.innerHTML = galleryPhotos.map(photo => `
      <div class="gallery-item">
        <img src="${photo.path}" alt="${photo.originalName}">
        ${photo.description ? `<div class="gallery-caption"><p>${photo.description}</p></div>` : ''}
      </div>
    `).join('');
    
  } catch (error) {
    console.error('Ошибка загрузки фото:', error);
  }
}

// Загрузка видео
async function loadVideos() {
  try {
    const response = await fetch('/api/videos');
    const videos = await response.json();
    
    const videoGallery = document.getElementById('videoGallery');
    
    if (videos.length === 0) {
      videoGallery.innerHTML = '<p style="text-align: center; color: #7a7a7a;">Видео будут добавлены позже</p>';
      return;
    }
    
    videoGallery.innerHTML = videos.map(video => `
      <div class="video-item">
        <video controls>
          <source src="${video.path}" type="video/mp4">
          Ваш браузер не поддерживает видео.
        </video>
        ${video.description ? `<div class="video-caption"><p>${video.description}</p></div>` : ''}
      </div>
    `).join('');
    
  } catch (error) {
    console.error('Ошибка загрузки видео:', error);
  }
}

// Инициализация Яндекс Карты
function initMap() {
  // Проверка загруженности API карт
  if (typeof ymaps === 'undefined') {
    console.log('Яндекс Карты загружаются...');
    setTimeout(initMap, 500);
    return;
  }
  
  ymaps.ready(function() {
    const myMap = new ymaps.Map("yandex-map", {
      center: [57.9143, 59.9650], // Координаты Нижнего Тагила, Ленина 5
      zoom: 16
    });
    
    const myPlacemark = new ymaps.Placemark([57.9143, 59.9650], {
      hintContent: 'Место проведения свадьбы',
      balloonContent: 'Нижний Тагил, ул. Ленина 5'
    }, {
      preset: 'islands#pinkDot'
    });
    
    myMap.geoObjects.add(myPlacemark);
  });
}

// Открытие модального окна
function openModal(type) {
  const modalTitle = document.getElementById('modalTitle');
  const modalSubtitle = document.getElementById('modalSubtitle');
  const submitBtn = document.getElementById('submitBtn');
  const successTitle = document.getElementById('successTitle');
  const successText = document.getElementById('successText');
  
  if (type === 'no') {
    modalTitle.textContent = 'К сожалению';
    modalSubtitle.textContent = 'Пожалуйста, представьтесь';
    submitBtn.textContent = 'Сообщить';
    submitBtn.style.background = 'linear-gradient(135deg, #999, #666)';
    successTitle.textContent = 'Понимаем 😔';
    successText.textContent = 'Жаль, что вы не сможете быть с нами. Надеемся увидеть вас в другой раз!';
  } else {
    modalTitle.textContent = 'Подтвердите присутствие';
    modalSubtitle.textContent = 'Пожалуйста, представьтесь';
    submitBtn.textContent = 'Подтвердить';
    submitBtn.style.background = 'linear-gradient(135deg, var(--primary-color), var(--secondary-color))';
    successTitle.textContent = 'Спасибо! 🎉';
    successText.textContent = 'Вы успешно подтвердили своё присутствие на нашей свадьбе!';
  }
  
  window.rsvpType = type;
  document.getElementById('rsvpModal').classList.add('active');
}

// Закрытие модального окна
function closeModal() {
  document.getElementById('rsvpModal').classList.remove('active');
  document.getElementById('rsvpForm').style.display = 'block';
  document.getElementById('successMessage').style.display = 'none';
  document.getElementById('rsvpForm').reset();
  window.rsvpType = 'yes';
}

// Отправка формы RSVP
async function submitRSVP(event) {
  event.preventDefault();
  
  const firstName = document.getElementById('firstName').value.trim();
  const lastName = document.getElementById('lastName').value.trim();
  const comment = document.getElementById('rsvpComment').value.trim();
  const type = window.rsvpType || 'yes';
  
  if (!firstName || !lastName) {
    alert('Пожалуйста, заполните все поля');
    return;
  }
  
  try {
    const response = await fetch('/api/rsvp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ firstName, lastName, comment, confirmed: type === 'yes' })
    });
    
    const result = await response.json();
    
    if (result.success) {
      document.getElementById('rsvpForm').style.display = 'none';
      document.getElementById('successMessage').style.display = 'block';
      
      setTimeout(() => {
        closeModal();
      }, 3000);
    } else {
      alert('Ошибка: ' + result.error);
    }
    
  } catch (error) {
    console.error('Ошибка отправки:', error);
    alert('Произошла ошибка при отправке формы');
  }
}

// Закрытие модального окна по клику вне его
document.getElementById('rsvpModal').addEventListener('click', function(e) {
  if (e.target === this) {
    closeModal();
  }
});
