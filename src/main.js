/* recollect.html - Core Gameplay and Interactive Systems */

document.addEventListener('DOMContentLoaded', () => {
  
  // --- Game State ---
  const state = {
    progress: 0,
    totalWidgets: 5,
    widgets: {
      profile: { fixed: false, name: '프로필 사진', selector: '#drag-profile', slot: '#slot-profile' },
      bgm: { fixed: false, name: 'BGM 플레이어', selector: '#drag-bgm', slot: '#slot-bgm' },
      minimi: { fixed: false, name: '미니미 캐릭터', selector: '#drag-minimi', slot: '#slot-minimi' },
      diary: { fixed: false, name: '다이어리', selector: '#drag-diary', slot: '#slot-diary' },
      guestbook: { fixed: false, name: '방명록', selector: '#drag-guestbook', slot: '#slot-guestbook' }
    },
    audioInitialized: false,
    audioMuted: false,
    bgmPlaying: false
  };

  // --- Real-time Diary & Guestbook Glitched vs Decoded Content ---
  const narrative = {
    diary: {
      glitch: "뛝뛁쒫륅 뛟뙛쒏... 뛝뛝쒫륅 뛟뙛쒏 뛝뛝쒫륅 뛟뙛쒏. 뛝뛝쒫륅 뛟뙛쒏 뛝뛝쒫륅 뛟뙛쒏.",
      decoded: "2004년 10월 15일 금요일 날씨: 맑음\n\n오늘 서점 라디오에서 익숙한 BGM이 흘러나왔다. 순간 네 생각이 나더라. 우린 매일 이 미니홈피에서 음악을 나누고 시답지 않은 글귀들을 적어두곤 했는데... 10년 뒤, 아니 20년 뒤의 우리도 서로의 미니홈피를 기억하고 있을까? 언젠가 이 플랫폼이 사라지더라도, 우리가 함께 작성했던 이 소스 코드의 조각들이 우리의 어린 시절을 영원히 기억해줬으면 좋겠다."
    },
    guestbook: [
      { name: "일촌_재용", msg: "뛝뛁쒫륅 뛟뙛쒏 뛝뛝쒫륅 뛟뙛쒏..." },
      { name: "일촌_민우", msg: "뛝뛁쒫륅 뛟뙛쒏!" }
    ],
    guestbookDecoded: [
      { name: "일촌_재용", msg: "야! 미니룸 미니미 옷 바꿨네? 주황색이 뭐냐 오렌지족이냐 ㅋㅋㅋ 방명록 남기고 간다~" },
      { name: "일촌_민우", msg: "퍼가요~♡ 요즘 방명록 뜸했다 야? 자주 들러라!" }
    ]
  };

  // --- HTML/CSS Code Editor Content Mock ---
  const codeLines = {
    bgm: '<span class="code-attr">id</span>=<span class="code-val">"bgm-widget"</span> <span class="code-attr">style</span>=<span class="code-val">"visibility: visible; position: absolute; right: 10px; top: 12px;"</span>',
    profile: '<span class="code-attr">id</span>=<span class="code-val">"profile-pic"</span> <span class="code-attr">style</span>=<span class="code-val">"width: 120px; height: 120px; border-radius: 4px; display: block;"</span>',
    minimi: '<span class="code-attr">id</span>=<span class="code-val">"minimi"</span> <span class="code-attr">style</span>=<span class="code-val">"position: absolute; bottom: 30px; left: 50%; transform: translate(-50%, 0); filter: none;"</span>',
    diary: '<span class="code-attr">id</span>=<span class="code-val">"diary-widget"</span> <span class="code-attr">style</span>=<span class="code-val">"width: 100%; border: 1px solid #ccc; font-family: \'Gulim\'; opacity: 1;"</span>',
    guestbook: '<span class="code-attr">id</span>=<span class="code-val">"guestbook-widget"</span> <span class="code-attr">style</span>=<span class="code-val">"display: block; margin-top: 15px; border-top: 1px solid #eee;"</span>'
  };

  // --- System Audio Synth (Web Audio API) ---
  let audioCtx = null;
  let bgmIntervalId = null;

  function initAudio() {
    if (state.audioInitialized) return;
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      state.audioInitialized = true;
      console.log("Web Audio Context Initialized.");
    } catch (e) {
      console.warn("Failed to initialize Web Audio API:", e);
    }
  }

  // Synthesize soft retro beep
  function playBeep(freq, type, duration, volume) {
    if (!audioCtx || state.audioMuted) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();
    
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, audioCtx.currentTime);
    
    gainNode.gain.setValueAtTime(volume || 0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    
    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  // Play click SFX
  function playClickSound() {
    playBeep(600, 'triangle', 0.08, 0.15);
  }

  // Play success chime
  function playSuccessChime() {
    setTimeout(() => playBeep(523.25, 'sine', 0.15, 0.1), 0);   // C5
    setTimeout(() => playBeep(659.25, 'sine', 0.15, 0.1), 80);  // E5
    setTimeout(() => playBeep(783.99, 'sine', 0.15, 0.1), 160); // G5
    setTimeout(() => playBeep(1046.50, 'sine', 0.3, 0.12), 240); // C6
  }

  // Play final completion chime
  function playCompleteFanfare() {
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        playBeep(freq, 'triangle', 0.4, 0.1);
      }, idx * 100);
    });
  }

  // Retro MIDI Lofi BGM generator (loops cozy arpeggio)
  // Progression: Cmaj9 -> Am9 -> Fmaj7 -> G7sus4
  const chords = [
    [130.81, 261.63, 329.63, 392.00, 493.88], // C3, C4, E4, G4, B4
    [110.00, 220.00, 261.63, 329.63, 392.00], // A2, A3, C4, E4, G4
    [87.31, 174.61, 261.63, 349.23, 440.00],  // F2, F3, C4, F4, A4
    [98.00, 196.00, 293.66, 349.23, 440.00]   // G2, G3, D4, F4, A4
  ];

  let chordIndex = 0;
  let arpeggioStep = 0;

  function startBgm() {
    if (!state.widgets.bgm.fixed || state.bgmPlaying) return;
    state.bgmPlaying = true;
    
    // UI update BGM text
    const bgmText = document.getElementById('header-bgm-text');
    if (bgmText) {
      bgmText.textContent = "♬ BGM : Y (Please Tell Me Why) - 프리스타일 (Retro Synth Loop)";
      bgmText.style.color = '#e55a00';
    }
    
    // Play loop
    bgmIntervalId = setInterval(() => {
      if (state.audioMuted || !audioCtx) return;
      
      const currentChord = chords[chordIndex];
      const freq = currentChord[arpeggioStep % currentChord.length];
      
      // Soft arpeggio note
      playBeep(freq, 'triangle', 0.6, 0.05);
      
      arpeggioStep++;
      if (arpeggioStep % 8 === 0) {
        chordIndex = (chordIndex + 1) % chords.length;
      }
    }, 300); // 100 BPM arpeggio
  }

  function stopBgm() {
    if (bgmIntervalId) {
      clearInterval(bgmIntervalId);
    }
    state.bgmPlaying = false;
    const bgmText = document.getElementById('header-bgm-text');
    if (bgmText) {
      bgmText.textContent = "♬ BGM : 일시정지";
    }
  }

  // --- Mute Button Event ---
  const muteBtn = document.getElementById('mute-toggle');
  if (muteBtn) {
    muteBtn.addEventListener('click', (e) => {
      initAudio();
      state.audioMuted = !state.audioMuted;
      if (state.audioMuted) {
        muteBtn.classList.add('muted');
        playClickSound();
      } else {
        muteBtn.classList.remove('muted');
        playClickSound();
        if (state.widgets.bgm.fixed && !state.bgmPlaying) {
          startBgm();
        }
      }
    });
  }

  // --- Dynamic System Clock ---
  function updateTime() {
    const timeDisplay = document.getElementById('system-time');
    if (timeDisplay) {
      // Keep it static or ticking close to the 2004 era
      const now = new Date();
      let hours = now.getHours();
      let minutes = now.getMinutes();
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12;
      minutes = minutes < 10 ? '0' + minutes : minutes;
      timeDisplay.textContent = `${ampm} ${hours}:${minutes}`;
    }
  }
  updateTime();
  setInterval(updateTime, 60000);

  // --- Text Glitch and Decoding System ---
  let glitchIntervals = {};

  function startTextGlitch(elementId, textKey) {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    const glitchChars = "뛝뛁쒫륅뛟뙛쒏륔렧럲뢔뽥뗷릝몃뎡븘믜";
    
    glitchIntervals[elementId] = setInterval(() => {
      let rawText = element.textContent;
      let textArray = rawText.split('');
      for (let i = 0; i < textArray.length; i++) {
        if (Math.random() < 0.15 && textArray[i] !== '\n') {
          textArray[i] = glitchChars[Math.floor(Math.random() * glitchChars.length)];
        }
      }
      element.textContent = textArray.join('');
    }, 150);
  }

  function decodeText(elementId, targetText) {
    // Stop glitching
    if (glitchIntervals[elementId]) {
      clearInterval(glitchIntervals[elementId]);
      delete glitchIntervals[elementId];
    }
    
    const element = document.getElementById(elementId);
    if (!element) return;
    
    element.innerHTML = '';
    const lines = targetText.split('\n');
    let lineIdx = 0;
    
    function revealLine() {
      if (lineIdx >= lines.length) return;
      
      const line = lines[lineIdx];
      const p = document.createElement('p');
      p.style.marginBottom = '8px';
      p.style.minHeight = '14px';
      element.appendChild(p);
      
      let charIdx = 0;
      const revealCharInterval = setInterval(() => {
        if (charIdx < line.length) {
          p.textContent += line[charIdx];
          charIdx++;
          // Soft synth keyboard typing sound
          if (charIdx % 3 === 0) {
            playBeep(400 + Math.random() * 200, 'sine', 0.02, 0.02);
          }
        } else {
          clearInterval(revealCharInterval);
          lineIdx++;
          setTimeout(revealLine, 150);
        }
      }, 25);
    }
    
    revealLine();
  }

  // Start glitches initially
  startTextGlitch('diary-text');

  // --- Bounding Box / Snapping Geometry Helpers ---
  function getCenter(el) {
    const rect = el.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2
    };
  }

  // --- Custom PointerEvent Drag-and-Drop ---
  function makeDraggable(widgetId, key) {
    const dragEl = document.getElementById(widgetId);
    const widgetInfo = state.widgets[key];
    const slotEl = document.querySelector(widgetInfo.slot);
    
    if (!dragEl || !slotEl) return;
    
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let originalLeft = 0;
    let originalTop = 0;
    
    // Store original inline offsets for reset
    originalLeft = parseFloat(dragEl.style.left) || 0;
    originalTop = parseFloat(dragEl.style.top) || 0;
    
    dragEl.addEventListener('pointerdown', (e) => {
      if (widgetInfo.fixed) return;
      initAudio();
      
      isDragging = true;
      dragEl.style.zIndex = '1000';
      
      // Calculate pointer position offset relative to dragEl
      const rect = dragEl.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      originalLeft = rect.left - dragEl.parentElement.getBoundingClientRect().left;
      originalTop = rect.top - dragEl.parentElement.getBoundingClientRect().top;
      
      dragEl.setPointerCapture(e.pointerId);
      playClickSound();
      e.preventDefault();
    });
    
    dragEl.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      
      // Compute new positions
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;
      
      const newLeft = originalLeft + deltaX;
      const newTop = originalTop + deltaY;
      
      dragEl.style.left = `${newLeft}px`;
      dragEl.style.top = `${newTop}px`;
      
      // Check collision/snap distance
      const dragCenter = getCenter(dragEl);
      const slotCenter = getCenter(slotEl);
      const distance = Math.hypot(dragCenter.x - slotCenter.x, dragCenter.y - slotCenter.y);
      
      // Snap range: 45px
      if (distance < 45) {
        slotEl.classList.add('hovered');
      } else {
        slotEl.classList.remove('hovered');
      }
    });
    
    dragEl.addEventListener('pointerup', (e) => {
      if (!isDragging) return;
      isDragging = false;
      dragEl.releasePointerCapture(e.pointerId);
      slotEl.classList.remove('hovered');
      
      // Check for snap completion
      const dragCenter = getCenter(dragEl);
      const slotCenter = getCenter(slotEl);
      const distance = Math.hypot(dragCenter.x - slotCenter.x, dragCenter.y - slotCenter.y);
      
      if (distance < 45) {
        snapWidget(key, dragEl, slotEl);
      } else {
        // Return drag item's z-index to normal
        dragEl.style.zIndex = '100';
        playClickSound();
      }
    });
  }

  // --- Widget Snapping Mechanics ---
  function snapWidget(key, dragEl, slotEl) {
    const widgetInfo = state.widgets[key];
    widgetInfo.fixed = true;
    
    // Clear styles, insert inside slot node, add snap visual class
    slotEl.innerHTML = ''; // Remove placeholder txt
    slotEl.appendChild(dragEl);
    
    dragEl.classList.remove('broken');
    dragEl.classList.add('fixed-snap');
    
    playSuccessChime();
    
    // Update code inspector panel
    updateCodeEditor(key);
    
    // Trigger specific behavior responses
    if (key === 'bgm') {
      startBgm();
      // BGM player local buttons activation
      const playBtn = dragEl.querySelector('.play-btn');
      const track = dragEl.querySelector('.track-title');
      const timer = dragEl.querySelector('.time-elapsed');
      if (playBtn && track) {
        track.textContent = "Y (Please Tell Me Why)";
        timer.textContent = "00:42";
        playBtn.addEventListener('click', () => {
          if (state.bgmPlaying) {
            stopBgm();
            playBtn.textContent = "▶";
          } else {
            startBgm();
            playBtn.textContent = "‖";
          }
          playClickSound();
        });
        playBtn.textContent = "‖";
      }
    } else if (key === 'profile') {
      const desc = document.querySelector('.hp-profile-desc p');
      if (desc) {
        desc.textContent = "사진첩 속의 옛 얼굴들이 미소를 되찾았습니다. 낡은 도트 얼굴이 선명해집니다.";
        desc.classList.remove('text-gray');
      }
    } else if (key === 'diary') {
      decodeText('diary-text', narrative.diary.decoded);
    } else if (key === 'guestbook') {
      // Decode existing guest entries
      const listContainer = dragEl.querySelector('.guestbook-body-ui');
      listContainer.innerHTML = '';
      
      narrative.guestbookDecoded.forEach(entry => {
        const item = document.createElement('div');
        item.className = 'guest-entry';
        item.innerHTML = `<span class="guest-name">${entry.name}:</span><span>${entry.msg}</span>`;
        listContainer.appendChild(item);
      });
      
      // Append Submission Form
      const form = document.createElement('div');
      form.className = 'guest-input-form';
      form.innerHTML = `
        <input type="text" class="guest-input" placeholder="한마디 남기기..." max="50">
        <button class="guest-submit-btn">등록</button>
      `;
      listContainer.appendChild(form);
      
      const submitBtn = form.querySelector('.guest-submit-btn');
      const inputVal = form.querySelector('.guest-input');
      
      submitBtn.addEventListener('click', () => {
        const msg = inputVal.value.trim();
        if (msg) {
          playClickSound();
          const newItem = document.createElement('div');
          newItem.className = 'guest-entry';
          newItem.style.animation = 'code-error-flicker 0.5s';
          newItem.innerHTML = `<span class="guest-name">나(플레이어):</span><span>${msg}</span>`;
          listContainer.insertBefore(newItem, form);
          inputVal.value = '';
          
          // Play click chime
          setTimeout(() => playBeep(880, 'sine', 0.1, 0.05), 100);
          
          // If game is completed, trigger the ending transition after writing comment
          if (state.progress >= state.totalWidgets) {
            triggerEndingSequence();
          }
        }
      });
    } else if (key === 'minimi') {
      const char = dragEl.querySelector('.minimi-character');
      if (char) {
        char.style.animation = 'none'; // Stop floating glitch
      }
    }
    
    // Calculate total progress
    state.progress++;
    const percentage = Math.round((state.progress / state.totalWidgets) * 100);
    
    // Update progress DOM elements
    document.getElementById('completion-rate').textContent = `복구율: ${percentage}%`;
    document.getElementById('status-percentage').textContent = `${percentage}%`;
    
    const statusMain = document.getElementById('status-main');
    if (state.progress === 1) {
      statusMain.textContent = "시스템 상태: 일부 소스 복구됨 (로딩 바 20%)";
    } else if (state.progress < state.totalWidgets) {
      statusMain.textContent = `시스템 상태: 점진적 복구 중 (${percentage}%)`;
    }
    
    // Check if fully cleared
    if (state.progress === state.totalWidgets) {
      statusMain.textContent = "시스템 상태: 모든 DOM 노드 정상 스냅 완료. 방명록 서명 대기.";
      setTimeout(() => {
        playCompleteFanfare();
        alert("모든 기억의 소스 코드가 복구되었습니다!\n방명록에 마침표를 남겨 게임을 완결해 주세요.");
      }, 500);
    }
  }

  // --- Code inspector typist ---
  function updateCodeEditor(key) {
    const codeSpan = document.getElementById(`code-${key}`);
    if (!codeSpan) return;
    
    codeSpan.classList.remove('broken-blink');
    codeSpan.classList.add('fixed');
    
    // Slowly type the corrected HTML/CSS into the code mock window
    const targetHtml = codeLines[key];
    let typedStr = '';
    let i = 0;
    
    // Parse tags to type HTML text nicely (simple char-by-char typewriter)
    codeSpan.innerHTML = '';
    
    // Temporarily dump the HTML but run typing animation internally
    codeSpan.innerHTML = targetHtml;
  }

  // Run error blinking style on the code editor editable fields initially
  Object.keys(state.widgets).forEach(key => {
    const codeSpan = document.getElementById(`code-${key}`);
    if (codeSpan) {
      codeSpan.classList.add('broken-blink');
    }
  });

  // Initialize Draggables
  makeDraggable('drag-profile', 'profile');
  makeDraggable('drag-bgm', 'bgm');
  makeDraggable('drag-minimi', 'minimi');
  makeDraggable('drag-diary', 'diary');
  makeDraggable('drag-guestbook', 'guestbook');

  // --- Window Focus & Close/Open Management ---
  const notepadWin = document.getElementById('notepad-window');
  const browserWin = document.getElementById('browser-window');
  const taskbarNotepad = document.getElementById('taskbar-notepad');
  const taskbarIe = document.getElementById('taskbar-ie');

  const closeNotepadBtn = document.getElementById('close-notepad');
  const minimizeNotepadBtn = document.getElementById('minimize-notepad');
  const iconStatement = document.getElementById('icon-statement');
  const iconGame = document.getElementById('icon-game');
  const iconIe = document.getElementById('icon-ie');

  // Focus helper
  function focusWindow(windowType) {
    if (windowType === 'notepad') {
      notepadWin.style.zIndex = '200';
      browserWin.style.zIndex = '50';
      taskbarNotepad.classList.add('active');
      taskbarIe.classList.remove('active');
      
      // Select corresponding icons
      iconStatement.classList.add('active');
      iconGame.classList.remove('active');
    } else {
      browserWin.style.zIndex = '200';
      notepadWin.style.zIndex = '50';
      taskbarIe.classList.add('active');
      taskbarNotepad.classList.remove('active');
      
      // Select corresponding icons
      iconGame.classList.add('active');
      iconStatement.classList.remove('active');
    }
  }

  // Click on window to focus
  notepadWin.addEventListener('click', () => {
    focusWindow('notepad');
  });
  browserWin.addEventListener('click', () => {
    focusWindow('browser');
  });

  // Close Notepad
  function closeNotepad() {
    notepadWin.style.display = 'none';
    taskbarNotepad.style.display = 'none';
    iconStatement.classList.remove('active');
    playClickSound();
  }
  closeNotepadBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeNotepad();
  });
  minimizeNotepadBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeNotepad();
  });

  // Open Notepad via Shortcut
  iconStatement.addEventListener('click', (e) => {
    e.stopPropagation();
    initAudio();
    notepadWin.style.display = 'flex';
    taskbarNotepad.style.display = 'flex';
    focusWindow('notepad');
    playClickSound();
  });

  // Click IE or game shortcut to focus browser
  const focusBrowserHandler = (e) => {
    e.stopPropagation();
    initAudio();
    browserWin.style.visibility = 'visible';
    focusWindow('browser');
    playClickSound();
  };
  iconGame.addEventListener('click', focusBrowserHandler);
  iconIe.addEventListener('click', focusBrowserHandler);

  // Click taskbar items to focus
  taskbarNotepad.addEventListener('click', (e) => {
    e.stopPropagation();
    if (notepadWin.style.display === 'none') {
      notepadWin.style.display = 'flex';
      focusWindow('notepad');
    } else if (taskbarNotepad.classList.contains('active')) {
      notepadWin.style.display = 'none';
      taskbarNotepad.classList.remove('active');
    } else {
      focusWindow('notepad');
    }
    playClickSound();
  });

  taskbarIe.addEventListener('click', (e) => {
    e.stopPropagation();
    if (taskbarIe.classList.contains('active')) {
      // Toggle minimize
      browserWin.style.visibility = browserWin.style.visibility === 'hidden' ? 'visible' : 'hidden';
      if (browserWin.style.visibility === 'hidden') {
        taskbarIe.classList.remove('active');
      } else {
        focusWindow('browser');
      }
    } else {
      browserWin.style.visibility = 'visible';
      focusWindow('browser');
    }
    playClickSound();
  });

  // --- Ending Sequence ---
  function triggerEndingSequence() {
    const browserWin = document.getElementById('browser-window');
    if (browserWin) {
      browserWin.classList.add('cleared-ending');
    }
    
    const statusMain = document.getElementById('status-main');
    if (statusMain) {
      statusMain.textContent = "시스템 상태: 복구 완료. 기억이 보존되었습니다.";
    }
    
    // Disable all sandbox mouse events
    const sandbox = document.getElementById('game-sandbox');
    if (sandbox) {
      sandbox.style.pointerEvents = 'none';
    }
    
    // Smooth scroll down to Artist Statement
    setTimeout(() => {
      const docOffset = document.querySelector('.page-documentation').offsetTop;
      window.scrollTo({
        top: docOffset,
        behavior: 'smooth'
      });
    }, 1200);
  }

});
