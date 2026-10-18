import { Router } from '@angular/router';

export function navigateToGameSelector(router: Router, setIds: string[]): void {
  const sets = setIds.filter(id => id.trim() !== '').join(',');
  if (sets) {
    router.navigate(['/games/select'], { queryParams: { sets } });
  } else {
    router.navigate(['/']);
  }
}

export function parseSetsQueryParam(setsParam: string | null | undefined): string[] {
  if (!setsParam) {
    return [];
  }
  return setsParam.split(',').map(id => id.trim()).filter(id => id !== '');
}
