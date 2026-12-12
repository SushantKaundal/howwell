import { ErrorState } from '../components/States.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="pt-6">
      <ErrorState error={{ isNotFound: true }} notFoundTitle="Page not found" notFoundText="We couldn’t find that page. Why not make a quiz instead?" />
    </div>
  );
}
