export const priorities = ['Low', 'Medium', 'High'];
export const statuses = ['Open', 'In Progress', 'Resolved'];

export function parseTicket(input) {
  const title = typeof input?.title === 'string' ? input.title.trim() : '';
  const description = typeof input?.description === 'string' ? input.description.trim() : '';
  const priority = input?.priority;
  if (!title || title.length > 120 || !description || description.length > 2000 || !priorities.includes(priority)) {
    return null;
  }
  return { title, description, priority };
}
