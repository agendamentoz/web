import logoWhite from "/logo-white.png";
import logoBlack from "/logo-black.png";
import { cn } from "@/lib/utils.ts";
import { useState } from "react";

interface LogoProps {
  height?: string;
  imgUrl?: string;
}

export const Logo = ({ height = "30px", imgUrl }: LogoProps) => {
  const [failed, setFailed] = useState(false);
  console.log("[Logo] imgUrl:", imgUrl, "failed:", failed);

  if (imgUrl && !failed) {
    return (
      <img
        src={imgUrl}
        alt="logo"
        style={{ height }}
        className={cn("w-auto object-contain block")}
        onError={() => {
          console.error("[Logo] image failed to load:", imgUrl);
          setFailed(true);
        }}
      />
    );
  }

  return (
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
};
