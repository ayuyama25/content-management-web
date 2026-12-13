import { useQuery } from '@tanstack/react-query';
import { getContents } from '../lib/content.ts';
import { contentsQueryKey } from '../lib/queryKeys.ts';

export function useContents() {
  return useQuery({
    queryKey: contentsQueryKey,
    queryFn: ({ signal }) => getContents(signal),
  });
}
