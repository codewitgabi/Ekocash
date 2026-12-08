import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Loader2Icon } from "lucide-react"

/*
 * Terracotta & Bark button motion (see app/globals.css for the utilities):
 *   default     Primary · lift + shine. Hover: rise 2px, Crail edge, light
 *               sweep 700ms. Press: scale 0.97. ONE per screen (Buy/Pay/Confirm).
 *   hero        Hero CTA · Terracotta pulse ring every 2.2s. Once per page,
 *               landing only.
 *   secondary   Fill sweep: a deeper tint fills from the left in 350ms.
 *   brand       Bark · arrow nudge: a trailing <svg> slides 5px on hover. For
 *               navigation-style actions.
 *   outline /   14% Terracotta tint on hover. Same press scale.
 *   ghost
 *   destructive No playful motion: brighten and a red shadow only.
 *   loading     Spinner, keeps its width, disabled + aria-busy. 0.8s turn.
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-60 aria-busy:opacity-80 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "btn-motion btn-shine bg-primary text-primary-foreground",
        hero:
          "btn-motion rounded-full bg-primary text-primary-foreground animate-pulse-ring hover:-translate-y-0.5 hover:bg-[color-mix(in_oklab,var(--primary),var(--primary-edge)_25%)]",
        secondary:
          "btn-motion btn-sweep bg-secondary text-secondary-foreground aria-expanded:bg-accent",
        brand:
          "btn-motion btn-arrow bg-brand text-brand-foreground hover:bg-[color-mix(in_oklab,var(--brand),black_12%)] aria-expanded:bg-[color-mix(in_oklab,var(--brand),black_12%)]",
        outline:
          "btn-motion border-border bg-card text-foreground hover:bg-primary/14 hover:text-foreground aria-expanded:bg-primary/14 dark:border-input dark:bg-input/30 dark:hover:bg-primary/14",
        ghost:
          "btn-motion text-foreground hover:bg-primary/14 hover:text-foreground aria-expanded:bg-primary/14",
        destructive:
          "bg-destructive text-destructive-foreground transition-[filter,box-shadow] duration-200 hover:brightness-110 hover:shadow-[0_8px_20px_-6px_color-mix(in_oklab,var(--destructive)_70%,transparent)] focus-visible:border-destructive/40 focus-visible:ring-destructive/30",
        link: "text-link underline-offset-4 transition-colors hover:underline",
      },
      size: {
        default:
          "h-10 gap-2 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        xs: "h-7 gap-1 rounded-[min(var(--radius-md),10px)] px-2.5 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-[min(var(--radius-md),12px)] px-3 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-12 gap-2 px-6 text-base has-data-[icon=inline-end]:pr-5 has-data-[icon=inline-start]:pl-5 [&_svg:not([class*='size-'])]:size-5",
        icon: "size-10",
        "icon-xs":
          "size-7 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-8 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-12 [&_svg:not([class*='size-'])]:size-5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  loading = false,
  disabled,
  children,
  ...props
}: ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    /** Shows a spinner, disables the button and sets aria-busy. */
    loading?: boolean
  }) {
  return (
    <ButtonPrimitive
      data-slot="button"
      data-variant={variant}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {loading ? (
        <Loader2Icon
          data-icon="inline-start"
          aria-hidden="true"
          className="animate-spin [animation-duration:0.8s]"
        />
      ) : null}
      {children}
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }
