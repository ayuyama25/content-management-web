import { useQuery } from '@tanstack/react-query';
import { getContents } from '../lib/content.ts';

export function useContents() {
  return useQuery({
    queryKey: ['contents'],
    queryFn: ({ signal }) => getContents(signal),
  });
}
