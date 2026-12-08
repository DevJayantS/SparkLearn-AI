import { getConfig } from './config.js';
import { createApp } from './app.js';

const config = getConfig();
const app = createApp({ config });

app.listen(config.port, () => {
  console.log(`Server listening on http://localhost:${config.port} (model: ${config.geminiModel})`);
});
