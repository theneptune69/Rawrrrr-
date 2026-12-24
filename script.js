'use strict';

const screens = document.querySelectorAll('.screen');
const snow = document.querySelector('.snow');
const sleighOverlay = document.querySelector('.sleigh-overlay');
const sleigh = document.querySelector('.sleigh');
const yesButton = document.querySelector('.yes-button');
const noButton = document.querySelector('.no-button');
let dodgeCount = 0;
let farewellTimer = null;
let farewellActive = false;

for (let i = 0; i < 18; i++) {
  const flake = document.createElement('span');
  flake.className = 'snowflake';
  flake.textContent = i % 3 === 0 ? '✧' : '•';
  flake.style.left = (3 + (i * 37) % 94) + '%';
  flake.style.fontSize = (8 + i % 5 * 3) + 'px';
  flake.style.animationDuration = (13 + i % 7 * 2) + 's';
  flake.style.animationDelay = (-i * 1.7) + 's';
  snow.appendChild(flake);
}

function showScreen(id) {
  const target = document.getElementById(id);
  if (!target || !target.classList.contains('screen')) return;
  stopGame();
  screens.forEach(screen => {
    const active = screen === target;
    screen.classList.toggle('is-active', active);
    screen.hidden = !active;
  });
  window.scrollTo(0, 0);
  if (id === 'gift-one') resizeGame();
}

document.addEventListener('click', event => {
  const button = event.target.closest('[data-go]');
  if (!button || farewellActive) return;
  showScreen(button.dataset.go);
});

function dodgeNo() {
  dodgeCount++;
  const offsets = [[-24, -12], [24, 10], [-18, 12], [20, -10], [0, 0]];
  const offset = offsets[(dodgeCount - 1) % offsets.length];
  noButton.style.setProperty('--no-x', offset[0] + 'px');
  noButton.style.setProperty('--no-y', offset[1] + 'px');
  yesButton.style.setProperty('--yes-scale', Math.min(1.18, 1 + dodgeCount * 0.025));
}
noButton.addEventListener('pointerenter', event => {
  if (event.pointerType !== 'touch') dodgeNo();
});
noButton.addEventListener('click', dodgeNo);

// The game uses CSS-pixel coordinates while scaling the drawing buffer for sharpness.
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const gameStart = document.getElementById('game-start');
const scoreLabel = document.getElementById('game-score');
const timeLabel = document.getElementById('game-time');
const gameMessage = document.getElementById('game-message');
const game = { running: false, frame: 0, width: 0, height: 0, basketX: 0, score: 0, flakes: [], start: 0, last: 0, spawn: 0 };

function resizeGame() {
  if (!ctx) return;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const oldWidth = game.width;
  game.width = rect.width;
  game.height = rect.height;
  game.basketX = oldWidth ? game.basketX / oldWidth * game.width : game.width / 2;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(game.width * ratio);
  canvas.height = Math.round(game.height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  drawGame();
}

function drawGame() {
  if (!ctx || !game.width) return;
  const w = game.width, h = game.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#edf3ed';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#dce9df';
  ctx.beginPath();
  ctx.moveTo(0, h - 25);
  ctx.quadraticCurveTo(w * .25, h - 42, w * .5, h - 25);
  ctx.quadraticCurveTo(w * .75, h - 9, w, h - 30);
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  game.flakes.forEach(flake => {
    ctx.font = flake.size + 'px Georgia, serif';
    ctx.fillText('❄', flake.x, flake.y);
  });
  const x = game.basketX, y = h - 34;
  ctx.fillStyle = '#718e7a';
  ctx.beginPath(); ctx.moveTo(x - 35, y); ctx.lineTo(x + 35, y); ctx.lineTo(x + 27, y + 22); ctx.lineTo(x - 27, y + 22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#536f5d';
  ctx.fillRect(x - 37, y - 3, 74, 5);
}

function stopGame() {
  if (game.frame) cancelAnimationFrame(game.frame);
  game.frame = 0;
  if (game.running) {
    game.running = false;
    gameStart.innerHTML = 'Restart game <span aria-hidden="true">→</span>';
    gameMessage.textContent = 'Game paused. Start again for a fresh 25 seconds.';
  }
}

function startGame() {
  if (!ctx) {
    gameMessage.textContent = 'Sorry, this browser does not support the game canvas.';
    return;
  }
  stopGame();
  resizeGame();
  game.score = 0; game.flakes = []; game.spawn = 0; game.start = 0; game.last = 0; game.running = true;
  game.basketX = game.width / 2;
  scoreLabel.textContent = '0'; timeLabel.textContent = '25';
  gameStart.innerHTML = 'Restart game <span aria-hidden="true">→</span>';
  gameMessage.textContent = 'Move your finger or pointer to catch the snowflakes.';
  drawGame();
  game.frame = requestAnimationFrame(gameTick);
}

function gameTick(now) {
  if (!game.running) return;
  if (!game.start) { game.start = now; game.last = now; }
  const elapsed = (now - game.start) / 1000;
  const dt = Math.min((now - game.last) / 1000, .05);
  game.last = now;
  timeLabel.textContent = Math.max(0, Math.ceil(25 - elapsed));
  if (elapsed >= 25) {
    game.running = false; game.frame = 0;
    gameMessage.textContent = 'Time is up! You caught ' + game.score + ' snowflake' + (game.score === 1 ? '' : 's') + '.';
    drawGame();
    return;
  }
  game.spawn += dt;
  if (game.spawn >= .45) {
    game.spawn = 0;
    game.flakes.push({ x: 15 + Math.random() * Math.max(1, game.width - 30), y: -15, speed: 65 + Math.random() * 55, size: 17 + Math.random() * 10 });
  }
  game.flakes = game.flakes.filter(flake => {
    const previousY = flake.y;
    flake.y += flake.speed * dt;
    const basketY = game.height - 34;
    if (previousY <= basketY && flake.y >= basketY && Math.abs(flake.x - game.basketX) <= 36) {
      game.score++; scoreLabel.textContent = game.score; return false;
    }
    return flake.y < game.height + 20;
  });
  drawGame();
  game.frame = requestAnimationFrame(gameTick);
}

function moveBasket(clientX) {
  const rect = canvas.getBoundingClientRect();
  game.basketX = Math.max(37, Math.min(game.width - 37, clientX - rect.left));
  drawGame();
}
if (window.PointerEvent) {
  canvas.addEventListener('pointerdown', event => {
    moveBasket(event.clientX);
    if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' || event.buttons || event.pressure) moveBasket(event.clientX);
  });
} else {
  canvas.addEventListener('mousemove', event => moveBasket(event.clientX));
  canvas.addEventListener('touchstart', event => { event.preventDefault(); moveBasket(event.touches[0].clientX); }, { passive: false });
  canvas.addEventListener('touchmove', event => { event.preventDefault(); moveBasket(event.touches[0].clientX); }, { passive: false });
}
canvas.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  game.basketX = Math.max(37, Math.min(game.width - 37, game.basketX + (event.key === 'ArrowLeft' ? -25 : 25)));
  drawGame();
});
gameStart.addEventListener('click', startGame);
window.addEventListener('resize', () => {
  if (document.getElementById('gift-one').classList.contains('is-active')) resizeGame();
});

const questions = [
  { q: "In ISO C, what is the type and size of the ordinary character constant 'A'?", options: ['It has type char and size 1.', 'It has type int and size sizeof(int).', 'It has type unsigned char and size 1.', 'Its type is implementation-defined.'], answer: 1, explanation: "An ordinary character constant has type int in C, so sizeof 'A' equals sizeof(int)." },
  { q: 'Given int i = 1; what does int x = i++ + i++; guarantee?', options: ['x is always 3.', 'x is always 4.', 'The behavior is undefined.', 'The result is unspecified but behavior is defined.'], answer: 2, explanation: 'The two modifications of i are unsequenced relative to each other, so the behavior is undefined.' },
  { q: 'What does int (*p[3])(double) declare?', options: ['A pointer to an array of three functions.', 'An array of three pointers to functions taking double and returning int.', 'A function returning an array of three int pointers.', 'A pointer to a function returning an array of three doubles.'], answer: 1, explanation: 'p is an array of three pointers; each points to a function taking double and returning int.' },
  { q: 'After free(p), where p pointed to a dynamically allocated int, which statement is correct?', options: ['*p remains valid until another allocation.', 'The allocated object has ended its lifetime; p must not be dereferenced.', 'free automatically sets p to NULL.', 'The object still exists but its value is unspecified.'], answer: 1, explanation: 'free ends the allocated object’s lifetime. A dangling pointer cannot be dereferenced; free does not set the variable to NULL.' },
  { q: 'For int a[5], which expression may be formed but must not be dereferenced?', options: ['a + 4', 'a + 5', 'a + 6', 'a - 1'], answer: 1, explanation: 'A pointer one past the last element may be formed, but it cannot be dereferenced. Further outside the array is not permitted.' },
  { q: 'An object is defined as float f. Which lvalue type is always permitted to inspect its object representation?', options: ['int', 'unsigned char', 'double', 'unsigned int'], answer: 1, explanation: 'A character type, including unsigned char, may access an object’s representation. An unrelated int lvalue generally violates the aliasing rules.' },
  { q: 'What does const int * const p declare?', options: ['A modifiable pointer to modifiable int.', 'A modifiable pointer to const int.', 'A const pointer to modifiable int.', 'A const pointer to const int.'], answer: 3, explanation: 'The first const qualifies the pointed-to int; the second qualifies the pointer itself.' },
  { q: 'At file scope, what linkage does static int counter; give counter?', options: ['External linkage.', 'Internal linkage.', 'No linkage.', 'Linkage determined by the linker.'], answer: 1, explanation: 'A file-scope static object has internal linkage: its identifier refers to the same object within that translation unit.' },
  { q: 'With #define SQUARE(x) ((x) * (x)), what is the issue with SQUARE(i++)?', options: ['The macro evaluates i++ twice, causing undefined behavior.', 'The macro always increments i exactly once.', 'The parentheses make repeated evaluation safe.', 'It is a syntax error in all conforming C implementations.'], answer: 0, explanation: 'The argument is substituted twice. The two increments are unsequenced operands of *, producing undefined behavior.' },
  { q: 'What is the worst-case time complexity of binary search on a sorted array of n elements?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], answer: 1, explanation: 'Each comparison approximately halves the remaining search range, giving logarithmic worst-case time.' }
];

const quizForm = document.getElementById('quiz-form');
const quizQuestions = document.getElementById('quiz-questions');
const quizResult = document.getElementById('quiz-result');
questions.forEach((question, index) => {
  const card = document.createElement('article');
  card.className = 'question-card';
  const number = document.createElement('div');
  number.className = 'question-number';
  number.textContent = 'QUESTION ' + String(index + 1).padStart(2, '0') + ' / 10';
  const fieldset = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = question.q;
  fieldset.appendChild(legend);
  question.options.forEach((option, optionIndex) => {
    const label = document.createElement('label');
    label.className = 'option';
    const input = document.createElement('input');
    input.type = 'radio'; input.name = 'question-' + index; input.value = optionIndex;
    const text = document.createElement('span');
    text.textContent = option;
    label.append(input, text);
    fieldset.appendChild(label);
  });
  const explanation = document.createElement('p');
  explanation.className = 'explanation';
  explanation.hidden = true;
  card.append(number, fieldset, explanation);
  quizQuestions.appendChild(card);
});
quizForm.addEventListener('submit', event => {
  event.preventDefault();
  let score = 0;
  questions.forEach((question, index) => {
    const card = quizQuestions.children[index];
    const selected = card.querySelector('input:checked');
    const correct = selected !== null && Number(selected.value) === question.answer;
    if (correct) score++;
    card.classList.toggle('correct', correct);
    card.classList.toggle('incorrect', !correct);
    const explanation = card.querySelector('.explanation');
    explanation.textContent = (correct ? 'Correct. ' : selected ? 'Not quite. ' : 'Not answered. ') + 'Answer: ' + question.options[question.answer] + ' ' + question.explanation;
    explanation.hidden = false;
  });
  quizResult.textContent = 'Your score: ' + score + ' / ' + questions.length + '. Thank you for playing!';
});
quizForm.addEventListener('reset', () => {
  quizQuestions.querySelectorAll('.question-card').forEach(card => {
    card.classList.remove('correct', 'incorrect');
    card.querySelector('.explanation').hidden = true;
  });
  quizResult.textContent = '';
});

function finishFarewell() {
  if (!farewellActive) return;
  farewellActive = false;
  clearTimeout(farewellTimer);
  sleighOverlay.classList.remove('is-flying');
  showScreen('intro');
}
document.getElementById('goodbye').addEventListener('click', () => {
  if (farewellActive) return;
  farewellActive = true;
  sleighOverlay.classList.add('is-flying');
  farewellTimer = setTimeout(finishFarewell, 3500);
});
sleigh.addEventListener('animationend', event => {
  if (event.animationName === 'fly') finishFarewell();
});
