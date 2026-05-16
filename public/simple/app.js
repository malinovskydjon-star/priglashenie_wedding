// Загрузка настроек и контента
document.addEventListener('DOMContentLoaded', function() {
  loadSettings();
  loadPhotos();
  loadVideos();
  loadInvitationImage();
  setTimeout(initMap, 1000);
});

// Загрузка фото приглашения
function loadInvitationImage() {
  const settings = JSON.parse(localStorage.getItem('weddingSettings')) || getDefaultSettings();

  if (settings.invitationImage) {
    const imgContainer = document.getElementById('invitationImageContainer');
    const img = document.getElementById('invitationImage');
    if (imgContainer && img) {
      img.src = settings.invitationImage;
      imgContainer.style.display = 'block';
    }
  }
}

// Загрузка настроек из localStorage
function loadSettings() {
  const settings = JSON.parse(localStorage.getItem('weddingSettings')) || getDefaultSettings();

  // Установить текстовые поля
  const heroTitle = document.getElementById('heroTitle');
  if (heroTitle) {
    heroTitle.textContent = `${settings.groomName.split(' ')[0]} & ${settings.brideName.split(' ')[0]}`;
  }
  document.getElementById('groomName').textContent = settings.groomName;
  document.getElementById('groomBio').textContent = settings.groomBio;
  document.getElementById('brideName').textContent = settings.brideName;
  document.getElementById('brideBio').textContent = settings.brideBio;
  document.getElementById('weddingDescription').textContent = settings.weddingDescription;
  document.getElementById('invitationLocation').textContent = settings.weddingLocation;

  const footerNames = document.getElementById('footerNames');
  if (footerNames) {
    footerNames.textContent = `${settings.groomName.split(' ')[0]} & ${settings.brideName.split(' ')[0]}`;
  }

  // Форматирование даты
  const weddingDate = new Date(settings.weddingDate);
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  const dateStr = weddingDate.toLocaleDateString('ru-RU', options);
  document.getElementById('weddingDate').textContent = dateStr;
  document.getElementById('invitationDate').textContent = dateStr;
  document.getElementById('invitationTime').textContent = settings.weddingTime;

  // Установить год в футере
  document.getElementById('currentYear').textContent = new Date().getFullYear();

  // Применить фон
  if (settings.backgroundColor) {
    document.body.style.backgroundColor = settings.backgroundColor;
    document.querySelector('.hero').style.background = `linear-gradient(135deg, rgba(212, 165, 116, 0.3), rgba(156, 102, 68, 0.2)), ${settings.backgroundColor}`;
  }

  if (settings.backgroundImage) {
    document.querySelector('.hero').style.backgroundImage = `
      linear-gradient(135deg, rgba(212, 165, 116, 0.3), rgba(156, 102, 68, 0.2)),
      url('${settings.backgroundImage}')
    `;
    document.querySelector('.hero').style.backgroundSize = 'cover';
    document.querySelector('.hero').style.backgroundPosition = 'center';
  }
}

// Получить настройки по умолчанию
function getDefaultSettings() {
  return {
    groomName: 'Иван Иванов',
    groomBio: 'Иван родился и вырос в Нижнем Тагиле. Он работает инженером и увлекается фотографией. В свободное время любит путешествовать и проводить время с друзьями. Иван встретил Анну 5 лет назад и с тех пор они неразлучны.',
    brideName: 'Анна Петрова',
    brideBio: 'Анна - талантливая дизайнер интерьеров. Она обожает искусство, цветы и уютные вечера. Анна всегда мечтала о большой и дружной семье. Её улыбка освещает всё вокруг, а доброе сердце покоряет всех.',
    weddingDate: '2024-06-15',
    weddingTime: '14:00',
    weddingLocation: 'Нижний Тагил, ул. Ленина 5',
    weddingDescription: 'Дорогие друзья и семья! Мы рады пригласить вас разделить с нами этот особенный день - день нашей свадьбы. Ваше присутствие сделает этот праздник ещё более тёплым и запоминающимся!',
    backgroundColor: '#f8f1e8',
    backgroundImage: '',
    invitationImage: ''
  };
}

// Загрузка фото
function loadPhotos() {
  const photos = JSON.parse(localStorage.getItem('weddingPhotos')) || [];
  const settings = JSON.parse(localStorage.getItem('weddingSettings')) || getDefaultSettings();

  const gallery = document.getElementById('photoGallery');

  // Исключаем фото приглашения из галереи
  const invitationImage = settings.invitationImage || '';
  const galleryPhotos = photos.filter(p => p.data !== invitationImage);

  if (galleryPhotos.length === 0) {
    gallery.innerHTML = '<div class="gallery-item"><p style="color: #7a7a7a; padding: 40px;">Фотографии будут добавлены позже</p></div>';
    return;
  }

  gallery.innerHTML = galleryPhotos.map(photo => `
    <div class="gallery-item">
      <img src="${photo.data}" alt="${photo.name}">
      ${photo.description ? `<div class="gallery-caption"><p>${photo.description}</p></div>` : ''}
    </div>
  `).join('');
}

// Загрузка видео
function loadVideos() {
  const videos = JSON.parse(localStorage.getItem('weddingVideos')) || [];

  const videoGallery = document.getElementById('videoGallery');

  if (videos.length === 0) {
    videoGallery.innerHTML = '<div class="video-item"><div class="video-caption"><p style="color: #7a7a7a;">Видео будут добавлены позже</p></div></div>';
    return;
  }

  videoGallery.innerHTML = videos.map(video => `
    <div class="video-item">
      <video controls>
        <source src="${video.data}" type="video/mp4">
        Ваш браузер не поддерживает видео.
      </video>
      ${video.description ? `<div class="video-caption"><p>${video.description}</p></div>` : ''}
    </div>
  `).join('');
}

// Инициализация Яндекс Карты
function initMap() {
  if (typeof ymaps === 'undefined') {
    console.log('Яндекс Карты не загружены');
    document.getElementById('yandex-map').innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;background:#f0f0f0;color:#777;"><p>Карта загружается...</p></div>';
    return;
  }

  ymaps.ready(function() {
    // Координаты для Нижнего Тагила, Ленина 5
    const mapCenter = [57.9143, 59.9650];

    const myMap = new ymaps.Map("yandex-map", {
      center: mapCenter,
      zoom: 16
    });

    const myPlacemark = new ymaps.Placemark(mapCenter, {
      hintContent: 'Место проведения свадьбы',
      balloonContent: 'Нижний Тагил, ул. Ленина 5'
    }, {
      preset: 'islands#pinkDot'
    });

    myMap.geoObjects.add(myPlacemark);
  });
}

// Открытие модального окна
function openModal() {
  document.getElementById('rsvpModal').classList.add('active');
}

// Закрытие модального окна
function closeModal() {
  document.getElementById('rsvpModal').classList.remove('active');
  document.getElementById('rsvpForm').style.display = 'block';
  document.getElementById('successMessage').style.display = 'none';
  document.getElementById('rsvpForm').reset();
}

// Отправка формы RSVP
function submitRSVP(event) {
  event.preventDefault();

  const firstName = document.getElementById('firstName').value.trim();
  const lastName = document.getElementById('lastName').value.trim();

  if (!firstName || !lastName) {
    alert('Пожалуйста, заполните все поля');
    return;
  }

  // Сохраняем гостя в localStorage
  const guests = JSON.parse(localStorage.getItem('weddingGuests')) || [];
  guests.push({
    firstName,
    lastName,
    createdAt: new Date().toISOString()
  });
  localStorage.setItem('weddingGuests', JSON.stringify(guests));

  // Показать сообщение об успехе
  document.getElementById('rsvpForm').style.display = 'none';
  document.getElementById('successMessage').style.display = 'block';

  // Закрыть модалку через 3 секунды
  setTimeout(() => {
    closeModal();
  }, 3000);
}

// Закрытие модального окна по клику вне его
document.getElementById('rsvpModal').addEventListener('click', function(e) {
  if (e.target === this) {
    closeModal();
  }
});
