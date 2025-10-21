import logoWhite from "/logo-white.png";
import logoBlack from "/logo-black.png";
import { cn } from "@/lib/utils.ts";

interface LogoProps {
  height?: string;
}

export const Logo = ({ height = "30px" }: LogoProps) => (
  <>
    <img
      src={logoBlack}
      alt="logo"
      style={{ height }}
      className={cn("w-auto object-contain block dark:hidden")}
    />
    <img
      src={logoWhite}
      alt="logo"
      style={{ height }}
      className={cn("w-auto object-contain hidden dark:block")}
    />
  </>
);
