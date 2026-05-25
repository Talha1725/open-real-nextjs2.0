import Image from "next/image";
import Link from "next/link";
import { logo } from "@/public/assets/auth";

export function AuthLogo() {
    return (
        <Link href="/" className="hover:opacity-80 transition-opacity">
            <Image
                src={logo}
                alt="OpenReal"
                width={140}
                height={112}
                priority
                className="w-auto h-22"
            />
        </Link>
    );
}
