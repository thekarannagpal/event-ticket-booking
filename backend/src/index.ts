import dotenv from 'dotenv';
import { createApp } from './app';
import { getDb } from './db';

dotenv.config();
getDb();

const port = Number(process.env.PORT) || 4000;
createApp().listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
