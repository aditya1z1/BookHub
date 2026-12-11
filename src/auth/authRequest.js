export async function authRequest(path, options = {}) {
  let response
  try {
    response = await fetch(path, {
      credentials: 'include',
      ...options,
      headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
    })
  } catch {
    throw new Error('BookHub could not reach the server. Check that the backend is running.')
  }
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.message || 'The request could not be completed.')
  return body
}
