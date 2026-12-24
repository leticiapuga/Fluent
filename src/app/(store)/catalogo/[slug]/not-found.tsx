import Link from "next/link";
export default function Missing() {
  return (
    <section className="py-16">
      <p className="mb-3 text-primary">404</p>
      <h1>Produto não encontrado</h1>
      <Link className="btn mt-7" href="/catalogo">
        Voltar ao catálogo
      </Link>
    </section>
  );
}
