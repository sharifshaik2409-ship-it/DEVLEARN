export function getOrCreateStudentId(): string {
  try {
    let id = localStorage.getItem('devlearn_student_uid');
    if (!id || !/^[a-zA-Z0-9_-]{8,80}$/.test(id)) {
      id = `dl_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
      localStorage.setItem('devlearn_student_uid', id);
    }
    return id;
  } catch {
    return `dl_session_${Date.now()}`;
  }
}

export async function devlearnFetch(
  url: string,
  opts: RequestInit & { idToken?: string | null; studentName?: string } = {}
): Promise<Response> {
  const { idToken, studentName, headers, ...rest } = opts;
  const h = new Headers(headers);
  if (!h.has('Content-Type') && rest.body) {
    h.set('Content-Type', 'application/json');
  }
  if (idToken) {
    h.set('Authorization', `Bearer ${idToken}`);
  }
  h.set('x-devlearn-student-id', getOrCreateStudentId());
  if (studentName) {
    h.set('x-devlearn-student-name', studentName.slice(0, 80));
  }
  return fetch(url, { ...rest, headers: h });
}
