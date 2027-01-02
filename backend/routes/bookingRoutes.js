const express = require("express");
const { initializeFirebase } = require("../config/firebase");

const router = express.Router();
const bookingFields = [
    "parentName",
    "tutorId",
    "tutorName",
    "subject",
    "grade",
    "preferredDate",
    "preferredTime",
    "location",
];

router.post("/bookings", async (req, res) => {
    const authorization = req.get("Authorization") || "";
    const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);

    if (!tokenMatch) {
        return res.status(401).json({ success: false, error: "Authentication required." });
    }

    let auth;
    let db;
    let decodedToken;
    try {
        ({ auth, db } = initializeFirebase());
        decodedToken = await auth.verifyIdToken(tokenMatch[1]);
    } catch (error) {
        if (error.message?.startsWith("Missing Firebase environment variables")) {
            return res.status(503).json({
                success: false,
                error: "Booking service is temporarily unavailable.",
            });
        }
        console.warn("Booking request rejected due to invalid Firebase ID token.");
        return res.status(401).json({ success: false, error: "Invalid or expired authentication token." });
    }

    try {
        const profileSnapshot = await db.collection("users").doc(decodedToken.uid).get();
        if (!profileSnapshot.exists) {
            return res.status(403).json({ success: false, error: "User profile was not found." });
        }
        if (!["parent", "student"].includes(profileSnapshot.data().role)) {
            return res.status(403).json({ success: false, error: "Only parent and student accounts can request bookings." });
        }
    } catch (error) {
        console.error("Failed to verify booking requester:", error);
        return res.status(503).json({ success: false, error: "Unable to verify account permissions." });
    }

    try {
        const tutorSnapshot = await db.collection("users").doc(req.body?.tutorId).get();
        if (!tutorSnapshot.exists || tutorSnapshot.data().role !== "tutor") {
            return res.status(400).json({ success: false, error: "The selected tutor profile could not be found." });
        }
    } catch (error) {
        console.error("Failed to verify tutor:", error);
        return res.status(503).json({ success: false, error: "Unable to verify the selected tutor." });
    }

    const {
        parentId,
        parentName,
        tutorId,
        tutorName,
        subject,
        grade,
        preferredDate,
        preferredTime,
        location,
        message = "",
    } = req.body || {};

    if (parentId !== decodedToken.uid) {
        return res.status(403).json({ success: false, error: "Parent ID does not match the authenticated user." });
    }

    const booking = {
        parentId: decodedToken.uid,
        parentName: parentName?.trim(),
        tutorId: tutorId?.trim(),
        tutorName: tutorName?.trim(),
        subject: subject?.trim(),
        grade: grade?.trim(),
        preferredDate: preferredDate?.trim(),
        preferredTime: preferredTime?.trim(),
        location: location?.trim(),
        message: typeof message === "string" ? message.trim() : message,
    };

    const missingFields = bookingFields.filter(
        (field) =>
            typeof booking[field] !== "string" ||
            booking[field].trim().length === 0,
    );

    if (missingFields.length > 0) {
        return res.status(400).json({
            success: false,
            error: `Required fields are missing or invalid: ${missingFields.join(", ")}.`,
        });
    }

    if (typeof message !== "string") {
        return res.status(400).json({ success: false, error: "Message must be a string." });
    }

    try {
        const bookingRef = await db.collection("bookings").add({
            ...booking,
            status: "pending",
            createdAt: new Date(),
        });

        return res.status(201).json({ success: true, bookingId: bookingRef.id });
    } catch (error) {
        console.error("Failed to save booking request:", error);
        return res.status(500).json({ success: false, error: "Unable to save booking request." });
    }
});

module.exports = router;
