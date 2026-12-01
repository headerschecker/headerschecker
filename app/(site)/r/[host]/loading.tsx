export default function Loading() {
  return (
    <section className="result-empty" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <h1>Checking headers…</h1>
      <p>Following redirects and reading every response header. This usually takes a few seconds.</p>
    </section>
  );
}
