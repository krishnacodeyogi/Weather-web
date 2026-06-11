// Lightweight loading + error presentational components.

export function Loader() {
  return (
    <div className="glass animate-pulse rounded-3xl p-8" aria-busy="true" aria-label="Loading weather">
      <div className="h-8 w-1/2 rounded bg-white/20" />
      <div className="mt-4 h-20 w-1/3 rounded bg-white/20" />
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-16 rounded-2xl bg-white/15" />
        ))}
      </div>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="glass rounded-3xl p-8 text-center" role="alert">
      <p className="text-lg font-semibold">Something went wrong</p>
      <p className="mt-1 opacity-80">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 rounded-full bg-white/20 px-5 py-2 font-medium transition hover:bg-white/30"
        >
          Try again
        </button>
      )}
    </div>
  );
}
