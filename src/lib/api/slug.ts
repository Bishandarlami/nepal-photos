export function titleToSlug(title: string): string {
  return title.trim().toLowerCase().split(/\s+/).join('-');
}
