// @ts-check
import { createMockApi } from './app.mjs';

const port = Number(process.env['MOCK_API_PORT'] ?? 3001);

createMockApi().listen(port, () => {
  console.warn(`Mock API listening on http://localhost:${port}/api (data resets on restart)`);
});
