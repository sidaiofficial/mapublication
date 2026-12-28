import { Suspense } from 'react';
import { LoginPage } from '@/views/AuthPages';
export default function Page() {
  return (
    <Suspense>
      <LoginPage />
    </Suspense>
  );
}
