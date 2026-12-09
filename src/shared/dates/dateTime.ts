/** `2026-12-08T15:00:00.000Z` → `08/12/2026 às 12:00` (horário local). */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  const day = date.toLocaleDateString('pt-BR');
  const time = date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${day} às ${time}`;
}
