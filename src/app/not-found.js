import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container centered-page">
      <div className="status-page">
        <div className="status-icon is-warning">404</div>
        <h1>Page not found</h1>
        <p>
          The page you are looking for does not exist, or it may have moved.
        </p>
        <div className="row" style={{ justifyContent: "center" }}>
          <Link href="/" className="btn btn-primary">
            Back to home
          </Link>
          <Link href="/docs" className="btn btn-secondary">
            API docs
          </Link>
        </div>
      </div>
    </div>
  );
}
