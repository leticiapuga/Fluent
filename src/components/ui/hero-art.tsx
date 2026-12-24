import Image from "next/image";
export function HeroArt() {
  return (
    <Image
      src="/hero.webp"
      alt=""
      width={1402}
      height={1122}
      unoptimized
      className="mx-auto w-full max-w-[570px]"
      loading="eager"
    />
  );
}
