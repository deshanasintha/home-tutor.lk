import { db } from "./firebase-config.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";

const byId = (id) => document.getElementById(id);

// textContent use karanawa (innerHTML nemei), eka nisa tutor ge data eken page ekata code ekak run wenna bari
const setText = (id, value) => {
  const element = byId(id);
  if (element) element.textContent = value || "Not provided";
};

const showStatus = (message, isError = false) => {
  const status = byId("profileStatus");
  if (!status) return;
  status.textContent = message;
  status.setAttribute("role", isError ? "alert" : "status");
};

const toText = (value) => (Array.isArray(value) ? value.join(", ") : typeof value === "string" ? value : "");

async function loadProfile() {
  const tutorId = new URLSearchParams(window.location.search).get("tutorId");
  if (!tutorId) {
    byId("profileName").textContent = "Tutor not selected";
    showStatus("Please select a tutor from the Search Tutors page.", true);
    return;
  }

  try {
    const snapshot = await getDoc(doc(db, "users", tutorId));
    if (!snapshot.exists()
      || snapshot.data().role !== "tutor"
      || !['approved', 'verified'].includes(String(snapshot.data().status || '').toLowerCase())) {
      byId("profileName").textContent = "Tutor not found";
      showStatus("This tutor profile could not be found.", true);
      return;
    }

    const tutor = snapshot.data();
    const name = toText(tutor.name) || "Tutor";
    const rate = Number(tutor.hourlyRate);
    const qualification = [toText(tutor.qualification), toText(tutor.institution)].filter(Boolean).join(" - ");

    byId("profileName").textContent = name;
    setText("profileName2", name);
    setText("profileQualification", qualification);
    setText("profileSubjects", toText(tutor.subjects));
    setText("profileGrades", toText(tutor.gradeLevels));
    setText("profileDistrict", [toText(tutor.city), toText(tutor.district)].filter(Boolean).join(", "));
    setText("profileExperience", toText(tutor.experience));
    setText("profileMode", toText(tutor.teachingMode));
    setText("profileLanguages", toText(tutor.languages));
    setText("profileRate", Number.isFinite(rate) && rate > 0 ? `Rs. ${rate.toLocaleString()}` : "Not set");

    byId("profileAvatar").textContent = name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    const bio = toText(tutor.bio);
    if (bio) {
      byId("profileBio").textContent = bio;
      byId("profileBioWrap").hidden = false;
    }

    byId("requestLink").href = `booking-request.html?tutorId=${encodeURIComponent(snapshot.id)}`;
    byId("profileCard").hidden = false;
    showStatus("Tutor profile loaded.");
  } catch (error) {
    console.error("Error loading tutor profile:", error);
    byId("profileName").textContent = "Unable to load profile";
    showStatus("Unable to load this tutor profile. Please try again later.", true);
  }
}

loadProfile();