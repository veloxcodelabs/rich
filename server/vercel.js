// server/vercel.ts
async function postRoute(request, route, handler) {
  let body = {};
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
    return Response.json({ error: "Unexpected server error" }, { status: 500 });
  }
}
export {
  postRoute
};
