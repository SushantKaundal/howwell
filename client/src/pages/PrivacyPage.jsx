import { BRAND } from '../config/brand.js';
import { Card } from '../components/Card.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function PrivacyPage() {
  useDocumentTitle('Privacy');
  return (
    <Card as="article" className="prose-sm grid gap-4 leading-relaxed">
      <h1 className="text-3xl font-bold">Privacy</h1>
      <p className="text-ink-soft">Plain-language summary of what {BRAND.name} stores and why. Last updated: December 2026.</p>

      <h2 className="text-xl font-bold">What we collect</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li><strong>Quiz creators:</strong> the display name you type, your 10 questions and the answers you chose.</li>
        <li><strong>Quiz players:</strong> the nickname you type and your score. We do not store which option you picked for each question.</li>
        <li>No account, email address, phone number or payment details are required or collected.</li>
        <li>Like most websites, our hosting providers may process technical data such as IP addresses to deliver the service and prevent abuse (for example, rate limiting).</li>
      </ul>

      <h2 className="text-xl font-bold">What is public</h2>
      <p>
        Anyone with a quiz link can see the creator’s display name, the questions, and the leaderboard (nicknames and scores).
        Result pages can be opened by anyone who has their link. Please don’t use your full name or personal contact details as a name or nickname,
        and only share links with people you trust.
      </p>

      <h2 className="text-xl font-bold">Your browser</h2>
      <p>
        We keep an unfinished quiz in your browser’s local storage so you don’t lose progress, and your private management key in session storage.
        You can clear these at any time through your browser settings.
      </p>

      <h2 className="text-xl font-bold">Analytics</h2>
      <p>
        If analytics is enabled, we record anonymous events such as “quiz created” or “share clicked”. We do not send names, nicknames, answers,
        management keys or private links to analytics.
      </p>

      <h2 className="text-xl font-bold">Removing data</h2>
      <p>
        Creators can delete their quiz at any time from the private management link. Deleting a quiz permanently removes it and every attempt and
        leaderboard entry for it. If you are a player and want your nickname removed, ask the quiz creator to delete the quiz, or contact the site operator.
      </p>

      <h2 className="text-xl font-bold">Changes</h2>
      <p>We may update this page as the product changes. This summary is not legal advice and does not create guarantees beyond what it describes.</p>
    </Card>
  );
}
