
import { Game } from './game';
import { persistence } from './libs/persistence';

// Global styles are handled in CSS
async function main() {
  const game = new Game();
  
  // Setup UI
  setupUI(game);

  game.scramble().then(() => game.autoSolve());
}

function setupUI(game: Game) {
  const uiContainer = document.createElement('div');
  uiContainer.className = 'ui-container';
  
  const title = document.createElement('h1');
  title.innerText = 'Rubik\'s Cube';
  
  const controls = document.createElement('div');
  controls.className = 'controls';
  
  const btnScramble = document.createElement('button');
  btnScramble.innerText = 'Scramble';
  btnScramble.onclick = () => game.scramble();
  
  const btnSolve = document.createElement('button');
  btnSolve.innerText = 'Solve';
  btnSolve.onclick = () => game.autoSolve();
  
  const btnReset = document.createElement('button');
  btnReset.innerText = 'Reset';
  btnReset.onclick = () => game.reset();
  
  const help = document.createElement('p');
  help.innerText = 'Drag cube faces to rotate layers.\nDrag background to rotate view.';
  help.className = 'help-text';
  
  controls.appendChild(btnScramble);
  controls.appendChild(btnSolve);
  controls.appendChild(btnReset);
  
  uiContainer.appendChild(title);
  uiContainer.appendChild(controls);
  uiContainer.appendChild(help);
  
  document.body.appendChild(uiContainer);
}

main();
