// script.js
document.addEventListener('DOMContentLoaded', () => {

  // --- SignUp Logic ---
  const signupForm = document.getElementById('signupForm');
  if (signupForm) {
    signupForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const username = document.getElementById('username').value.trim();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value.trim();
      const errorMsg = document.getElementById('signupError');
      errorMsg.textContent = '';

      if(password.length < 6) {
        errorMsg.textContent = 'Password must be at least 6 characters.';
        return;
      }

      const users = JSON.parse(localStorage.getItem('studySphereUsers')) || {};
      if (users[username] || Object.values(users).some(u => u.email === email)) {
        errorMsg.textContent = 'Username or Email already exists.';
        return;
      }

      users[username] = {
        username,
        email,
        password, 
        points: 0,
        streak: 0,
        coursesProgress: {},
        plannerTasks: [],
        notes: {}
      };
      localStorage.setItem('studySphereUsers', JSON.stringify(users));
      localStorage.setItem('currentUser', username);
      window.location.href = 'dashboard.html';
    });
  }

  // --- Login Logic ---
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const identifier = document.getElementById('loginIdentifier').value.trim();
      const password = document.getElementById('loginPassword').value.trim();
      const errorMsg = document.getElementById('loginError');
      errorMsg.textContent = '';

      const users = JSON.parse(localStorage.getItem('studySphereUsers')) || {};
      let foundUser = null;

      if(users[identifier]) {
        foundUser = users[identifier];
      } else {
         const userObj = Object.values(users).find(u => u.email === identifier);
         if(userObj) foundUser = userObj;
      }

      if(!foundUser || foundUser.password !== password) {
        errorMsg.textContent = 'Invalid credentials. Please try again.';
        return;
      }

      localStorage.setItem('currentUser', foundUser.username);
      window.location.href = 'dashboard.html';
    });
  }

  // --- Dashboard Logic ---
  const dashboardContent = document.querySelector('.dashboard-layout');
  if (dashboardContent) {
    const currentUser = localStorage.getItem('currentUser');
    if (!currentUser) {
      window.location.href = 'login.html';
      return;
    }

    const users = JSON.parse(localStorage.getItem('studySphereUsers')) || {};
    const userData = users[currentUser];

    const updatePointsAndBadge = () => {
      const pts = userData.points || 0;
      const totalPointsEl = document.getElementById('totalPoints');
      if(totalPointsEl) totalPointsEl.textContent = pts;
      const userBadgeEl = document.getElementById('userBadge');
      if (userBadgeEl) {
        let badge = "Novice";
        if (pts >= 50) badge = "Scholar";
        if (pts >= 200) badge = "Expert";
        if (pts >= 500) badge = "Master";
        userBadgeEl.textContent = badge;
      }
    };
    updatePointsAndBadge();

    // Welcome & Stats
    document.getElementById('welcomeMessage').textContent = `Welcome back, ${userData.username}`;
    document.getElementById('streakCount').textContent = userData.streak;

    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.removeItem('currentUser');
        window.location.href = 'index.html';
      });
    }

    // --- Daily Planner ---
    const taskInput = document.getElementById('newTaskInput');
    const addTaskBtn = document.getElementById('addTaskBtn');
    const taskList = document.getElementById('taskList');

    let tasks = userData.plannerTasks || [];

    const renderTasks = () => {
      taskList.innerHTML = '';
      tasks.forEach((task, index) => {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        
        li.innerHTML = `
          <span>${task.text}</span>
          <div class="task-actions">
            <button class="task-btn check" data-index="${index}">
              <ion-icon name="${task.completed ? 'checkmark-circle' : 'ellipse-outline'}"></ion-icon>
            </button>
            <button class="task-btn delete" data-index="${index}">
              <ion-icon name="trash-outline"></ion-icon>
            </button>
          </div>
        `;
        taskList.appendChild(li);
      });
      saveUserData();
    };

    const saveUserData = () => {
      userData.plannerTasks = tasks;
      users[currentUser] = userData;
      localStorage.setItem('studySphereUsers', JSON.stringify(users));
    };

    if(addTaskBtn) {
      addTaskBtn.addEventListener('click', () => {
        const text = taskInput.value.trim();
        if (text) {
          tasks.push({ text, completed: false });
          taskInput.value = '';
          renderTasks();
        }
      });
    }

    if(taskList) {
      taskList.addEventListener('click', (e) => {
        const target = e.target.closest('.task-btn');
        if (!target) return;
        
        const index = target.getAttribute('data-index');
        if (target.classList.contains('check')) {
          tasks[index].completed = !tasks[index].completed;
        } else if (target.classList.contains('delete')) {
          tasks.splice(index, 1);
        }
        renderTasks();
      });
    }

    if (taskList) renderTasks();

    // --- Pomodoro Timer ---
    const timerDisplay = document.getElementById('timerDisplay');
    const startTimerBtn = document.getElementById('startTimerBtn');
    const resetTimerBtn = document.getElementById('resetTimerBtn');
    
    let timerInterval;
    let timeLeft = 25 * 60; 
    let isTimerRunning = false;

    const updateTimerDisplay = () => {
      const minutes = Math.floor(timeLeft / 60);
      const seconds = timeLeft % 60;
      timerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    };

    if(startTimerBtn) {
      startTimerBtn.addEventListener('click', () => {
        if (isTimerRunning) {
          clearInterval(timerInterval);
          startTimerBtn.textContent = 'Resume';
          isTimerRunning = false;
        } else {
          isTimerRunning = true;
          startTimerBtn.textContent = 'Pause';
          timerInterval = setInterval(() => {
            if (timeLeft > 0) {
              timeLeft--;
              updateTimerDisplay();
            } else {
              clearInterval(timerInterval);
              isTimerRunning = false;
              startTimerBtn.textContent = 'Start';
              alert('Focus session complete! You earned 5 points.');
              userData.points += 5;
              updatePointsAndBadge();
              saveUserData();
            }
          }, 1000);
        }
      });
    }

    if(resetTimerBtn) {
      resetTimerBtn.addEventListener('click', () => {
        clearInterval(timerInterval);
        isTimerRunning = false;
        timeLeft = 25 * 60;
        startTimerBtn.textContent = 'Start';
        updateTimerDisplay();
      });
    }

    // --- Course Roadmaps Logic ---
    const COURSES_DATA = [
      {
        id: 'aptitude',
        title: 'Aptitude Roadmap',
        description: 'Master quantitative and logical aptitude.',
        nodes: [
          { id: 'apt_1', title: 'Basics' },
          { id: 'apt_2', title: 'Arithmetic' },
          { id: 'apt_3', title: 'Algebra' },
          { id: 'apt_4', title: 'Logical Reasoning' },
          { id: 'apt_5', title: 'Verbal Ability' },
          { id: 'apt_6', title: 'Practice Tests' }
        ]
      },
      {
        id: 'networks',
        title: 'Computer Networks',
        description: 'Learn networks from OSI to advanced concepts.',
        nodes: [
          { id: 'cn_1', title: 'Introduction' },
          { id: 'cn_2', title: 'OSI Model' },
          { id: 'cn_3', title: 'TCP/IP' },
          { id: 'cn_4', title: 'Protocols' },
          { id: 'cn_5', title: 'Networking Devices' },
          { id: 'cn_6', title: 'Security' },
          { id: 'cn_7', title: 'Interview Prep' }
        ]
      },
      {
        id: 'dsa',
        title: 'Data Structures & Algorithms',
        description: 'A comprehensive DSA training roadmap.',
        nodes: [
          { id: 'dsa_1', title: 'Basics' },
          { id: 'dsa_2', title: 'Arrays' },
          { id: 'dsa_3', title: 'Linked Lists' },
          { id: 'dsa_4', title: 'Stacks & Queues' },
          { id: 'dsa_5', title: 'Trees' },
          { id: 'dsa_6', title: 'Graphs' },
          { id: 'dsa_7', title: 'Sorting & Searching' },
          { id: 'dsa_8', title: 'Problem Solving' }
        ]
      }
    ];

    if(!userData.coursesProgress) userData.coursesProgress = {};
    
    const roadmapContainer = document.getElementById('roadmapCardsContainer');

    const renderRoadmaps = () => {
      if(!roadmapContainer) return;
      roadmapContainer.innerHTML = '';

      COURSES_DATA.forEach(course => {
        const progress = userData.coursesProgress[course.id] || [];
        const completedCount = progress.length;
        const totalNodes = course.nodes.length;
        const progressPercentage = Math.round((completedCount / totalNodes) * 100);

        const card = document.createElement('div');
        card.className = 'card glass-panel roadmap-card';

        let html = `
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
            <h3 style="margin: 0;">${course.title}</h3>
            <button class="task-btn note-open-btn" style="color: var(--primary);" title="Course Notes">
              <ion-icon name="document-text-outline"></ion-icon>
            </button>
          </div>
          <p style="color: var(--text-muted); font-size: 0.9rem;">${course.description}</p>
          <div style="display: flex; justify-content: space-between; margin-top: 10px; font-size: 0.85rem;">
            <span>Progress</span>
            <span>${progressPercentage}%</span>
          </div>
          <div class="course-progress-bar">
            <div class="course-progress-fill" style="width: ${progressPercentage}%"></div>
          </div>
          <div class="roadmap-flow">
        `;

        let isNextCurrent = false;

        course.nodes.forEach((node, idx) => {
          const isCompleted = progress.includes(node.id);
          let statusClass = '';

          if (isCompleted) {
            statusClass = 'completed';
          } else if (!isCompleted && !isNextCurrent && (idx === 0 || progress.includes(course.nodes[idx-1].id))) {
            statusClass = 'current';
            isNextCurrent = true; 
          } else {
            statusClass = 'locked';
          }

          html += `
            <div class="roadmap-node ${statusClass}" data-course="${course.id}" data-node="${node.id}">
              <div class="node-circle"></div>
              <div class="node-content">
                <h4>${node.title}</h4>
              </div>
            </div>
          `;
        });

        html += `</div>`; 
        card.innerHTML = html;
        roadmapContainer.appendChild(card);
      });
      
      document.querySelectorAll('.roadmap-node').forEach(nodeEl => {
        nodeEl.addEventListener('click', (e) => {
          const el = e.currentTarget;
          if (el.classList.contains('locked') || el.classList.contains('completed')) return;
          
          if (el.classList.contains('current')) {
            const courseId = el.getAttribute('data-course');
            const nodeId = el.getAttribute('data-node');
            
            if(!userData.coursesProgress[courseId]) userData.coursesProgress[courseId] = [];
            userData.coursesProgress[courseId].push(nodeId);
            
            userData.points += 20; 
            updatePointsAndBadge();
            
            saveUserData();
            renderRoadmaps();
          }
        });
      });

      document.querySelectorAll('.note-open-btn').forEach((btn, idx) => {
        btn.addEventListener('click', () => {
          const course = COURSES_DATA[idx];
          if(window.openNotesModal) window.openNotesModal(course.id, course.title);
        });
      });
    };

    renderRoadmaps();

    // --- Notes Logic ---
    const notesModal = document.getElementById('notesModal');
    const closeNotesBtn = document.getElementById('closeNotesBtn');
    const saveNotesBtn = document.getElementById('saveNotesBtn');
    const notesTextArea = document.getElementById('notesTextArea');
    const notesModalTitle = document.getElementById('notesModalTitle');
    let currentNotesCourseId = null;

    if(!userData.notes) userData.notes = {};

    window.openNotesModal = (courseId, courseTitle) => {
      currentNotesCourseId = courseId;
      notesModalTitle.textContent = `${courseTitle} Notes`;
      notesTextArea.value = userData.notes[courseId] || '';
      notesModal.classList.add('active');
    };

    if(closeNotesBtn) {
      closeNotesBtn.addEventListener('click', () => {
        notesModal.classList.remove('active');
      });
    }

    if(saveNotesBtn) {
      saveNotesBtn.addEventListener('click', () => {
        userData.notes[currentNotesCourseId] = notesTextArea.value;
        saveUserData();
        notesModal.classList.remove('active');
      });
    }

  }

});
