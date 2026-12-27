import type { IncomingMessage, ServerResponse } from 'node:http';
import { handle } from '../server/app.js';

export const config = { maxDuration: 300 };

export default function handler(req: IncomingMessage, res: ServerResponse) {
  return handle(req, res);
}
