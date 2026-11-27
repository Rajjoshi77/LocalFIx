export default function StarRating({ value, onChange, size = "text-xl" }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange?.(n)}
          className={`${size} leading-none transition-transform hover:scale-110 ${
            n <= value ? "text-amber-400" : "text-slate-300"
          }`}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
        >
          {n <= value ? "★" : "☆"}
        </button>
      ))}
    </div>
  );
}
