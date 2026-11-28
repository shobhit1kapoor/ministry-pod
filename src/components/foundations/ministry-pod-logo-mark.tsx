import Image from "next/image";

interface MinistryPodLogoMarkProps {
  className?: string;
  size: number;
}

export function MinistryPodLogoMark({ className, size }: MinistryPodLogoMarkProps) {
  return (
    <Image
      alt=""
      aria-hidden="true"
      className={className}
      height={size}
      src="/ministry-pod-logo.svg"
      width={size}
    />
  );
}
