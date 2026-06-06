export default function Stars({ value = 0, onRate, readonly = false, max = 5 }) {
  return (
    <span className="stars">
      {Array.from({ length: max }).map((_, i) => {
        const n = i + 1;
        return (
          <span
            key={n}
            className={`star ${n <= Math.round(value) ? "on" : ""} ${readonly ? "readonly" : ""}`}
            onClick={() => !readonly && onRate && onRate(n)}
            role={readonly ? undefined : "button"}
            title={readonly ? `${value}` : `Rate ${n}`}
          >
            ★
          </span>
        );
      })}
    </span>
  );
}
