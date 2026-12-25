export function sendFile(file: Blob) {
  return { fetch: (request: Request) => fetch(new Request(request, { body: file })) }
}
