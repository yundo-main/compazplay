import Image from "next/image";

export function CompassLogo({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <div
      className={`${className} relative overflow-hidden rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] shadow-sm shrink-0`}
    >
      <Image
        src="/images/compaz-traveler-emblem.jpg"
        alt="compazplay 나침반을 든 여행자 엠블럼"
        fill
        sizes="64px"
        className="object-cover scale-[1.12]"
        priority
      />
    </div>
  );
}
