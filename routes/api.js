import express from "express";
import bcrypt from "bcrypt";
import * as db from "../data/db.js";

const router = express.Router();

/*
 Auth (simple): register / login
 - POST /api/register  { email, password }
 - POST /api/login     { email, password } -> returns user { id, email }
 (frontend tárolja localStorage-ben a user objektumot)
*/

// Register
router.post("/register", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Hiányzó adatok" });
    if (db.getUserByEmail(email)) return res.status(400).json({ message: "Email már létezik" });
    const hash = await bcrypt.hash(password, 10);
    const saved = db.saveUser(email, hash);
    const user = db.getUserById(saved.lastInsertRowid);
    res.status(201).json({ user: { id: user.id, email: user.email } });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ message: "Szerverhiba" });
  }
});

// Login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = db.getUserByEmail(email);
    if (!user) return res.status(401).json({ message: "Hibás belépési adatok" });
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ message: "Hibás belépési adatok" });
    res.json({ user: { id: user.id, email: user.email } });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Szerverhiba" });
  }
});

/*
 Workouts API (requested endpoints)
 - POST   /api/workouts        body: { user_id, date, duration, notes }
 - GET    /api/workouts        optional query: ?user_id=
 - GET    /api/workouts/:id
 - PUT    /api/workouts/:id    body: { date, duration, notes }
 - DELETE /api/workouts/:id
*/

// Create workout
router.post("/workouts", (req, res) => {
  try {
    const { user_id, date, duration, notes } = req.body;
    if (!user_id || !date || !duration) return res.status(400).json({ message: "Hiányzó adatok" });
    // check user exists
    const user = db.getUserById(user_id);
    if (!user) return res.status(400).json({ message: "Ismeretlen user_id" });
    const saved = db.createWorkout(user_id, date, duration, notes || "");
    const workout = db.getWorkoutById(saved.lastInsertRowid);
    res.status(201).json(workout);
  } catch (err) {
    console.error("Create workout error:", err);
    res.status(500).json({ message: "Szerverhiba" });
  }
});

// Get workouts (all or by user)
router.get("/workouts", (req, res) => {
  try {
    const userId = req.query.user_id;
    const workouts = userId ? db.getWorkouts(userId) : db.getAllWorkouts();
    res.json(workouts);
  } catch (err) {
    console.error("Get workouts error:", err);
    res.status(500).json({ message: "Szerverhiba" });
  }
});

// Get single workout (with exercises)
router.get("/workouts/:id", (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const workout = db.getWorkoutById(id);
    if (!workout) return res.status(404).json({ message: "Nem található" });
    const exercises = db.getExercisesByWorkout(id);
    res.json({ ...workout, exercises });
  } catch (err) {
    console.error("Get workout error:", err);
    res.status(500).json({ message: "Szerverhiba" });
  }
});

// Update workout
router.put("/workouts/:id", (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { date, duration, notes } = req.body;
    if (!date || !duration) return res.status(400).json({ message: "Hiányzó adatok" });
    db.updateWorkout(id, date, duration, notes || "");
    const updated = db.getWorkoutById(id);
    res.json(updated);
  } catch (err) {
    console.error("Update workout error:", err);
    res.status(500).json({ message: "Szerverhiba" });
  }
});

// Delete workout
router.delete("/workouts/:id", (req, res) => {
  try {
    const id = parseInt(req.params.id);
    db.deleteWorkout(id);
    res.json({ ok: true });
  } catch (err) {
    console.error("Delete workout error:", err);
    res.status(500).json({ message: "Szerverhiba" });
  }
});

/* Exercises (simple)
 - POST /api/workouts/:id/exercises  body: { name, reps, sets, weight }
 - GET  /api/workouts/:id/exercises
 - DELETE /api/exercises/:id
*/

router.get("/workouts/:id/exercises", (req, res) => {
  try {
    const wid = parseInt(req.params.id);
    const ex = db.getExercisesByWorkout(wid);
    res.json(ex);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Szerverhiba" });
  }
});

router.post("/workouts/:id/exercises", (req, res) => {
  try {
    const wid = parseInt(req.params.id);
    const { name, reps, sets, weight } = req.body;
    if (!name) return res.status(400).json({ message: "Hiányzó adatok" });
    const saved = db.createExercise(wid, name, reps || 0, sets || 0, weight || 0);
    res.status(201).json({ id: saved.lastInsertRowid, name, reps, sets, weight });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Szerverhiba" });
  }
});

router.delete("/exercises/:id", (req, res) => {
  try {
    const id = parseInt(req.params.id);
    db.deleteExercise(id);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Szerverhiba" });
  }
});

export default router;
