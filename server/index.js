import { createApp } from './app.js';
import * as store from './store.js';

const PORT = process.env.PORT || 3001;

await store.ensureDir();
createApp().listen(PORT, () => {
  console.log(`PKM server on http://localhost:${PORT} (notes in ${store.notesDir()})`);
});
