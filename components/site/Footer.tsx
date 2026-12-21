import Link from "next/link";
import Logo from "@/components/Logo";
import { contactEmail } from "@/lib/site";

const link = "py-2.5 hover:underline underline-offset-4";

export default function Footer() {
  return (
    <footer className="bg-night text-white">
      <div className="mx-auto flex w-full max-w-[1240px] flex-wrap items-center gap-x-8 gap-y-4 px-5 py-12 sm:px-8">
        <Link href="/" className="mr-auto">
          <Logo onNight />
        </Link>
        <Link href="/#tarifs" className={link}>Tarifs</Link>
        {contactEmail && <Link href="/contact" className={link}>Contact</Link>}
        <Link href="/login" className={link}>Se connecter</Link>
      </div>
    </footer>
  );
}
