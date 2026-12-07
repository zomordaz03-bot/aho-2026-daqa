/** The official backend edits addresses with PUT; PATCH returns HTTP 405. */
export function addressUpdateRequest(id: string, input: object) {
  return {
    path: `/customer/addresses/${encodeURIComponent(id)}`,
    options: { method: "PUT", body: JSON.stringify(input) },
  };
}