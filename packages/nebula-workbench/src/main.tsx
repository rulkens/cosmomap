import '@cosmomap/shared/src/styles/global.css';

import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { loadNebulae } from './state/commands/loadNebulae';
import { createNebulaStore } from './state/createStore';
import App from './ui/App/App';

const root = document.getElementById('root');
if (!root) throw new Error('Nebula workbench: #root element not found');

const store = createNebulaStore();
void loadNebulae(store);

createRoot(root).render(
  <Provider store={store}>
    <App />
  </Provider>,
);
