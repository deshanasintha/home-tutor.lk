import { auth, db } from './firebase-config.js';
import { collection, getDocs } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';

const container = document.getElementById('tutor-cards-container');
const resultsCount = document.getElementById('resultsCount');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const subjectFilter = document.getElementById('subjectFilter');
const gradeFilter = document.getElementById('gradeFilter');
const districtFilter = document.getElementById('districtFilter');
const rateFilter = document.getElementById('rateFilter');
const sortSelect = document.getElementById('sortSelect');
const filterForm = document.getElementById('filterForm');
const applyBtn = document.getElementById('applyFiltersBtn');

// Pagination eka fake nisa hide karanawa
document.getElementById('paginationContainer')?.remove();

let tutors = [];

// Text eka safe karanna (kisiwek HTML eka damma nam page eka bindinne nae)
const safe = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

// subjects array ekak hari, "Maths, Science" wage text ekak hari ekama widiyata ganna
const toText = (value) => (Array.isArray(value) ? value.join(', ') : (typeof value === 'string' ? value : ''));

// Medium / Language list normalize karanna (Sinhala, English, Tamil)
function resolveMediums(u) {
  const raw = u.mediums ?? u.languages ?? u.medium ?? '';
  const items = Array.isArray(raw)
    ? raw
    : String(raw).split(/[,/|]+/);

  const allowed = new Map([
    ['sinhala', 'Sinhala'],
    ['english', 'English'],
    ['tamil', 'Tamil']
  ]);

  const normalized = [];
  for (const item of items) {
    const cleaned = String(item || '').trim();
    if (!cleaned) continue;
    const label = allowed.get(cleaned.toLowerCase()) || cleaned;
    if (!normalized.includes(label)) normalized.push(label);
  }
  return normalized;
}

// Medium / Language tags HTML render karanna
function renderMediumTags(mediums = []) {
  if (!Array.isArray(mediums) || mediums.length === 0) return '';
  const chips = mediums.map((m) => {
    const key = m.toLowerCase();
    const variant = key === 'sinhala'
      ? 'tag-medium-sinhala'
      : key === 'english'
        ? 'tag-medium-english'
        : key === 'tamil'
          ? 'tag-medium-tamil'
          : '';
    return `<span class="badge tag-medium ${variant}" title="${safe(m)} medium">🌐 ${safe(m)}</span>`;
  });
  return `<div class="medium-tags">${chips.join('')}</div>`;
}

// Firestore data walin tutor Online da Offline da kiyala ganna
function resolveOnlineStatus(u, daysText) {
  if (typeof u.isOnline === 'boolean') return u.isOnline;
  if (typeof u.online === 'boolean') return u.online;
  if (typeof u.status === 'string') {
    const s = u.status.trim().toLowerCase();
    if (s === 'online' || s === 'active') return true;
    if (s === 'offline' || s === 'inactive') return false;
  }
  return daysText.includes('online');
}

// Firestore wala thiyena verification fields normalize karanna
function resolveVerification(u) {
  const v = u.verification && typeof u.verification === 'object' ? u.verification : {};
  const idVerified = Boolean(
    v.idVerified ?? v.nicVerified ?? u.idVerified ?? u.nicVerified ?? u.id_verified ?? u.isVerified
  );
  const degreeVerified = Boolean(
    v.degreeVerified ?? u.degreeVerified ?? u.degree_verified
  );
  const backgroundChecked = Boolean(
    v.backgroundChecked ?? u.backgroundChecked ?? u.background_checked
  );

  return { idVerified, degreeVerified, backgroundChecked };
}

// Trust & Verification badges HTML render karanna
function renderVerificationBadges(v = {}) {
  const badges = [];
  if (v.idVerified) {
    badges.push('<span class="badge badge-id" title="NIC / ID Verified">✓ NIC / ID Verified</span>');
  }
  if (v.degreeVerified) {
    badges.push('<span class="badge badge-degree" title="Degree Verified">✓ Degree Verified</span>');
  }
  if (v.backgroundChecked) {
    badges.push('<span class="badge badge-bg" title="Background Checked">✓ Background Checked</span>');
  }
  return badges.length ? `<div class="verification-badges">${badges.join('')}</div>` : '';
}

function buildCard(t) {
  const card = document.createElement('article');
  card.className = 'tutor-card card';

  const initials = t.name.split(/\s+/).filter(Boolean).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || 'T';
  const avatar = t.photoURL
    ? `<img src="${safe(t.photoURL)}" alt="${safe(t.name)}" class="tutor-avatar-img">`
    : `<div class="tutor-avatar">${safe(initials)}</div>`;
  const ratingText = t.reviewCount > 0 && t.rating > 0 ? `★ ${t.rating}` : 'New';
  const priceText = t.rate > 0 ? `LKR ${t.rate.toLocaleString()}` : 'Rate not specified';
  const profileUrl = `tutor-profile.html?tutorId=${encodeURIComponent(t.id)}`;
  const statusLabel = t.isOnline ? 'Online' : 'Offline';
  const statusClass = t.isOnline ? 'is-online' : 'is-offline';
  const verificationHtml = renderVerificationBadges(t.verification);
  const mediumsHtml = renderMediumTags(t.mediums);

  card.innerHTML = `
    <div class="tutor-card-top">
      ${avatar}
      <span class="rating">${safe(ratingText)}</span>
    </div>
    <div class="tutor-card-body">
      <div class="tutor-name-row">
        <h3>${safe(t.name)}</h3>
      </div>
      ${verificationHtml}
      ${mediumsHtml}
      <p class="tutor-subject">${safe(t.subjects || 'Subjects not specified')}</p>
      <div class="tutor-meta">
        <span>📍 ${safe(t.district || 'Islandwide')}</span>
        <span>🎓 ${safe(t.grade || 'All Grades')}</span>
      </div>
    </div>
    <div class="tutor-footer">
      <strong class="price">${safe(priceText)}<span>${t.rate > 0 ? '/hr' : ''}</span></strong>
      <div class="tutor-actions">
        <a href="${safe(profileUrl)}" class="btn btn-outline view-profile-btn">View Profile</a>
        <button type="button" class="btn btn-primary book-tutor-btn">Book Now</button>
        <button type="button" class="btn btn-outline chat-tutor-btn">Chat with Tutor</button>
        <button type="button" class="btn status-toggle-btn ${statusClass}" aria-pressed="${t.isOnline}">${statusLabel}</button>
      </div>
    </div>
  `;

  card.querySelector('.book-tutor-btn').addEventListener('click', () => {
    window.handleBookTutor(t.id, t.name, t.subjects, t.rate);
  });
  card.querySelector('.chat-tutor-btn').addEventListener('click', () => {
    window.handleChatTutor(t.id);
  });

  const statusBtn = card.querySelector('.status-toggle-btn');
  statusBtn.addEventListener('click', () => {
    t.isOnline = !t.isOnline;
    const nextLabel = t.isOnline ? 'Online' : 'Offline';
    statusBtn.textContent = nextLabel;
    statusBtn.setAttribute('aria-pressed', String(t.isOnline));
    statusBtn.classList.toggle('is-online', t.isOnline);
    statusBtn.classList.toggle('is-offline', !t.isOnline);
  });

  return card;
}

function matchesRate(rate, selected) {
  if (!selected) return true;
  if (selected === '1000') return rate < 1000;
  if (selected === '1500') return rate >= 1000 && rate <= 1500;
  if (selected === '2000') return rate > 1500 && rate <= 2000;
  if (selected === 'above_2000') return rate > 2000;
  return true;
}

function render() {
  const query = searchInput.value.trim().toLowerCase();
  const subject = subjectFilter.value.toLowerCase();
  const grade = gradeFilter.value.toLowerCase();
  const district = districtFilter.value.toLowerCase();
  const rate = rateFilter.value;
  const availability = [...filterForm.querySelectorAll('input[name="availability"]:checked')].map((box) => box.value);

  const list = tutors.filter((t) => {
    const mediumSearch = t.mediums.join(' ').toLowerCase();
    const okQuery = !query || `${t.name} ${t.subjects} ${mediumSearch}`.toLowerCase().includes(query);
    const okSubject = !subject || t.subjects.toLowerCase().includes(subject);
    const okGrade = !grade || t.grade.toLowerCase().includes(grade);
    const okDistrict = !district || t.district.toLowerCase() === district;
    const okRate = matchesRate(t.rate, rate);
    const okAvailability = availability.length === 0 || availability.some((a) => t.days.includes(a));
    return okQuery && okSubject && okGrade && okDistrict && okRate && okAvailability;
  });

  if (sortSelect.value === 'lowest') list.sort((a, b) => a.rate - b.rate);
  if (sortSelect.value === 'highest') list.sort((a, b) => b.rate - a.rate);
  if (sortSelect.value === 'experience') list.sort((a, b) => b.experience - a.experience);

  container.replaceChildren();
  if (list.length === 0) {
    const empty = document.createElement('p');
    empty.textContent = 'No tutors found.';
    container.appendChild(empty);
  } else {
    list.forEach((t) => container.appendChild(t.card));
  }
  resultsCount.textContent = `${list.length} tutor${list.length === 1 ? '' : 's'} found`;
}

async function loadTutors() {
  try {
    const snapshot = await getDocs(collection(db, 'users'));

    tutors = snapshot.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((u) => u.role === 'tutor')
      .map((u) => {
        const daysText = toText(u.days).toLowerCase();
        const tutor = {
          id: u.id,
          name: u.name || u.fullName || 'Tutor name not provided',
          photoURL: u.photoURL || '',
          subjects: toText(u.subjectsArray || u.subjects),
          mediums: resolveMediums(u),
          district: typeof u.district === 'string' ? u.district : '',
          grade: toText(u.gradeLevels),
          rate: Number(u.hourlyRate) || 0,
          rating: Number(u.rating) || 0,
          reviewCount: Number(u.reviewCount) || 0,
          experience: Number(u.experience) || 0,
          days: daysText,
          isOnline: resolveOnlineStatus(u, daysText),
          verification: resolveVerification(u)
        };
        tutor.card = buildCard(tutor);
        return tutor;
      });

    render();
  } catch (error) {
    console.error('Firestore Error:', error);
    container.innerHTML = '<p>Unable to load tutors. Please try again later.</p>';
    resultsCount.textContent = '';
  }
}

// Buttons / filters
searchBtn.addEventListener('click', render);
searchInput.addEventListener('input', render);
applyBtn.addEventListener('click', render);
sortSelect.addEventListener('change', render);
filterForm.addEventListener('change', render);

// Book Now
window.handleBookTutor = (tutorId, tutorName, subject) => {
  if (!auth.currentUser) {
    alert('Booking ekak danna kalin karunakara Login wenna.');
    window.location.href = 'login.html';
    return;
  }
  const details = new URLSearchParams({ tutorId, tutorName, subject });
  window.location.href = `booking.html?${details.toString()}`;
};

// Chat with Tutor
window.handleChatTutor = (tutorId) => {
  if (!auth.currentUser) {
    alert('Chat karanna kalin karunakara Login wenna.');
    window.location.href = 'login.html';
    return;
  }
  window.location.href = `chat.html?tutorId=${encodeURIComponent(tutorId)}`;
};

// Home page eken enakota (chips click karama) filter eka set karanna
const params = new URLSearchParams(window.location.search);
if (params.get('subject')) subjectFilter.value = params.get('subject');
if (params.get('grade')) gradeFilter.value = params.get('grade');
if (params.get('district')) districtFilter.value = params.get('district');

loadTutors();