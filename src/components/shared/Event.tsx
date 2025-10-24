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
        "p-1 md:p-2 rounded-sm h-full w-full relative",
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
        <div className="absolute top-1 right-1 w-[10px] h-[10px] bg-white rounded-full pulse-rainbow" />
      )}
      <div className="font-medium truncate">{title}</div>
      <div className="truncate opacity-90">
        {userName}
        {description && (
          <span className=""> | {description}</span>
        )}
      </div>
    </div>
  );
}
