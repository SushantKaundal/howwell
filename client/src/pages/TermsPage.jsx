import { BRAND } from '../config/brand.js';
import { Card } from '../components/Card.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function TermsPage() {
  useDocumentTitle('Terms');
  return (
    <Card as="article" className="grid gap-4 leading-relaxed">
      <h1 className="text-3xl font-bold">Terms of use</h1>
      <p className="text-ink-soft">Plain-language terms for using {BRAND.name}. Last updated: December 2026.</p>
      <ul className="list-disc space-y-2 pl-5">
        <li>{BRAND.name} is a free, just-for-fun quiz. Scores are a playful challenge, not a measure of any relationship.</li>
        <li>Be kind. Don’t write custom questions or names that are hateful, harassing, sexual, or that reveal anyone’s private information.</li>
        <li>Don’t use the service to spam, impersonate others, or attempt to break or overload it.</li>
        <li>You are responsible for who you share your quiz link and private management link with. Keep the management link private.</li>
        <li>We may remove content or quizzes that break these terms, and we may change or discontinue the service.</li>
        <li>The service is provided “as is”, without warranties. We don’t promise it will always be available or error-free.</li>
        <li>If you lose your management link, we cannot recover it for you.</li>
      </ul>
      <p className="text-sm text-ink-soft">These terms are a plain-language summary and are not legal advice.</p>
    </Card>
  );
}
