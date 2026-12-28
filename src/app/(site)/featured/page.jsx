import { Suspense } from 'react';
import { BooksPage } from '@/views/BooksPage';
export default function Page() {
  return (
    <Suspense>
      <BooksPage presetFilter="featured" heading="Featured Books" subtitle="Selected featured titles from the sample catalog." />
    </Suspense>
  );
}
