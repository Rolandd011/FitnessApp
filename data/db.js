import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

const dataDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

const dbPath = path.join(dataDir, "database.sqlite");
const db = new Database(dbPath);

// users
db.prepare(`CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE,
  password_hash TEXT
)`).run();

// workouts
db.prepare(`CREATE TABLE IF NOT EXISTS workouts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  date TEXT,
  duration INTEGER,
  notes TEXT,
  FOREIGN KEY(user_id) REFERENCES users(id)
)`).run();

// exercises
db.prepare(`CREATE TABLE IF NOT EXISTS exercises (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workout_id INTEGER,
  name TEXT,
  reps INTEGER,
  sets INTEGER,
  weight REAL,
  FOREIGN KEY(workout_id) REFERENCES workouts(id)
)`).run();

// Users
export const getUserByEmail = (email) => db.prepare("SELECT * FROM users WHERE email = ?").get(email);
export const getUserById = (id) => db.prepare("SELECT * FROM users WHERE id = ?").get(id);
export const saveUser = (email, password_hash) => db.prepare("INSERT INTO users(email, password_hash) VALUES (?, ?)").run(email, password_hash);

// Workouts
export const createWorkout = (userId, date, duration, notes) =>
  db.prepare("INSERT INTO workouts(user_id, date, duration, notes) VALUES (?, ?, ?, ?)").run(userId, date, duration, notes);
export const getWorkouts = (userId) =>
  db.prepare("SELECT * FROM workouts WHERE user_id = ? ORDER BY date DESC").all(userId);
export const getAllWorkouts = () =>
  db.prepare("SELECT * FROM workouts ORDER BY date DESC").all();
export const getWorkoutById = (id) =>
  db.prepare("SELECT * FROM workouts WHERE id = ?").get(id);
export const updateWorkout = (id, date, duration, notes) =>
  db.prepare("UPDATE workouts SET date = ?, duration = ?, notes = ? WHERE id = ?").run(date, duration, notes, id);
export const deleteWorkout = (id) => {
  db.prepare("DELETE FROM exercises WHERE workout_id = ?").run(id);
  return db.prepare("DELETE FROM workouts WHERE id = ?").run(id);
};

// Exercises
export const getExercisesByWorkout = (workoutId) =>
  db.prepare("SELECT * FROM exercises WHERE workout_id = ?").all(workoutId);
export const createExercise = (workoutId, name, reps, sets, weight) =>
  db.prepare("INSERT INTO exercises(workout_id, name, reps, sets, weight) VALUES (?, ?, ?, ?, ?)").run(workoutId, name, reps, sets, weight);
export const deleteExercise = (id) =>
  db.prepare("DELETE FROM exercises WHERE id = ?").run(id);

export default db;
