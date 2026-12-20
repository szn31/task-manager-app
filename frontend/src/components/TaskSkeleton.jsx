export default function TaskSkeleton({ count = 6 }) {
  return (
    <div className="task-grid" aria-busy="true" aria-label="Loading tasks">
      {Array.from({ length: count }).map((_, i) => (
        <div className="task-card skeleton-card" key={i} aria-hidden="true">
          <div className="skeleton sk-line sk-title" />
          <div className="skeleton sk-line" />
          <div className="skeleton sk-line sk-short" />
          <div className="skeleton sk-line sk-badge" />
        </div>
      ))}
    </div>
  );
}
