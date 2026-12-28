import { ProtectedRoute } from '@/components/ProtectedRoute';
import { SecureReaderPage } from '@/views/SecureReaderPage';
export default function Page() {
  return (
    <ProtectedRoute>
      <SecureReaderPage />
    </ProtectedRoute>
  );
}
