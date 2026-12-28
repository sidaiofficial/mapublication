import { Suspense } from 'react';
import { BooksPage } from '@/views/BooksPage';
export default function Page() {
  return (
    <Suspense>
      <BooksPage presetFilter="best-seller" heading="Best Selling Books" subtitle="Popular titles highlighted in the sample catalog." />
    </Suspense>
  );
}
