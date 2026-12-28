import { Suspense } from 'react';
import { BooksPage } from '@/views/BooksPage';
export default function Page() {
  return (
    <Suspense>
      <BooksPage presetFilter="new-arrival" heading="New Arrivals" subtitle="Recent additions to the Maa Akshara sample bookstore." />
    </Suspense>
  );
}
