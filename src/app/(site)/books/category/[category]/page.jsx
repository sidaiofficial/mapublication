import { Suspense } from 'react';
import { BooksPage } from '@/views/BooksPage';
export default function Page() {
  return (
    <Suspense>
      <BooksPage />
    </Suspense>
  );
}
