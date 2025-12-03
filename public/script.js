const API = "/api";
const user = JSON.parse(localStorage.getItem("user") || "null");
if (!user) location.href = "login.html";

const userEmail = document.getElementById("userEmail");
const logoutBtn = document.getElementById("logoutBtn");
const addBtn = document.getElementById("addWorkoutBtn");
const dateInput = document.getElementById("date");
const durationInput = document.getElementById("duration");
const notesInput = document.getElementById("notes");
const formError = document.getElementById("formError");
const workoutsList = document.getElementById("workoutsList");
const totalTimeEl = document.getElementById("totalTime");
const weeklyChartCtx = document.getElementById("weeklyChart");

userEmail.textContent = user.email;
logoutBtn.addEventListener("click", () => { localStorage.removeItem("user"); location.href = "login.html"; });

addBtn.addEventListener("click", async () => {
  formError.textContent = "";
  const date = dateInput.value;
  const duration = parseInt(durationInput.value);
  const notes = notesInput.value.trim();
  if (!date || !duration) { formError.textContent = "Dátum és időtartam kötelező"; return; }
  try {
    const res = await fetch(`${API}/workouts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: user.id, date, duration, notes })
    });
    const data = await res.json();
    if (!res.ok) { formError.textContent = data.message || "Hiba"; return; }
    dateInput.value = ""; durationInput.value = ""; notesInput.value = "";
    loadWorkouts();
  } catch (err) { formError.textContent = "Hálózati hiba"; }
});

async function loadWorkouts() {
  try {
    const res = await fetch(`${API}/workouts?user_id=${user.id}`);
    const workouts = await res.json();
    renderWorkouts(workouts);
    renderStats(workouts);
  } catch (err) { console.error(err); }
}

function renderWorkouts(workouts) {
  workoutsList.innerHTML = "";
  if (!workouts.length) { workoutsList.innerHTML = "<p class='small'>Nincsenek edzések.</p>"; return; }
  workouts.forEach(w => {
    const el = document.createElement("div");
    el.className = "workout";
    el.innerHTML = `
      <div>
        <div style="font-weight:700">${w.date}</div>
        <div class="small">${w.duration} perc</div>
        <div class="small">${escapeHtml(w.notes || "")}</div>
      </div>
      <div class="actions">
        <button class="btn ghost" data-id="${w.id}" data-action="ex">Gyakorlatok</button>
        <button class="btn" data-id="${w.id}" data-action="edit">Szerkeszt</button>
        <button class="btn danger" data-id="${w.id}" data-action="del">Törlés</button>
      </div>
    `;
    workoutsList.appendChild(el);
  });

  workoutsList.querySelectorAll("button").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-id");
      const action = btn.getAttribute("data-action");
      if (action === "del") {
        if (!confirm("Biztos törlöd?")) return;
        await fetch(`${API}/workouts/${id}`, { method: "DELETE" });
        loadWorkouts();
      } else if (action === "ex") {
        const res = await fetch(`${API}/workouts/${id}/exercises`);
        const ex = await res.json();
        const list = ex.length ? ex.map(e => `${e.name} — ${e.sets}x${e.reps} @ ${e.weight || 0}kg`).join("\n") : "Nincsenek gyakorlatok";
        if (confirm(list + "\n\nÚj gyakorlat hozzáadása?")) {
          const name = prompt("Gyakorlat neve");
          if (!name) return;
          const reps = parseInt(prompt("Ismétlés (reps)", "8")) || 0;
          const sets = parseInt(prompt("Sorozat (sets)", "3")) || 0;
          const weight = parseFloat(prompt("Súly (kg)", "0")) || 0;
          await fetch(`${API}/workouts/${id}/exercises`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, reps, sets, weight })
          });
          loadWorkouts();
        }
      } else if (action === "edit") {
        const newDate = prompt("Dátum (YYYY-MM-DD)", "");
        const newDuration = parseInt(prompt("Időtartam (perc)", "30"));
        const newNotes = prompt("Megjegyzés", "");
        if (!newDate || !newDuration) return alert("Dátum és időtartam kötelező");
        await fetch(`${API}/workouts/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ date: newDate, duration: newDuration, notes: newNotes })
        });
        loadWorkouts();
      }
    });
  });
}

function renderStats(workouts) {
  const total = workouts.reduce((s,w)=>s+(Number(w.duration)||0),0);
  totalTimeEl.textContent = total;
  const monthly = {};
  workouts.forEach(w => {
    const key = w.date.slice(0,7); // YYYY-MM
    monthly[key] = (monthly[key]||0) + (Number(w.duration)||0);
  });
  const labels = Object.keys(monthly).sort();
  const data = labels.map(l=>monthly[l]);
  if (window._chart) window._chart.destroy();
  window._chart = new Chart(weeklyChartCtx, { type:"bar", data:{ labels, datasets:[{ label:"Idő (perc)", data, backgroundColor:"rgba(79,70,229,0.8)" }] }, options:{plugins:{legend:{display:false}}} });
}

function escapeHtml(s){ return (s||"").replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

loadWorkouts();
