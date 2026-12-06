import '../styles/main.css';
import { Game } from './game/Game.js';

const game = new Game(document.getElementById('canvas-container'));
game.start();
window.addEventListener('beforeunload', () => game.dispose());