import { Link } from "react-router-dom";

const base =
  "inline-flex items-center justify-center gap-2 font-medium rounded-full transition-all duration-300 active:scale-[0.97]";

const variants = {
  primary: "bg-brand-600 hover:bg-brand-700 text-white shadow-sm hover:shadow-md",
  dark: "bg-zinc-900 hover:bg-zinc-700 text-white",
  outline: "border border-zinc-300 bg-transparent hover:border-zinc-900 text-zinc-800",
  ghost: "text-zinc-700 hover:bg-zinc-100",
};

const sizes = {
  sm: "px-4 py-2 text-sm",
  md: "px-6 py-2.5 text-sm",
  lg: "px-7 py-3.5 text-base",
};

/**
 * Humble-style pill button.
 * <Button to="/search" variant="primary" size="lg">Find Services</Button>
 */
export default function Button({ to, onClick, variant = "primary", size = "md", className = "", children, ...rest }) {
  const cls = `${base} ${variants[variant]} ${sizes[size]} ${className}`;

  if (to) {
    return (
      <Link to={to} className={cls} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <button onClick={onClick} className={cls} {...rest}>
      {children}
    </button>
  );
}
