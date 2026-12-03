import type { ApiResult } from './handlers';

export async function postRoute(
  request: Request,
  route: string,
  handler: (body: unknown) => Promise<ApiResult>,
): Promise<Response> {
  let body: unknown = {};
  try {
    body = await request.json();
  } catch (error) {
    console.error(`${route} received a body that was not JSON`, error);
    body = {};
  }

  try {
    const result = await handler(body);
    return Response.json(result.body, { status: result.status });
  } catch (error) {
    console.error(`${route} failed`, error);
    return Response.json({ error: 'Unexpected server error' }, { status: 500 });
  }
}
