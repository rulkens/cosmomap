/** Replaces one of a nebula's committed files; throws the server's own words if it refuses. */
export async function putNebulaFile(
  id: string,
  file: 'look' | 'recipe',
  body: object,
): Promise<void> {
  const response = await fetch(`/api/nebula/${id}/${file}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(((await response.json()) as { error: string }).error);
}
