import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";
import { doc, getDoc, addDoc, collection, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";

const form = document.getElementById("bookingForm");
if (form) {
    const submitButton = form.querySelector('button[type="submit"]');
    const statusElement = document.getElementById("tutorLoadStatus");
    const successMsgElement = document.getElementById("successMsg");

    const showStatus = (message, isError = false) => {
        if (statusElement) {
            statusElement.textContent = message;
            statusElement.setAttribute("role", isError ? "alert" : "status");
        }
    };

    let currentUser = null;
    let currentProfile = null;
    let selectedTutor = null;
    let authStateResolved = false;
    let hourlyRateValue = 0;

    if (submitButton) submitButton.disabled = true;

    const setValue = (id, value) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value || "Not provided";
    };

    const getDurationHours = () => {
        const durationSelect = document.getElementById("duration");
        if (!durationSelect || !durationSelect.value) return 0;
        const parsed = Number(durationSelect.value);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    };

    const getDurationLabel = () => {
        const durationSelect = document.getElementById("duration");
        const selectedOption = durationSelect?.selectedOptions?.[0];
        if (!selectedOption || !durationSelect.value) return "—";
        return selectedOption.dataset.label || selectedOption.textContent.trim();
    };

    const getSessionsCount = () => {
        const sessionsSelect = document.getElementById("sessionsCount");
        const count = Number(sessionsSelect?.value || 1);
        return Number.isFinite(count) && count > 0 ? count : 1;
    };

    const updateFeeEstimate = () => {
        const hours = getDurationHours();
        const sessions = getSessionsCount();
        const durationLabel = getDurationLabel();
        const durationSelect = document.getElementById("duration");
        const isCustomHours = Boolean(durationSelect?.selectedOptions?.[0]?.dataset.custom);

        const durationEl = document.getElementById("summaryDurationLabel");
        const sessionsEl = document.getElementById("summarySessionsLabel");
        const totalDisplayEl = document.getElementById("estimatedTotalDisplay");
        const totalInputEl = document.getElementById("estimatedTotalInput");
        const noteEl = document.getElementById("feeNoteText");

        if (durationEl) durationEl.textContent = durationLabel;
        if (sessionsEl) sessionsEl.textContent = String(sessions);

        if (!(Number.isFinite(hourlyRateValue) && hourlyRateValue > 0)) {
            if (totalDisplayEl) totalDisplayEl.textContent = "Not set";
            if (totalInputEl) totalInputEl.value = "";
            if (noteEl) noteEl.textContent = "Tutor hourly rate is not set.";
            return 0;
        }

        if (hours <= 0) {
            if (totalDisplayEl) totalDisplayEl.textContent = "—";
            if (totalInputEl) totalInputEl.value = "";
            if (noteEl) noteEl.textContent = "Select duration to calculate estimated total.";
            return 0;
        }

        const total = Math.round(hourlyRateValue * hours * sessions);
        if (totalDisplayEl) totalDisplayEl.textContent = `Rs. ${total.toLocaleString()}`;
        if (totalInputEl) totalInputEl.value = String(total);
        if (noteEl) {
            noteEl.textContent = isCustomHours
                ? "Estimated using 2+ hrs base; final fee depends on custom hours."
                : `Calculated from Rs. ${hourlyRateValue.toLocaleString()}/hr × ${hours} hr × ${sessions} session(s).`;
        }

        return total;
    };

    document.getElementById("duration")?.addEventListener("change", updateFeeEstimate);
    document.getElementById("sessionsCount")?.addEventListener("change", updateFeeEstimate);

    const tutorId = new URLSearchParams(window.location.search).get("tutorId");
    if (!tutorId) {
        showStatus("Select a tutor from the tutor search page before requesting a session.", true);
        updateFeeEstimate();
    } else {
        onAuthStateChanged(auth, async (user) => {
            authStateResolved = true;

            if (!user) {
                showStatus("Please log in before submitting a booking request.", true);
                window.location.href = "login.html";
                return;
            }

            currentUser = user;

            try {
                const [profileSnapshot, tutorSnapshot] = await Promise.all([
                    getDoc(doc(db, "users", user.uid)),
                    getDoc(doc(db, "users", tutorId)),
                ]);

                if (!profileSnapshot.exists()) {
                    throw new Error("Your user profile could not be found.");
                }
                currentProfile = profileSnapshot.data();

                if (!["parent", "student"].includes(currentProfile.role)) {
                    throw new Error("Only parent and student accounts can request a tutor.");
                }
                if (!tutorSnapshot.exists() || tutorSnapshot.data().role !== "tutor") {
                    throw new Error("The selected tutor profile could not be found.");
                }

                selectedTutor = { id: tutorSnapshot.id, ...tutorSnapshot.data() };
                const tutorName = typeof selectedTutor.name === "string" ? selectedTutor.name : "";
                const subjects = typeof selectedTutor.subjects === "string" ? selectedTutor.subjects : "";
                const grades = typeof selectedTutor.gradeLevels === "string" ? selectedTutor.gradeLevels : "";
                const rate = Number(selectedTutor.hourlyRate);

                const tutorIdInput = document.getElementById("tutorId");
                const tutorNameInput = document.getElementById("tutorName");
                const subjectInput = document.getElementById("subject");
                const gradeInput = document.getElementById("grade");
                const parentNameInput = document.getElementById("parentName");
                const parentContactInput = document.getElementById("parentContact");

                if (tutorIdInput) tutorIdInput.value = selectedTutor.id;
                if (tutorNameInput) tutorNameInput.value = tutorName;
                if (subjectInput) subjectInput.value = subjects;
                if (gradeInput) gradeInput.value = grades;
                if (parentNameInput) parentNameInput.value = currentProfile.name || "";
                if (parentContactInput) parentContactInput.value = currentProfile.phone || "";

                setValue("tutorNameDisplay", tutorName || "Tutor name not provided");
                setValue("tutorSummaryName", tutorName || "Tutor name not provided");
                setValue("tutorSummaryQualification", selectedTutor.qualification || selectedTutor.institution);
                setValue("tutorSummarySubject", subjects);
                setValue("tutorSummaryGrades", grades);
                setValue("tutorSummaryDistrict", selectedTutor.district);
                setValue("tutorSummaryExperience", selectedTutor.experience);
                setValue("tutorSummaryMode", selectedTutor.teachingMode);
                setValue("tutorSummaryRate", Number.isFinite(rate) && rate > 0 ? `Rs. ${rate.toLocaleString()}` : "Not set");
                setValue(
                    "tutorSummaryAvatar",
                    tutorName
                        .split(/\s+/)
                        .filter(Boolean)
                        .map((part) => part[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase(),
                );

                hourlyRateValue = Number.isFinite(rate) && rate > 0 ? rate : 0;
                updateFeeEstimate();

                showStatus("Tutor profile loaded.");
                if (submitButton) submitButton.disabled = false;
            } catch (error) {
                console.error("Error preparing booking request:", error);
                showStatus(error.message || "Unable to load the selected tutor. Please try again later.", true);
                updateFeeEstimate();
            }
        });
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!authStateResolved || !currentUser || !currentProfile || !selectedTutor) {
            showStatus("A valid signed-in parent account and selected tutor are required.", true);
            return;
        }

        if (!form.reportValidity()) return;
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Submitting...";
        }

        try {
            const estimatedTotal = updateFeeEstimate();
            const paymentMethod = document.getElementById("paymentMethod")?.value || "";
            const sessions = getSessionsCount();
            const duration = getDurationLabel();

            const booking = {
                parentId: currentUser.uid,
                parentName:
                    document.getElementById("parentName")?.value.trim() ||
                    currentProfile.name ||
                    currentUser.email ||
                    "Parent User",
                parentContact: document.getElementById("parentContact")?.value.trim() || "",
                tutorId: selectedTutor.id,
                tutorName: selectedTutor.name || "",
                subject: document.getElementById("subject")?.value.trim() || selectedTutor.subjects || "",
                grade: document.getElementById("grade")?.value.trim() || selectedTutor.gradeLevels || "",
                preferredDate: document.getElementById("date")?.value || "",
                preferredTime: document.getElementById("time")?.value || "",
                duration,
                sessions,
                paymentMethod,
                estimatedTotal,
                location: document.getElementById("location")?.value.trim() || "",
                requirements: document.getElementById("requirements")?.value.trim() || "",
                message: document.getElementById("message")?.value.trim() || "",
            };

            const requiredFields = [
                "parentName", "tutorId", "tutorName", "subject",
                "grade", "preferredDate", "preferredTime", "paymentMethod", "location",
            ];
            const missingFields = requiredFields.filter(
                (field) => typeof booking[field] !== "string" || booking[field].trim().length === 0,
            );
            if (missingFields.length > 0) {
                throw new Error(`Required fields are missing: ${missingFields.join(", ")}.`);
            }

            await addDoc(collection(db, "bookings"), {
                ...booking,
                status: "pending",
                createdAt: serverTimestamp(),
            });

            if (successMsgElement) {
                successMsgElement.style.display = "block";
            }
            showStatus("Booking request submitted successfully. Redirecting to your dashboard.");
            form.reset();
            updateFeeEstimate();
            window.location.href = "parent-dashboard.html";
        } catch (error) {
            console.error("Booking request failed:", error);
            alert("Request එක යැවීමට නොහැකි විය: " + error.message);
            showStatus("Unable to submit your booking request. Please try again later.", true);
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Submit Request";
            }
        }
    });
}