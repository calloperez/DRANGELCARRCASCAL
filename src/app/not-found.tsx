import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-ivory px-6 text-center">
      <div>
        <p className="font-serif text-5xl font-semibold text-navy-950">404</p>
        <p className="mt-2 text-sm text-stone">No encontramos esta página o el registro no existe.</p>
        <Link href="/dashboard" className="mt-6 inline-block rounded-lg bg-gold-500 px-4 py-2 text-sm font-medium text-navy-950">Volver al dashboard</Link>
      </div>
    </div>
  );
}
