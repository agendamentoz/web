import { cn } from "@/lib/utils.ts";

interface AppointmentEventCardProps {
  isMobile: boolean;
  roomColor: string;
  textColor: string;
  isNonRecurring: boolean;
  title: string;
  userName: string;
  description?: string;
  maxWidth?: string;
  isMine?: boolean;
}

export default function Event (props: AppointmentEventCardProps) {
  const {
    isMobile,
    roomColor,
    textColor,
    isNonRecurring,
    title,
    userName,
    description,
    maxWidth,
    isMine,
  } = props;
  return (
    <div
      className={cn(
        "p-1 px-2 md:p-2 rounded-sm h-full w-full relative",
        isMobile ? "text-sm" : "text-xs",
        isMine ? "shimmer-effect" : "",
      )}
      style={{
        backgroundColor: roomColor,
        color: textColor,
        filter: "brightness(0.9)",
        maxWidth: maxWidth,
      }}
    >
      {isNonRecurring && (
        <div className="absolute top-0 left-0 non-recurrency z-10" />
      )}
      <div className="relative z-0">
        <div className="font-medium truncate">{title}</div>
        <div className="truncate opacity-90">
          {userName}
          {description && (
            <span className=""> | {description}</span>
          )}
        </div>
      </div>
    </div>
  );
}
