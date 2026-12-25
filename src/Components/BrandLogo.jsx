import Image from "next/image";

export default function BrandLogo({ className = "h-6 w-auto", priority = false, logos }) {
  return (
    <span className={`brand-logo ${className}`}>
      <Image src={logos?.darkLogo || "/assets/logo.svg"} alt="Emarvision" width={138} height={24} priority={priority} className="brand-logo-dark h-full w-auto" />
      <Image src={logos?.lightLogo || "/assets/logo_dark.svg"} alt="" aria-hidden="true" width={138} height={24} className="brand-logo-light h-full w-auto" />
    </span>
  );
}
