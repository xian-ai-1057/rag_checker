// Entry point: wire the store, actions, renderer, and keyboard shortcuts.
import './styles.css';
import { createStore } from './store.js';
import { createActions } from './actions.js';
import { computeView } from './viewModel.js';
import { createRenderer } from './render.js';
import { attachKeyboard } from './keyboard.js';

const store = createStore();
const actions = createActions(store);
const render = createRenderer(document.getElementById('app'));

store.subscribe((state) => render(computeView(state, actions)));
attachKeyboard(store, actions);

render(computeView(store.getState(), actions));
