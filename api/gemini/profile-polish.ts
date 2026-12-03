import { profilePolish } from '../../server/handlers.js';
import { postRoute } from '../../server/vercel.js';

export function POST(request: Request) {
  return postRoute(request, 'POST /api/gemini/profile-polish', profilePolish);
}
