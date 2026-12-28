import { Suspense } from 'react';
import { RegisterPage } from '@/views/AuthPages';
export default function Page() {
  return (
    <Suspense>
      <RegisterPage />
    </Suspense>
  );
}
