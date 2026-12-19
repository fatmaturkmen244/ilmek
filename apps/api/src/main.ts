import { loadConfig } from './config.js';
import { createApp } from './server.js';

const config = loadConfig();
createApp(config).listen(config.port, () => {
  console.log(
    `[ilmek-api] :${config.port} aiMode=${config.aiMode} production=${config.production}`,
  );
});
