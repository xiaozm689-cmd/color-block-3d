import '../styles/main.css';
import { Game } from './game/Game.js';

const container = document.getElementById('canvas-container');
const game = new Game(container);
game.start();
window.addEventListener('beforeunload', () => game.dispose());