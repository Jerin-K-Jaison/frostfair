// Keep the festive bulb row; hanging character/tree decorations are intentionally removed.
(() => {
  const lights = document.createElement('div');
  lights.className = 'lights';
  lights.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(lights, document.querySelector('header'));

  // Ask for the player's name once per visit
  const input = document.getElementById('name'), intro = document.getElementById('intro');
  const ask = document.createElement('dialog'); ask.id = 'ask';
  ask.innerHTML = '<h2>Welcome to GECT Arcade</h2><p>Enter your name so your scores reach the leaderboard.</p><form method="dialog"><input maxlength="16" required pattern=".*[^ &lt;&gt;].*" placeholder="Your name" aria-label="Your name"><button>Start playing</button></form>';
  document.body.append(ask);
  const field = ask.querySelector('input');
  ask.addEventListener('cancel', e => e.preventDefault());
  ask.querySelector('form').addEventListener('submit', () => {
    input.value = field.value.trim(); localStorage.setItem('name', input.value); sessionStorage.setItem('named', 1);
    claimPlayerName(true);
  });
  const open = () => { if (!ask.open && !sessionStorage.getItem('named')) { field.value = input.value; ask.showModal(); } };
  if (intro.classList.contains('gone')) open();
  else new MutationObserver((m, o) => { if (intro.classList.contains('gone')) { o.disconnect(); open(); } }).observe(intro, { attributes: true });
})();
