import estacioLogoWhite from "/estacio-white.png";
import estacioLogoBlack from "/estacio-black.png";
import { cn } from "@/lib/utils.ts";

interface LogoProps {
  height?: string;
}

export const Logo = ({ height = "30px" }: LogoProps) => (
  <>
    <img
      src={estacioLogoBlack}
      alt="logo"
      style={{ height }}
      className={cn("w-auto object-contain block dark:hidden")}
    />
    <img
      src={estacioLogoWhite}
      alt="logo"
      style={{ height }}
      className={cn("w-auto object-contain hidden dark:block")}
    />
  </>
);
