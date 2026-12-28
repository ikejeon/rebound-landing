import { Refusal } from './studios.mjs';

const MAX_BODY = 400_000;

export function json(data, status = 200, headers = {}) {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers },
  });
}

/** The JSON object in a request. */
export async function sent(request) {
  const text = await request.text();
  if (text.length > MAX_BODY) throw new Refusal(413, 'This is too much for one page.');
  try {
    const data = JSON.parse(text);
    if (data && typeof data === 'object') return data;
  } catch {
    // Answered below.
  }
  throw new Refusal(400, 'The request could not be read.');
}

/** Runs `answer`, and turns what goes wrong into an answer that people can read. */
export async function respond(answer) {
  try {
    return await answer();
  } catch (error) {
    if (error instanceof Refusal)
      return json({ message: error.message, ...error.details }, error.status);
    console.error(error);
    return json({ message: 'Something went wrong on our side. Please try again.' }, 500);
  }
}
