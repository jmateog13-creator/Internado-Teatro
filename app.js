// app.js
const appContainer = document.getElementById('app-container');
let state = {
  characterId: null,
  sceneId: null,
  gameId: null,
  currentLineIdx: 0,
};

let completedGames = JSON.parse(localStorage.getItem('internadoProgress')) || {};

function saveProgress() {
  const key = `${state.characterId}-${state.sceneId}-${state.gameId}`;
  completedGames[key] = true;
  localStorage.setItem('internadoProgress', JSON.stringify(completedGames));
}

const GAMES = [
  { id: 'improvisacio', title: 'Improvisació d\'Emergència', desc: 'T\'has quedat en blanc! Inventa què dir.' },
  { id: 'paraules-clau', title: 'Les Paraules Clau', desc: 'Omple els buits de la teva frase.' },
  { id: 'ordena-puzle', title: 'Ordena el Puzle', desc: 'Reconstrueix la teva frase a blocs.' },
  { id: 'qui-va-davant', title: 'Qui va davant meu?', desc: 'Adivina quin és el teu peu d\'entrada.' },
  { id: 'timeline', title: 'Timeline de l\'Escena', desc: 'Ordena cronològicament les teves frases.' },
  { id: 'veritat-mentida', title: 'Veritat o Mentida', desc: 'Detecta paraules canviades.' },
  { id: 'camera-rapida', title: 'Càmera Ràpida', desc: '5 segons per adivinar com comença.' },
  { id: 'seleccio-rapida', title: 'Selecció Ràpida', desc: 'Mode de velocitat extrema. Tria ràpid.' }
];

function navigate(view, params = {}) {
  Object.assign(state, params);
  appContainer.innerHTML = '';

  if (view === 'landing') {
    renderLanding();
  } else if (view === 'characters') {
    state = { characterId: null, sceneId: null, gameId: null, currentLineIdx: 0 };
    renderCharacters();
  } else if (view === 'scenes') {
    renderScenes();
  } else if (view === 'dashboard') {
    renderDashboard();
  } else if (view === 'game') {
    renderGame();
  }
}

function renderLanding() {
  const tpl = document.getElementById('tpl-landing').content.cloneNode(true);
  appContainer.appendChild(tpl);
}

function renderCharacters() {
  const tpl = document.getElementById('tpl-character-selector').content.cloneNode(true);
  const grid = tpl.querySelector('#character-grid');
  
  const chars = scriptData.personatges.filter(c => c.escenes && c.escenes.length > 0);
  chars.forEach(char => {
    const btn = document.createElement('button');
    btn.className = 'glass-card text-center';
    // Removed the scenes count paragraph here
    btn.innerHTML = `<div class="avatar">${char.avatar || '🎭'}</div><h3>${char.nom}</h3>`;
    btn.onclick = () => {
      if (char.escenes.length === 1) {
        navigate('dashboard', { characterId: char.id, sceneId: char.escenes[0].id });
      } else {
        navigate('scenes', { characterId: char.id });
      }
    };
    grid.appendChild(btn);
  });
  
  appContainer.appendChild(tpl);
}

function renderScenes() {
  const tpl = document.getElementById('tpl-scene-selector').content.cloneNode(true);
  const char = scriptData.personatges.find(c => c.id === state.characterId);
  tpl.querySelector('#scene-selector-title').textContent = char.nom;
  
  const grid = tpl.querySelector('#scene-grid');
  char.escenes.forEach(scene => {
    const btn = document.createElement('button');
    btn.className = 'glass-card';
    btn.innerHTML = `<h3 style="color:var(--color-brand-light)">Escena</h3><h2>${scene.titol}</h2><p>${scene.linies.length} rèpliques</p>`;
    btn.onclick = () => navigate('dashboard', { sceneId: scene.id });
    grid.appendChild(btn);
  });

  appContainer.appendChild(tpl);
}

function renderDashboard() {
  const tpl = document.getElementById('tpl-dashboard').content.cloneNode(true);
  const char = scriptData.personatges.find(c => c.id === state.characterId);
  const scene = char.escenes.find(s => s.id === state.sceneId);
  
  tpl.querySelector('#dash-scene-title').textContent = scene.titol;
  tpl.querySelector('#dash-scene-info').textContent = `${scene.linies.length} rèpliques en aquesta escena.`;
  
  tpl.querySelector('#btn-back-dashboard').onclick = () => {
    if (char.escenes.length > 1) navigate('scenes');
    else navigate('characters');
  };

  const grid = tpl.querySelector('#games-grid');
  
  const silentChars = ['boris', 'precious', 'zakariae', 'ouweys'];
  if (silentChars.includes(state.characterId)) {
    const btn = document.createElement('button');
    btn.className = 'glass-card';
    btn.style.gridColumn = '1 / -1';
    btn.innerHTML = `<h3>📖 Llegir tota l'escena</h3><p>Com que el teu personatge actua però no parla, la teva tasca és llegir i entendre tota l'escena on participes.</p>`;
    btn.onclick = () => {
      state.gameId = 'llegir-escena';
      state.currentLineIdx = 0;
      navigate('game');
    };
    grid.appendChild(btn);
  } else {
    GAMES.forEach(game => {
      const btn = document.createElement('button');
      btn.className = 'glass-card';
      
      const key = `${state.characterId}-${state.sceneId}-${game.id}`;
      const isDone = completedGames[key];
      
      if (isDone) {
        btn.style.borderColor = '#22c55e';
        btn.style.boxShadow = '0 0 15px rgba(34, 197, 94, 0.2)';
        btn.innerHTML = `<h3>${game.title}</h3><p>${game.desc}</p><div style="color:#22c55e; margin-top:1rem; font-weight:bold; display:flex; align-items:center"><span style="margin-right:5px">✔</span> Completat</div>`;
      } else {
        btn.innerHTML = `<h3>${game.title}</h3><p>${game.desc}</p>`;
      }
      
      btn.onclick = () => {
        state.gameId = game.id;
        state.currentLineIdx = 0;
        navigate('game');
      };
      grid.appendChild(btn);
    });
  }

  appContainer.appendChild(tpl);
}

function renderGame() {
  const tpl = document.getElementById('tpl-game-container').content.cloneNode(true);
  tpl.querySelector('#btn-back-game').onclick = () => navigate('dashboard');
  appContainer.appendChild(tpl);
  
  runGameLogic();
}

function getGameData() {
  const char = scriptData.personatges.find(c => c.id === state.characterId);
  const scene = char.escenes.find(s => s.id === state.sceneId);
  return { char, scene, line: scene.linies[state.currentLineIdx] };
}

function nextLine() {
  state.currentLineIdx++;
  runGameLogic();
}

function runGameLogic() {
  const { scene, line } = getGameData();
  const area = document.getElementById('game-area');
  area.innerHTML = '';
  
  if (!line && state.gameId !== 'timeline') {
    saveProgress();
    area.innerHTML = `<h2>Molt bé! Has acabat.</h2><button class="game-btn mt-4" onclick="navigate('dashboard')">Tornar al menú</button>`;
    return;
  }

  let title = "Llegir Escena";
  if (state.gameId !== 'llegir-escena') {
    title = GAMES.find(g=>g.id===state.gameId).title;
  }
  const headerHtml = `<h2>${title}</h2><p>Part ${state.currentLineIdx + 1} de ${scene.linies.length}</p>`;
  
  // ==========================================
  // GAME: LLEGIR ESCENA (Silent characters)
  // ==========================================
  if (state.gameId === 'llegir-escena') {
    const linesHtml = line.text.split('\\n').map(l => `<p style="margin-bottom:1rem; font-size:1.2rem; line-height:1.6; text-align:left;">${l}</p>`).join('');
    area.innerHTML = `${headerHtml}<div class="glass-panel mt-4" style="max-height:60vh; overflow-y:auto; padding:2rem;">
      ${linesHtml}
    </div>
    <button class="game-btn mt-4" style="width:100%" onclick="nextLine()">He llegit aquesta part!</button>`;
    return;
  }

  // ==========================================
  // GAME 0: IMPROVISACIÓ D'EMERGÈNCIA
  // ==========================================
  if (state.gameId === 'improvisacio') {
    if (!line.pie_entrada) return nextLine();
    
    area.innerHTML = `${headerHtml}<div class="glass-panel mt-4">
      <h3 style="color:var(--color-accent-pink); margin-bottom: 1.5rem">🚨 Oh no! T'has quedat en blanc!</h3>
      <p class="text-slate-400 mb-2">El teu company acaba de dir-te:</p>
      <p class="game-question">"${line.pie_entrada}"</p>
      <p style="margin-top:2rem; margin-bottom:1rem">Ràpid! Escriu una frase inventada que tingui sentit per salvar l'escena i no tallar el ritme:</p>
      <textarea id="impro-input" class="glass-card" style="width:100%; min-height:100px; font-family:inherit; font-size:1.1rem; resize:none; outline:none; border: 2px solid rgba(255,255,255,0.2)" placeholder="La teva improvisació aquí..."></textarea>
      <button id="check-btn" class="game-btn mt-4" style="background:var(--color-accent-pink); width:100%">Salvar l'escena!</button>
    </div><div id="result-area"></div>`;

    document.getElementById('check-btn').onclick = () => {
      const val = document.getElementById('impro-input').value.trim();
      if (!val) {
        document.getElementById('impro-input').style.borderColor = '#ef4444';
        return;
      }
      
      document.getElementById('check-btn').style.display = 'none';
      document.getElementById('impro-input').disabled = true;
      
      document.getElementById('result-area').innerHTML = `
        <div class="glass-panel mt-4" style="border-color:var(--color-brand-light)">
          <h3 style="color:var(--color-brand-light)">La frase original del guió era:</h3>
          <p class="game-question mt-4">"${line.text}"</p>
          <p class="mt-4" style="font-weight:bold">Sigues sincer/a... Creus que la teva improvisació hauria colat al públic?</p>
          <div class="grid-4 mt-4" style="grid-template-columns: 1fr 1fr">
            <button class="game-btn" style="background:#10b981" id="btn-good">Sí, he salvat l'obra!</button>
            <button class="game-btn" style="background:#f59e0b" id="btn-bad">No, quin desastre 😂</button>
          </div>
        </div>
      `;
      
      const proceed = () => {
        document.getElementById('btn-good').style.display = 'none';
        document.getElementById('btn-bad').style.display = 'none';
        document.getElementById('result-area').innerHTML += `<button class="game-btn mt-4" style="width:100%" id="next-btn">Anar a la següent rèplica</button>`;
        document.getElementById('next-btn').onclick = nextLine;
      };
      
      document.getElementById('btn-good').onclick = proceed;
      document.getElementById('btn-bad').onclick = proceed;
    };
  }

  // ==========================================
  // GAME 1: PARAULES CLAU
  // ==========================================
  else if (state.gameId === 'paraules-clau') {
    const words = line.text.split(' ');
    const numHidden = Math.max(1, Math.floor(words.length * 0.3));
    let hiddenIndices = new Set();
    while (hiddenIndices.size < numHidden && hiddenIndices.size < words.length) {
      const idx = Math.floor(Math.random() * words.length);
      if (words[idx].length > 2) hiddenIndices.add(idx);
    }

    let parsedWords = words.map((w, i) => {
      const clean = w.replace(/[.,!?;:()]/g, '');
      const punc = w.replace(clean, '');
      return { original: w, clean: clean, isHidden: hiddenIndices.has(i), punctuation: punc };
    });

    let sentenceHtml = parsedWords.map((w, i) => {
      if (w.isHidden) {
        return `<input type="text" id="input-${i}" class="input-blank" style="width: ${Math.max(50, w.clean.length * 15)}px" data-ans="${w.clean.toLowerCase()}"> ${w.punctuation}`;
      } else {
        return `<span style="margin: 0 5px">${w.original}</span>`;
      }
    }).join('');

    area.innerHTML = `${headerHtml}<div class="glass-panel mt-4"><p class="text-slate-400 mb-4">Peu d'entrada: "${line.pie_entrada || "Inici de l'escena"}"</p><div style="font-size: 1.5rem; line-height: 2.5; display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-end;">${sentenceHtml}</div></div><button id="check-btn" class="game-btn mt-4">Comprovar</button><div id="result-area"></div>`;

    document.getElementById('check-btn').onclick = () => {
      let allRight = true;
      parsedWords.forEach((w, i) => {
        if (w.isHidden) {
          const inputEl = document.getElementById(`input-${i}`);
          if (inputEl.value.trim().toLowerCase() === w.clean.toLowerCase()) {
            inputEl.classList.add('correct');
            inputEl.classList.remove('wrong');
          } else {
            inputEl.classList.add('wrong');
            inputEl.classList.remove('correct');
            allRight = false;
          }
        }
      });
      if (allRight) {
        document.getElementById('check-btn').style.display = 'none';
        document.getElementById('result-area').innerHTML = `<h3 style="color:#22c55e" class="mt-4">Perfecte!</h3><button class="game-btn mt-4" id="next-btn">Següent</button>`;
        document.getElementById('next-btn').onclick = nextLine;
      }
    };
  }

  // ==========================================
  // GAME 2: ORDENA PUZLE
  // ==========================================
  else if (state.gameId === 'ordena-puzle') {
    const words = line.text.split(' ');
    let blocks = [];
    let currentBlock = [];
    for (let i = 0; i < words.length; i++) {
      currentBlock.push(words[i]);
      if (currentBlock.length >= 3 || i === words.length - 1) {
        blocks.push({ id: i, text: currentBlock.join(' '), index: blocks.length });
        currentBlock = [];
      }
    }
    const shuffled = [...blocks].sort(() => 0.5 - Math.random());
    let selected = [];

    area.innerHTML = `${headerHtml}<div class="glass-panel mt-4"><p class="text-slate-400 mb-4">Peu d'entrada: "${line.pie_entrada || 'Inici'}"</p><div class="puzzle-slot" id="slot"></div><div class="puzzle-pieces" id="pieces"></div></div><div id="result-area"></div>`;
    
    const slotEl = document.getElementById('slot');
    const piecesEl = document.getElementById('pieces');

    const renderPuzzle = () => {
      slotEl.innerHTML = selected.map(b => `<div class="puzzle-piece">${b.text}</div>`).join('');
      piecesEl.innerHTML = shuffled.filter(b => !selected.includes(b)).map(b => `<div class="puzzle-piece" id="piece-${b.id}">${b.text}</div>`).join('');
      
      shuffled.filter(b => !selected.includes(b)).forEach(b => {
        document.getElementById(`piece-${b.id}`).onclick = () => {
          selected.push(b);
          renderPuzzle();
          if (selected.length === blocks.length) checkPuzzle();
        };
      });
    };

    const checkPuzzle = () => {
      const isCorrect = selected.every((b, i) => b.index === i);
      if (isCorrect) {
        document.getElementById('result-area').innerHTML = `<h3 style="color:#22c55e" class="mt-4">Molt bé!</h3><button class="game-btn mt-4" id="next-btn">Següent</button>`;
        document.getElementById('next-btn').onclick = nextLine;
      } else {
        slotEl.style.borderColor = '#ef4444';
        slotEl.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
        setTimeout(() => {
          selected = [];
          slotEl.style.borderColor = 'rgba(255,255,255,0.1)';
          slotEl.style.backgroundColor = 'rgba(255,255,255,0.05)';
          renderPuzzle();
        }, 1000);
      }
    };
    renderPuzzle();
  }

  // ==========================================
  // GAME 3: QUI VA DAVANT MEU
  // ==========================================
  else if (state.gameId === 'qui-va-davant') {
    if (!line.pie_entrada) return nextLine();
    
    // Fetch false cues from other lines
    let falseCues = [];
    scriptData.personatges.forEach(c => c.escenes.forEach(e => e.linies.forEach(l => {
      if (l.pie_entrada && l.pie_entrada !== line.pie_entrada) falseCues.push(l.pie_entrada);
    })));
    falseCues = falseCues.sort(() => 0.5 - Math.random()).slice(0, 2);
    if (falseCues.length < 2) falseCues = ["... (Silenci incòmode)", "(Sona l'alarma)"];

    const options = [
      { text: line.pie_entrada, correct: true },
      { text: falseCues[0], correct: false },
      { text: falseCues[1], correct: false }
    ].sort(() => 0.5 - Math.random());

    let optsHtml = options.map((opt, i) => `<button class="option-btn" id="opt-${i}">"${opt.text}"</button>`).join('');
    area.innerHTML = `${headerHtml}<div class="glass-panel mt-4"><p class="game-question">"${line.text}"</p><div class="game-options">${optsHtml}</div></div><div id="result-area"></div>`;
    
    options.forEach((opt, i) => {
      document.getElementById(`opt-${i}`).onclick = function() {
        if (opt.correct) {
          this.classList.add('option-correct');
          document.getElementById('result-area').innerHTML = `<button class="game-btn mt-4" id="next-btn">Següent</button>`;
          document.getElementById('next-btn').onclick = nextLine;
        } else {
          this.classList.add('option-wrong');
        }
      };
    });
  }

  // ==========================================
  // GAME 4: TIMELINE ESCENA
  // ==========================================
  else if (state.gameId === 'timeline') {
    // Only runs once per scene
    if (state.currentLineIdx > 0) {
      area.innerHTML = `<h2>Molt bé! Has completat el Timeline.</h2><button class="game-btn mt-4" onclick="navigate('dashboard')">Tornar al menú</button>`;
      return;
    }

    const linesToOrder = [...scene.linies].slice(0, 5).map((l, i) => ({ ...l, index: i }));
    const shuffled = [...linesToOrder].sort(() => 0.5 - Math.random());
    let selected = [];

    area.innerHTML = `<h2>Timeline de l'Escena</h2><p>Ordena cronològicament aquestes frases</p><div class="glass-panel mt-4"><div class="puzzle-slot" style="flex-direction:column; min-height: 200px" id="slot"></div><div class="puzzle-pieces" style="flex-direction:column" id="pieces"></div></div><div id="result-area"></div>`;

    const slotEl = document.getElementById('slot');
    const piecesEl = document.getElementById('pieces');

    const renderTimeline = () => {
      slotEl.innerHTML = selected.map((b, i) => `<div class="option-btn" style="padding:10px">${i+1}. ${b.text}</div>`).join('');
      if (selected.length === 0) slotEl.innerHTML = '<p class="text-slate-500">Les teves frases aniran aquí...</p>';
      
      piecesEl.innerHTML = shuffled.filter(b => !selected.includes(b)).map(b => `<button class="option-btn" style="padding:10px" id="piece-${b.id}">${b.text}</button>`).join('');
      
      shuffled.filter(b => !selected.includes(b)).forEach(b => {
        document.getElementById(`piece-${b.id}`).onclick = () => {
          selected.push(b);
          renderTimeline();
          if (selected.length === linesToOrder.length) checkTimeline();
        };
      });
    };

    const checkTimeline = () => {
      const isCorrect = selected.every((b, i) => b.index === i);
      if (isCorrect) {
        saveProgress();
        document.getElementById('result-area').innerHTML = `<h3 style="color:#22c55e" class="mt-4">Línia temporal correcta!</h3><button class="game-btn mt-4" id="next-btn">Acabar</button>`;
        document.getElementById('next-btn').onclick = () => navigate('dashboard');
      } else {
        slotEl.style.borderColor = '#ef4444';
        slotEl.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
        setTimeout(() => {
          selected = [];
          slotEl.style.borderColor = 'rgba(255,255,255,0.1)';
          slotEl.style.backgroundColor = 'rgba(255,255,255,0.05)';
          renderTimeline();
        }, 1500);
      }
    };
    renderTimeline();
  }

  // ==========================================
  // GAME 5: VERITAT O MENTIDA
  // ==========================================
  else if (state.gameId === 'veritat-mentida') {
    const isTruth = Math.random() > 0.5;
    let displayText = line.text;
    
    if (!isTruth) {
      const words = line.text.split(' ');
      let replaceIdx = words.findIndex(w => w.length > 4);
      if (replaceIdx === -1) replaceIdx = 0;
      
      // Get random word from another line
      let randomWord = "pastanaga"; // Fallback
      if (scene.linies.length > 1) {
        const otherLine = scene.linies.find(l => l.id !== line.id) || scene.linies[0];
        const otherWords = otherLine.text.split(' ').filter(w => w.length > 3);
        if (otherWords.length > 0) randomWord = otherWords[0].replace(/[.,!?;:()]/g, '');
      }
      
      words[replaceIdx] = `<span style="color:var(--color-accent-pink); font-weight:bold">${randomWord}</span>`;
      displayText = words.join(' ');
    }

    area.innerHTML = `${headerHtml}<div class="glass-panel mt-4" style="min-height: 200px; display:flex; align-items:center; justify-content:center"><p class="game-question" style="font-size:2rem">${displayText}</p></div><div class="grid-4 mt-4" style="grid-template-columns: 1fr 1fr"><button class="game-btn" style="background:#10b981" id="btn-true">VERITAT</button><button class="game-btn" style="background:#f43f5e" id="btn-false">MENTIDA</button></div><div id="result-area"></div>`;
    
    const handleAnswer = (guessTruth) => {
      document.getElementById('btn-true').style.display = 'none';
      document.getElementById('btn-false').style.display = 'none';
      
      if (guessTruth === isTruth) {
        document.getElementById('result-area').innerHTML = `<h3 style="color:#22c55e" class="mt-4">Correcte! ${isTruth ? 'Així mateix és la frase.' : 'La paraula era infiltrada.'}</h3><button class="game-btn mt-4" id="next-btn">Següent</button>`;
      } else {
        document.getElementById('result-area').innerHTML = `<h3 style="color:#ef4444" class="mt-4">Incorrecte! La frase original era:<br>"${line.text}"</h3><button class="game-btn mt-4" id="next-btn">Següent</button>`;
      }
      document.getElementById('next-btn').onclick = nextLine;
    };

    document.getElementById('btn-true').onclick = () => handleAnswer(true);
    document.getElementById('btn-false').onclick = () => handleAnswer(false);
  }

  // ==========================================
  // GAME 6: CÀMERA RÀPIDA
  // ==========================================
  else if (state.gameId === 'camera-rapida') {
    if (!line.pie_entrada) return nextLine();
    
    const firstWord = line.text.split(' ')[0].replace(/[.,!?;:()]/g, '');
    let falseWords = [];
    scriptData.personatges.forEach(c => c.escenes.forEach(e => e.linies.forEach(l => {
      const fw = l.text.split(' ')[0].replace(/[.,!?;:()]/g, '');
      if (fw.length > 2 && fw.toLowerCase() !== firstWord.toLowerCase()) falseWords.push(fw);
    })));
    falseWords = [...new Set(falseWords)].sort(() => 0.5 - Math.random()).slice(0, 3);
    
    const options = [
      { text: firstWord, correct: true },
      ...falseWords.map(w => ({ text: w, correct: false }))
    ].sort(() => 0.5 - Math.random());

    let optsHtml = options.map((opt, i) => `<button class="option-btn text-center font-bold" style="font-size:1.5rem" id="opt-${i}">${opt.text.toUpperCase()}</button>`).join('');
    area.innerHTML = `${headerHtml}<div class="timer" id="timer">5</div><div class="glass-panel"><p class="text-slate-400 mb-4">Peu d'entrada: "${line.pie_entrada}"</p><div class="grid-4" style="grid-template-columns: 1fr 1fr">${optsHtml}</div></div><div id="result-area"></div>`;
    
    let time = 5;
    let timer = setInterval(() => {
      time--;
      if (document.getElementById('timer')) {
        document.getElementById('timer').textContent = time;
      }
      if (time <= 0) {
        clearInterval(timer);
        disableButtons();
        document.getElementById('result-area').innerHTML = `<div class="mt-4"><h3 style="color:#ef4444">Temps Esgotat!</h3><p>Era: "${line.text}"</p><button class="game-btn mt-4" id="next-btn">Següent</button></div>`;
        if (document.getElementById('next-btn')) document.getElementById('next-btn').onclick = nextLine;
      }
    }, 1000);

    const disableButtons = () => {
      options.forEach((opt, i) => { if(document.getElementById(`opt-${i}`)) document.getElementById(`opt-${i}`).disabled = true; });
    };

    options.forEach((opt, i) => {
      document.getElementById(`opt-${i}`).onclick = function() {
        clearInterval(timer);
        disableButtons();
        if (opt.correct) {
          this.classList.add('option-correct');
          document.getElementById('result-area').innerHTML = `<button class="game-btn mt-4" id="next-btn">Següent</button>`;
          document.getElementById('next-btn').onclick = nextLine;
        } else {
          this.classList.add('option-wrong');
          document.getElementById('result-area').innerHTML = `<div class="mt-4"><h3 style="color:#ef4444">Incorrecte!</h3><p>Era: "${line.text}"</p><button class="game-btn mt-4" id="next-btn">Següent</button></div>`;
          document.getElementById('next-btn').onclick = nextLine;
        }
      };
    });
  }

  // ==========================================
  // GAME 7: SELECCIÓ RÀPIDA
  // ==========================================
  else if (state.gameId === 'seleccio-rapida') {
    let falseOption = "Oh, mira un ocell volant! (Fake)";
    let allLines = [];
    scriptData.personatges.forEach(c => c.escenes.forEach(e => e.linies.forEach(l => {
      if (l.text !== line.text && l.text.length > 10) allLines.push(l.text);
    })));
    if (allLines.length > 0) falseOption = allLines[Math.floor(Math.random() * allLines.length)];

    const options = [
      { text: line.text, correct: true },
      { text: falseOption, correct: false }
    ].sort(() => 0.5 - Math.random());

    let optsHtml = options.map((opt, i) => `<button class="option-btn text-center" style="font-size:1.5rem" id="opt-${i}">"${opt.text}"</button>`).join('');
    area.innerHTML = `${headerHtml}<div class="glass-panel"><p class="text-slate-400 mb-4">Després de: "${line.pie_entrada || "Inici de l'escena"}"</p><div class="game-options" style="display:grid; grid-template-columns:1fr; gap:1rem">${optsHtml}</div></div><div id="result-area"></div>`;
    
    options.forEach((opt, i) => {
      document.getElementById(`opt-${i}`).onclick = function() {
        if (opt.correct) {
          this.classList.add('option-correct');
          setTimeout(nextLine, 1000);
        } else {
          this.classList.add('option-wrong');
          document.getElementById('result-area').innerHTML = `<div class="mt-4"><h3 style="color:#ef4444">Incorrecte!</h3><p>Era: "${line.text}"</p><button class="game-btn mt-4" id="next-btn">Següent</button></div>`;
          document.getElementById('next-btn').onclick = nextLine;
        }
      };
    });
  }
}

// Start app by defaulting to landing page
navigate('landing');
