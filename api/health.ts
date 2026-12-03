import { health } from '../server/handlers';

export function GET() {
  const result = health();
  return Response.json(result.body, { status: result.status });
}
