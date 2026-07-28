import Icon from '../components/Icon';
import { Link } from '../router';

export default function NotFoundPage() {
  return (
    <section className="not-found paper-grid">
      <span>404</span>
      <h1>This page slipped out of the notebook.</h1>
      <p>Let&apos;s head back to a page we know.</p>
      <Link className="button button-primary" to="/">
        <Icon name="home" size={18} />
        Go home
      </Link>
    </section>
  );
}
