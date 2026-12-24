import Link from "next/link";
import { MessageCircle } from "lucide-react";
export function Brand() {
  return (
    <Link
      href="/"
      className="brand inline-flex items-center gap-2 text-3xl font-extrabold tracking-tighter"
    >
      <MessageCircle aria-hidden fill="currentColor" className="text-primary" size={34} />
      Fluent
    </Link>
  );
}
