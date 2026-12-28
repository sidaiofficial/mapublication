import { Suspense } from 'react';
import { LibraryPage } from '@/views/LibraryPage';
export default function Page() {
  return (
    <Suspense>
      <LibraryPage />
    </Suspense>
  );
}
