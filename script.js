
// AttendEase - Created by Kiratjit

const form = document.getElementById("attendanceForm");

const subjectName = document.getElementById("subjectName");
const totalClasses = document.getElementById("totalClasses");
const attendedClasses = document.getElementById("attendedClasses");
const targetInput = document.getElementById("targetInput");

const subjectsList = document.getElementById("subjectsList");
const submitBtn = document.getElementById("submitBtn");
const cancelEdit = document.getElementById("cancelEdit");

let subjects = [];
let editingId = null;

// Load saved subjects from browser
try {
  const savedData = localStorage.getItem("attendEaseSubjects");
  subjects = savedData ? JSON.parse(savedData) : [];

  if (!Array.isArray(subjects)) {
    subjects = [];
  }
} catch (error) {
  subjects = [];
}

// Save data in browser
function saveData() {
  try {
    localStorage.setItem(
      "attendEaseSubjects",
      JSON.stringify(subjects)
    );
  } catch (error) {
    alert("Unable to save data in this browser.");
  }
}

// Prevent HTML injection in subject names
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, function(character) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[character];
  });
}

// Calculate attendance percentage
function calculatePercentage(attended, total) {
  if (total === 0) return 0;
  return (attended / total) * 100;
}

// Calculate how many classes are needed
function calculateNeeded(attended, total, target) {
  if (total === 0 || attended === total) {
    return 0;
  }

  if (target === 100) {
    return Infinity;
  }

  return Math.max(
    0,
    Math.ceil(
      (target * total - attended) / (1 - target)
    )
  );
}

// Calculate how many classes can be missed
function calculateCanMiss(attended, total, target) {
  if (attended === 0) return 0;

  if (target === 1) {
    return attended === total ? 0 : 0;
  }

  return Math.max(
    0,
    Math.floor(
      (attended / target) - total + 0.0000001
    )
  );
}

// Update dashboard statistics
function updateDashboard() {
  const totalSubjects = subjects.length;

  const totalAttended = subjects.reduce(
    (sum, subject) => sum + subject.attended,
    0
  );

  const totalConducted = subjects.reduce(
    (sum, subject) => sum + subject.total,
    0
  );

  const overall = calculatePercentage(
    totalAttended,
    totalConducted
  );

  const averageTarget = totalSubjects
    ? subjects.reduce((sum, subject) => sum + subject.target, 0)
      / totalSubjects
    : 85;

  document.getElementById("totalSubjects").textContent =
    totalSubjects;

  document.getElementById("totalAttended").textContent =
    totalAttended;

  document.getElementById("overallAttendance").textContent =
    overall.toFixed(1) + "%";

  document.getElementById("targetDisplay").textContent =
    averageTarget.toFixed(0) + "%";

  document.getElementById("subjectCount").textContent =
    totalSubjects + (totalSubjects === 1 ? " subject" : " subjects");
}

// Display all subjects
function displaySubjects() {
  updateDashboard();

  if (subjects.length === 0) {
    subjectsList.innerHTML = `
      <div class="empty-state">
        <div>📚</div>
        <h3>No subjects yet!</h3>
        <p>Add your first subject to see your attendance here.</p>
      </div>
    `;
    return;
  }

  subjectsList.innerHTML = subjects.map(subject => {
    const percentage = calculatePercentage(
      subject.attended,
      subject.total
    );

    const isGood = percentage >= subject.target;
    const statusClass = isGood ? "good" : "low";

    const needed = calculateNeeded(
      subject.attended,
      subject.total,
      subject.target
    );

    const canMiss = calculateCanMiss(
      subject.attended,
      subject.total,
      subject.target
    );

    let advice;

    if (isGood) {
      advice = `Great! You are above your ${subject.target}% target. You can miss ${canMiss} more consecutive classes and still remain at or above your target.`;
    } else if (needed === Infinity) {
      advice = `You need perfect attendance from now on, but cannot reach 100% because of previous absences.`;
    } else {
      advice = `Attend the next ${needed} consecutive classes without missing any to reach your ${subject.target}% target.`;
    }

    return `
      <div class="subject-card">

        <div class="subject-header">
          <h3>${escapeHTML(subject.name)}</h3>
          <span class="percentage">
            ${percentage.toFixed(1)}%
          </span>
        </div>

        <div class="progress-track">
          <div
            class="progress-fill ${statusClass}"
            style="width: ${Math.min(percentage, 100)}%"
          ></div>
        </div>

        <div class="subject-details">
          <span>✓ ${subject.attended} attended</span>
          <span>📅 ${subject.total} conducted</span>
          <span>🎯 ${subject.target}% target</span>
        </div>

        <span class="status ${statusClass}">
          ${isGood ? "✓ Target achieved" : "⚠ Below target"}
        </span>

        <div class="advice">
          💡 ${advice}
        </div>

        <div class="subject-actions">
          <button
            class="action-btn"
            onclick="editSubject(${subject.id})"
          >✏️ Edit</button>

          <button
            class="action-btn delete"
            onclick="deleteSubject(${subject.id})"
          >🗑 Delete</button>
        </div>

      </div>
    `;
  }).join("");
}

// Add or update subject
form.addEventListener("submit", function(event) {
  event.preventDefault();

  const name = subjectName.value.trim();
  const total = Number(totalClasses.value);
  const attended = Number(attendedClasses.value);
  const target = Number(targetInput.value);

  if (!name) {
    alert("Please enter a subject name.");
    return;
  }

  if (
    !Number.isSafeInteger(total) ||
    !Number.isSafeInteger(attended) ||
    total < 0 ||
    attended < 0 ||
    attended > total
  ) {
    alert("Please enter valid class numbers. Attended classes cannot exceed conducted classes.");
    return;
  }

  if (
    !Number.isFinite(target) ||
    target < 1 ||
    target > 100
  ) {
    alert("Attendance target must be between 1 and 100.");
    return;
  }

  if (editingId !== null) {
    const subject = subjects.find(
      item => item.id === editingId
    );

    if (subject) {
      subject.name = name;
      subject.total = total;
      subject.attended = attended;
      subject.target = target;
    }

    editingId = null;
    submitBtn.innerHTML = "<span>＋</span> Add Subject";
    cancelEdit.hidden = true;

  } else {
    const newSubject = {
      id: Date.now() + Math.random(),
      name: name,
      total: total,
      attended: attended,
      target: target
    };

    subjects.push(newSubject);
  }

  saveData();
  displaySubjects();
  form.reset();
  targetInput.value = 85;
});

// Edit subject
function editSubject(id) {
  const subject = subjects.find(
    item => item.id === id
  );

  if (!subject) return;

  subjectName.value = subject.name;
  totalClasses.value = subject.total;
  attendedClasses.value = subject.attended;
  targetInput.value = subject.target;

  editingId = id;

  submitBtn.innerHTML = "Save Changes";
  cancelEdit.hidden = false;

  document.querySelector(".add-panel").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

// Cancel editing
cancelEdit.addEventListener("click", function() {
  editingId = null;
  form.reset();
  targetInput.value = 85;

  submitBtn.innerHTML = "<span>＋</span> Add Subject";
  cancelEdit.hidden = true;
});

// Delete subject
function deleteSubject(id) {
  const confirmDelete = confirm(
    "Are you sure you want to delete this subject?"
  );

  if (!confirmDelete) return;

  subjects = subjects.filter(
    subject => subject.id !== id
  );

  if (editingId === id) {
    editingId = null;
    form.reset();
    targetInput.value = 85;
    submitBtn.innerHTML = "<span>＋</span> Add Subject";
    cancelEdit.hidden = true;
  }

  saveData();
  displaySubjects();
}

// Initial display
displaySubjects();
