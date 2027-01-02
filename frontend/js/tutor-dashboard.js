import { auth, db } from './firebase-config.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js';
import { collection, addDoc, doc, deleteDoc, onSnapshot, query, where, updateDoc } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';

const byId = (id) => document.getElementById(id);
const statusElement = byId('dashboardStatus');

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  if (statusElement) statusElement.textContent = 'Dashboard loaded successfully.';
  loadTutorAvailability(user.uid);
  loadTutorBookings(user.uid);
});

// Availability Save කිරීම
const availabilityForm = byId('tutorAvailabilityForm');
if (availabilityForm) {
  availabilityForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const date = byId('availDate').value;
    const startTime = byId('availStartTime').value;
    const endTime = byId('availEndTime').value;
    const user = auth.currentUser;

    if (!user) return;
    if (!date || !startTime || !endTime) {
      if (statusElement) statusElement.textContent = 'Please complete all availability fields.';
      return;
    }
    if (new Date(`${date}T${endTime}`) <= new Date(`${date}T${startTime}`)) {
      if (statusElement) statusElement.textContent = 'End time must be after start time.';
      return;
    }
    if (new Date(`${date}T${startTime}`).getTime() < Date.now()) {
      if (statusElement) statusElement.textContent = 'Availability cannot be set in the past.';
      return;
    }

    try {
      await addDoc(collection(db, 'availability'), {
        tutorId: user.uid,
        date: date,
        startTime: startTime,
        endTime: endTime,
        createdAt: new Date()
      });
      alert('Availability slot added successfully!');
      availabilityForm.reset();
      loadTutorAvailability(user.uid);
    } catch (error) {
      console.error('Error adding availability:', error);
      alert('Failed to save slot.');
    }
  });
}

// Availability Slots Load කිරීම
async function loadTutorAvailability(tutorId) {
  const listContainer = byId('savedAvailabilityList');
  if (!listContainer) return;

  try {
    const q = query(collection(db, 'availability'), where('tutorId', '==', tutorId));
    const querySnapshot = await getDocs(q);

    listContainer.replaceChildren();
    if (querySnapshot.empty) {
      listContainer.innerHTML = '<div class="empty-state">No availability slots added yet.</div>';
      return;
    }

    querySnapshot.forEach((slotDoc) => {
      const data = slotDoc.data();
      const item = document.createElement('div');
      item.className = 'booking-entry';
      const details = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = `Date: ${data.date || 'Not set'}`;
      const time = document.createElement('p');
      time.style.cssText = 'font-size: 13px; color: #64748b;';
      time.textContent = `Time: ${data.startTime || '—'} - ${data.endTime || '—'}`;
      details.append(title, time);
      const removeButton = document.createElement('button');
      removeButton.type = 'button';
      removeButton.className = 'btn btn-outline btn-sm';
      removeButton.textContent = 'Remove';
      removeButton.addEventListener('click', async () => {
        try {
          await deleteDoc(doc(db, 'availability', slotDoc.id));
          loadTutorAvailability(tutorId);
        } catch (error) {
          console.error('Error removing availability:', error);
          if (statusElement) statusElement.textContent = 'Unable to remove the availability slot.';
        }
      });
      item.append(details, removeButton);
      listContainer.appendChild(item);
    });
  } catch (error) {
    console.error('Error loading availability:', error);
    listContainer.innerHTML = '<div class="empty-state">Error loading slots.</div>';
  }
}

function loadTutorBookings(tutorId) {
  const listContainer = byId('tutorBookingsList');
  if (!listContainer) return;

  onSnapshot(
    query(collection(db, 'bookings'), where('tutorId', '==', tutorId)),
    (snapshot) => {
      listContainer.replaceChildren();
      if (snapshot.empty) {
        listContainer.innerHTML = '<div class="empty-state">No booking requests received yet.</div>';
        return;
      }

      snapshot.docs.forEach((bookingDoc) => {
        const booking = bookingDoc.data();
        const card = document.createElement('article');
        card.className = 'booking-entry';
        const title = document.createElement('h3');
        title.textContent = booking.subject || 'Subject not specified';
        const details = document.createElement('p');
        details.textContent = [
          `Parent: ${booking.parentName || 'Not provided'}`,
          `Date: ${booking.preferredDate || 'Not set'}`,
          `Time: ${booking.preferredTime || 'Not set'}`,
          `Status: ${booking.status || 'pending'}`
        ].join(' · ');
        card.append(title, details);

        if (!['accepted', 'rejected'].includes(String(booking.status || '').toLowerCase())) {
          const actions = document.createElement('div');
          actions.className = 'tutor-actions';
          const acceptButton = document.createElement('button');
          acceptButton.type = 'button';
          acceptButton.className = 'btn btn-primary btn-sm';
          acceptButton.textContent = 'Accept';
          acceptButton.addEventListener('click', () => updateBookingStatus(bookingDoc.id, 'accepted'));
          const rejectButton = document.createElement('button');
          rejectButton.type = 'button';
          rejectButton.className = 'btn btn-outline btn-sm';
          rejectButton.textContent = 'Reject';
          rejectButton.addEventListener('click', () => updateBookingStatus(bookingDoc.id, 'rejected'));
          actions.append(acceptButton, rejectButton);
          card.appendChild(actions);
        }
        listContainer.appendChild(card);
      });
    },
    (error) => {
      console.error('Error loading tutor bookings:', error);
      listContainer.innerHTML = '<div class="empty-state">Unable to load booking requests.</div>';
    }
  );
}

async function updateBookingStatus(bookingId, status) {
  try {
    await updateDoc(doc(db, 'bookings', bookingId), { status });
    if (statusElement) statusElement.textContent = `Booking ${status}.`;
  } catch (error) {
    console.error('Error updating booking:', error);
    if (statusElement) statusElement.textContent = 'Unable to update the booking.';
  }
}