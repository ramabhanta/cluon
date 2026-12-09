import 'dotenv/config';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 5000;
const app = createApp();

app.listen(PORT, () => {
  console.log(`⚡ Cluon Neural Core v2.6 listening on http://localhost:${PORT}`);
});
