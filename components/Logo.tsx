import Image from "next/image";

export default function Logo({ onNight = false, className }: { onNight?: boolean; className?: string }) {
  return (
    <Image
      src={onNight ? "/logo-clair.png" : "/logo.png"}
      alt="Pulsar360"
      width={124}
      height={54}
      priority
      className={className}
    />
  );
}
