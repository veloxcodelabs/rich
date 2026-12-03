import { concierge } from '../../server/handlers';
import { postRoute } from '../../server/vercel';

export function POST(request: Request) {
  return postRoute(request, 'POST /api/gemini/concierge', concierge);
}
