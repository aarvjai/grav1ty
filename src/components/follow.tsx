import { Star } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useFollows, useSession, useToggleFollow, type FollowTarget } from "@/lib/api";

export function FollowButton({
  type,
  id,
  className,
}: {
  type: FollowTarget;
  id: string;
  className?: string;
}) {
  const { user } = useSession();
  const { data } = useFollows(user?.id);
  const toggle = useToggleFollow(user?.id);
  const on = !!data?.some((f) => f.target_type === type && f.target_id === id);
  return (
    <button
      aria-label={on ? "Unfollow" : "Follow"}
      aria-pressed={on}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!user) {
          toast("Sign in to follow", {
            action: { label: "Sign in", onClick: () => (window.location.href = "/account") },
          });
          return;
        }
        toggle.mutate({ type, id, on: !on }, { onError: (err) => toast.error(err.message) });
      }}
      className={cn(
        "grid h-9 w-9 shrink-0 place-items-center rounded-full border transition-colors",
        on
          ? "border-primary bg-primary/10 text-primary"
          : "border-border text-muted-foreground hover:text-primary",
        className,
      )}
    >
      <Star className={cn("h-4 w-4", on && "fill-current")} />
    </button>
  );
}
